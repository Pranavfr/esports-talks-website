import { and, eq, isNull, or, sql, type SQLWrapper } from 'drizzle-orm'
import { getDb } from '../db/client'
import {
  orgCreators,
  orgs,
  players,
  socialIdentityClaims,
  type SocialProfiles,
} from '../db/schema/esports'
import type { AdminActor } from './rbac'

export type SocialEntityType = 'org' | 'player' | 'creator'

type SocialIdentity = {
  platform: keyof SocialProfiles
  normalizedAccount: string
  searchToken: string
}

export interface SocialIdentityEntity {
  entityType: SocialEntityType
  entityId: string
  label: string
  slug: string
}

export interface SocialIdentityMatch {
  platform: keyof SocialProfiles
  normalizedAccount: string
  first: SocialIdentityEntity
  second: SocialIdentityEntity
}

const SOCIAL_PLATFORMS: (keyof SocialProfiles)[] = [
  'kick',
  'instagram',
  'youtube',
  'x',
  'twitch',
  'liquipedia',
]

function normalizeSocialUrl(
  platform: keyof SocialProfiles,
  raw: unknown
): SocialIdentity | null {
  if (typeof raw !== 'string' || !raw.trim()) return null
  try {
    const url = new URL(raw.trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null

    let hostname = url.hostname.toLowerCase().replace(/^www\./, '')
    if (platform === 'x' && hostname === 'twitter.com') hostname = 'x.com'
    const pathname = url.pathname.replace(/\/+/g, '/').replace(/\/+$/, '').toLowerCase()
    if (
      platform === 'youtube' &&
      ['/watch', '/shorts', '/live', '/embed', '/playlist'].some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      )
    ) {
      return null
    }
    const normalizedAccount = `${hostname}${pathname}`
    return {
      platform,
      normalizedAccount,
      searchToken: pathname || hostname,
    }
  } catch {
    return null
  }
}

export function getSocialIdentities(
  socials: SocialProfiles | null | undefined
): SocialIdentity[] {
  if (!socials || typeof socials !== 'object') return []
  const identities = new Map<string, SocialIdentity>()
  for (const platform of SOCIAL_PLATFORMS) {
    const identity = normalizeSocialUrl(platform, socials[platform])
    if (identity) identities.set(`${platform}:${identity.normalizedAccount}`, identity)
  }
  return [...identities.values()]
}

export function getSharedSocialIdentities(
  first: SocialProfiles | null | undefined,
  second: SocialProfiles | null | undefined
): SocialIdentity[] {
  const secondKeys = new Set(
    getSocialIdentities(second).map(
      (identity) => `${identity.platform}:${identity.normalizedAccount}`
    )
  )
  return getSocialIdentities(first).filter((identity) =>
    secondKeys.has(`${identity.platform}:${identity.normalizedAccount}`)
  )
}

function getSearchPredicates(
  socialsColumn: SQLWrapper,
  identities: SocialIdentity[]
) {
  return identities.map(
    (identity) =>
      sql`instr(lower(json_extract(${socialsColumn}, ${`$.${identity.platform}`})), ${identity.searchToken}) > 0`
  )
}

async function findRawMatches(identities: SocialIdentity[]) {
  if (identities.length === 0) return [] as SocialIdentityEntity[]
  const db = getDb()
  const predicates = getSearchPredicates(orgs.socials, identities)
  const orgRows = await db
    .select({ id: orgs.id, label: orgs.name, slug: orgs.slug, socials: orgs.socials })
    .from(orgs)
    .where(and(isNull(orgs.archivedAt), or(...predicates)))

  const playerPredicates = getSearchPredicates(players.socials, identities)
  const playerRows = await db
    .select({
      id: players.id,
      label: players.ign,
      slug: players.slug,
      socials: players.socials,
    })
    .from(players)
    .where(and(isNull(players.archivedAt), or(...playerPredicates)))

  const creatorPredicates = getSearchPredicates(orgCreators.socials, identities)
  const creatorRows = await db
    .select({
      id: orgCreators.id,
      label: orgCreators.name,
      slug: orgCreators.slug,
      socials: orgCreators.socials,
    })
    .from(orgCreators)
    .where(and(isNull(orgCreators.archivedAt), or(...creatorPredicates)))

  const identityKeys = new Set(
    identities.map((identity) => `${identity.platform}:${identity.normalizedAccount}`)
  )
  const entities: SocialIdentityEntity[] = []
  for (const [entityType, rows] of [
    ['org', orgRows],
    ['player', playerRows],
    ['creator', creatorRows],
  ] as const) {
    for (const row of rows) {
      const hasMatch = getSocialIdentities(row.socials).some((identity) =>
        identityKeys.has(`${identity.platform}:${identity.normalizedAccount}`)
      )
      if (hasMatch) {
        entities.push({
          entityType,
          entityId: row.id,
          label: row.label,
          slug: row.slug,
        })
      }
    }
  }
  return entities
}

async function findClaimMatches(identities: SocialIdentity[]) {
  if (identities.length === 0) return [] as SocialIdentityEntity[]
  const db = getDb()
  const identityPredicates = identities.map((identity) =>
    and(
      eq(socialIdentityClaims.platform, identity.platform),
      eq(socialIdentityClaims.normalizedAccount, identity.normalizedAccount)
    )
  )
  const claims = await db
    .select()
    .from(socialIdentityClaims)
    .where(and(eq(socialIdentityClaims.isActive, true), or(...identityPredicates)))

  return claims.map((claim) => ({
    entityType: claim.entityType,
    entityId: claim.entityId,
    label: claim.entityId,
    slug: '',
  }))
}

async function findSocialIdentityEntities(identities: SocialIdentity[]) {
  const [rawMatches, claimMatches] = await Promise.all([
    findRawMatches(identities),
    findClaimMatches(identities),
  ])
  const byEntity = new Map<string, SocialIdentityEntity>()
  for (const entity of [...rawMatches, ...claimMatches]) {
    byEntity.set(`${entity.entityType}:${entity.entityId}`, entity)
  }
  return [...byEntity.values()]
}

export async function assertSocialIdentitiesAvailable(
  entityType: SocialEntityType,
  entityId: string | null,
  socials: SocialProfiles | null | undefined
): Promise<SocialIdentityEntity[]> {
  const identities = getSocialIdentities(socials)
  if (identities.length === 0) return []

  const candidates = await findSocialIdentityEntities(identities)
  const conflicts = candidates.filter(
    (candidate) =>
      candidate.entityType === entityType && candidate.entityId !== entityId
  )
  if (conflicts.length > 0) {
    const names = conflicts
      .slice(0, 5)
      .map((candidate) => `${candidate.label} (${candidate.entityId})`)
      .join(', ')
    throw new Error(
      `This social account is already assigned to an active ${entityType}: ${names}. Open that record or ask a Super Admin to review the duplicate.`
    )
  }

  return candidates.filter((candidate) => candidate.entityType !== entityType)
}

export interface SocialIdentityClaimReservation {
  crossTypeMatches: SocialIdentityEntity[]
  commit: () => Promise<void>
  rollback: () => Promise<void>
}

export async function reserveSocialIdentityClaims(
  entityType: SocialEntityType,
  entityId: string,
  socials: SocialProfiles | null | undefined
): Promise<SocialIdentityClaimReservation> {
  const db = getDb()
  const crossTypeMatches = await assertSocialIdentitiesAvailable(
    entityType,
    entityId,
    socials
  )
  const nextIdentities = getSocialIdentities(socials)
  const currentClaims = await db
    .select()
    .from(socialIdentityClaims)
    .where(
      and(
        eq(socialIdentityClaims.entityType, entityType),
        eq(socialIdentityClaims.entityId, entityId)
      )
    )
  const currentByKey = new Map(
    currentClaims.map((claim) => [
      `${claim.platform}:${claim.normalizedAccount}`,
      claim,
    ])
  )
  const addedIds: string[] = []
  const reactivatedIds: string[] = []

  try {
    for (const identity of nextIdentities) {
      const key = `${identity.platform}:${identity.normalizedAccount}`
      const existing = currentByKey.get(key)
      if (existing?.isActive) continue

      if (existing) {
        await db
          .update(socialIdentityClaims)
          .set({ isActive: true })
          .where(eq(socialIdentityClaims.id, existing.id))
        reactivatedIds.push(existing.id)
        continue
      }

      const [inserted] = await db
        .insert(socialIdentityClaims)
        .values({
          entityType,
          entityId,
          platform: identity.platform,
          normalizedAccount: identity.normalizedAccount,
          isActive: true,
        })
        .onConflictDoNothing()
        .returning({ id: socialIdentityClaims.id })

      if (inserted) {
        addedIds.push(inserted.id)
        continue
      }

      const [owner] = await db
        .select({ entityId: socialIdentityClaims.entityId })
        .from(socialIdentityClaims)
        .where(
          and(
            eq(socialIdentityClaims.entityType, entityType),
            eq(socialIdentityClaims.platform, identity.platform),
            eq(socialIdentityClaims.normalizedAccount, identity.normalizedAccount),
            eq(socialIdentityClaims.isActive, true)
          )
        )
        .limit(1)
      if (owner?.entityId !== entityId) {
        throw new Error(
          `This ${identity.platform} account was claimed by another ${entityType} while saving. Search for the existing record and retry.`
        )
      }
    }
  } catch (error) {
    await rollbackClaims(addedIds, reactivatedIds)
    throw error
  }

  return {
    crossTypeMatches,
    commit: async () => {
      for (const claim of currentClaims) {
        const keep = nextIdentities.some(
          (identity) =>
            identity.platform === claim.platform &&
            identity.normalizedAccount === claim.normalizedAccount
        )
        if (!keep && claim.isActive) {
          await db
            .update(socialIdentityClaims)
            .set({ isActive: false })
            .where(eq(socialIdentityClaims.id, claim.id))
        }
      }
    },
    rollback: () => rollbackClaims(addedIds, reactivatedIds),
  }
}

async function rollbackClaims(addedIds: string[], reactivatedIds: string[]) {
  const db = getDb()
  for (const id of addedIds) {
    await db.delete(socialIdentityClaims).where(eq(socialIdentityClaims.id, id))
  }
  for (const id of reactivatedIds) {
    await db
      .update(socialIdentityClaims)
      .set({ isActive: false })
      .where(eq(socialIdentityClaims.id, id))
  }
}

export async function setSocialIdentityClaimsActive(
  entityType: SocialEntityType,
  entityId: string,
  isActive: boolean,
  socials: SocialProfiles | null | undefined
) {
  const db = getDb()
  if (isActive) {
    const reservation = await reserveSocialIdentityClaims(
      entityType,
      entityId,
      socials
    )
    await reservation.commit()
    return
  }

  await db
    .update(socialIdentityClaims)
    .set({ isActive: false })
    .where(
      and(
        eq(socialIdentityClaims.entityType, entityType),
        eq(socialIdentityClaims.entityId, entityId)
      )
    )
}

export async function auditSocialIdentityMatches(
  scope: SocialEntityType | 'all' = 'all'
): Promise<{ matches: SocialIdentityMatch[]; total: number; truncated: boolean }> {
  const db = getDb()
  const [orgRows, playerRows, creatorRows] = await Promise.all([
    db
      .select({ id: orgs.id, label: orgs.name, slug: orgs.slug, socials: orgs.socials })
      .from(orgs)
      .where(isNull(orgs.archivedAt)),
    db
      .select({
        id: players.id,
        label: players.ign,
        slug: players.slug,
        socials: players.socials,
      })
      .from(players)
      .where(isNull(players.archivedAt)),
    db
      .select({
        id: orgCreators.id,
        label: orgCreators.name,
        slug: orgCreators.slug,
        socials: orgCreators.socials,
      })
      .from(orgCreators)
      .where(isNull(orgCreators.archivedAt)),
  ])

  const groups = new Map<
    string,
    { platform: keyof SocialProfiles; normalizedAccount: string; entities: SocialIdentityEntity[] }
  >()
  for (const [entityType, rows] of [
    ['org', orgRows],
    ['player', playerRows],
    ['creator', creatorRows],
  ] as const) {
    for (const row of rows) {
      const entity = {
        entityType,
        entityId: row.id,
        label: row.label,
        slug: row.slug,
      }
      for (const identity of getSocialIdentities(row.socials)) {
        const key = `${identity.platform}:${identity.normalizedAccount}`
        const group = groups.get(key) ?? {
          platform: identity.platform,
          normalizedAccount: identity.normalizedAccount,
          entities: [],
        }
        group.entities.push(entity)
        groups.set(key, group)
      }
    }
  }

  const matches: SocialIdentityMatch[] = []
  for (const group of groups.values()) {
    if (group.entities.length < 2) continue
    for (let i = 0; i < group.entities.length; i += 1) {
      for (let j = i + 1; j < group.entities.length; j += 1) {
        const first = group.entities[i]
        const second = group.entities[j]
        if (
          scope !== 'all' &&
          first.entityType !== scope &&
          second.entityType !== scope
        ) {
          continue
        }
        matches.push({
          platform: group.platform,
          normalizedAccount: group.normalizedAccount,
          first,
          second,
        })
      }
    }
  }

  const total = matches.length
  return { matches: matches.slice(0, 500), total, truncated: total > 500 }
}

export async function mergeSocialIdentityClaims(
  entityType: SocialEntityType,
  primaryId: string,
  duplicateId: string
) {
  const db = getDb()
  const duplicateClaims = await db
    .select()
    .from(socialIdentityClaims)
    .where(
      and(
        eq(socialIdentityClaims.entityType, entityType),
        eq(socialIdentityClaims.entityId, duplicateId)
      )
    )
  const primaryClaims = await db
    .select()
    .from(socialIdentityClaims)
    .where(
      and(
        eq(socialIdentityClaims.entityType, entityType),
        eq(socialIdentityClaims.entityId, primaryId)
      )
    )
  const primaryKeys = new Set(
    primaryClaims.map((claim) => `${claim.platform}:${claim.normalizedAccount}`)
  )
  for (const claim of duplicateClaims) {
    const key = `${claim.platform}:${claim.normalizedAccount}`
    if (primaryKeys.has(key)) {
      await db
        .delete(socialIdentityClaims)
        .where(eq(socialIdentityClaims.id, claim.id))
    } else {
      await db
        .update(socialIdentityClaims)
        .set({ entityId: primaryId })
        .where(eq(socialIdentityClaims.id, claim.id))
    }
  }
}

export function mergeSocialProfiles(
  primary: SocialProfiles | null | undefined,
  duplicate: SocialProfiles | null | undefined
): SocialProfiles {
  const merged: SocialProfiles = { ...(primary ?? {}) }
  for (const platform of SOCIAL_PLATFORMS) {
    const primaryValue = primary?.[platform]
    const duplicateValue = duplicate?.[platform]
    if (primaryValue && duplicateValue) {
      const primaryIdentity = normalizeSocialUrl(platform, primaryValue)
      const duplicateIdentity = normalizeSocialUrl(platform, duplicateValue)
      if (
        primaryIdentity?.normalizedAccount !==
        duplicateIdentity?.normalizedAccount
      ) {
        throw new Error(
          `Cannot merge records with different ${platform} accounts. Resolve that field first.`
        )
      }
    } else if (!primaryValue && duplicateValue) {
      merged[platform] = duplicateValue
    }
  }
  return merged
}

export function assertSuperAdmin(actor: AdminActor) {
  if (actor.role !== 'super_admin') {
    throw new Error('Forbidden: Only Super Admins can run the social identity audit.')
  }
}
