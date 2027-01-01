import crypto from 'node:crypto'
import { and, desc, eq, gte, isNull, or } from 'drizzle-orm'
import { z } from 'zod'
import { ciLike, getDb, isDatabaseConfigured } from '../db/client'
import { games, orgs, players, teams } from '../db/schema/esports'
import { tournaments } from '../db/schema/tournaments'
import { auditLogs, communitySubmissions } from '../db/schema/editorial'
import { assertPermission, canAccessGame, type AdminActor } from './rbac'
import { triggerFrontendRevalidate } from './revalidation'
import { reserveSocialIdentityClaims, type SocialEntityType } from './social-identity'

const BLOCKED_URL_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'grabify.link',
  'iplogger.org',
])

function isValidProofUrl(raw: string): boolean {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:') return false
    if (BLOCKED_URL_HOSTS.has(u.hostname.toLowerCase())) return false
    return Boolean(u.hostname && u.hostname.includes('.'))
  } catch {
    return false
  }
}

const URL_PROPOSED_FIELDS = new Set([
  'instagram',
  'youtube',
  'x',
  'twitch',
  'kick',
  'liquipedia',
  'websiteUrl',
  'sourceUrl',
])

function sanitizeSafeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined
    }
    return parsed.toString()
  } catch {
    return undefined
  }
}

async function updateWithSocialIdentityClaims<T>(
  entityType: SocialEntityType,
  entityId: string,
  socials: Record<string, string>,
  isActive: boolean,
  update: () => Promise<T>
): Promise<T> {
  if (!isActive) return update()
  const reservation = await reserveSocialIdentityClaims(
    entityType,
    entityId,
    socials
  )
  try {
    const result = await update()
    await reservation.commit()
    return result
  } catch (error) {
    await reservation.rollback()
    throw error
  }
}

export const CreateCommunitySubmissionSchema = z.object({
  entityType: z.enum(['player', 'org', 'team', 'tournament', 'transfer']),
  entityId: z.string().trim().uuid('Invalid entity ID').nullable().optional(),
  entitySlug: z.string().trim().max(160).nullable().optional(),
  entityName: z.string().trim().min(2).max(160),
  gameSlug: z.string().trim().max(64).nullable().optional(),
  action: z.enum(['update', 'create', 'report_error']).default('update'),
  baseSnapshot: z.record(z.string(), z.unknown()).default({}),
  proposedChanges: z
    .record(z.string(), z.unknown())
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'Please provide at least one updated or new field.',
    }),
  proofUrl: z
    .string()
    .trim()
    .refine(isValidProofUrl, {
      message:
        'A valid https:// proof URL is required (official post, Liquipedia, or stream). URL shorteners are not allowed.',
    }),
  note: z.string().trim().max(800).nullable().optional(),
  submitterHandle: z
    .string()
    .trim()
    .min(2, 'Please enter your handle or name')
    .max(60),
  submitterContact: z.string().trim().max(120).nullable().optional(),
})

function generateTrackingCode(): string {
  const num = crypto.randomInt(100000, 999999)
  return `ET-${num}`
}

function hashIp(ip?: string | null): string | null {
  if (!ip) return null
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24)
}

function normalizeGroupPart(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export async function createCommunitySubmission(
  rawInput: unknown,
  clientIp?: string | null
) {
  if (!isDatabaseConfigured()) {
    throw new Error('Database is not configured')
  }
  const input = CreateCommunitySubmissionSchema.parse(rawInput)
  const db = getDb()
  const ipHash = hashIp(clientIp)

  // Anti-spam rate limit: max 8 pending submissions per hour per IP hash
  if (ipHash) {
    const oneHourAgo = new Date(Date.now() - 3600_000)
    const recent = await db
      .select({ id: communitySubmissions.id })
      .from(communitySubmissions)
      .where(
        and(
          eq(communitySubmissions.submitterIpHash, ipHash),
          gte(communitySubmissions.createdAt, oneHourAgo)
        )
      )
    if (recent.length >= 8) {
      throw new Error(
        'Rate limit reached (max 8 submissions per hour). Please wait before submitting more.'
      )
    }
  }

  // Respect verifiedLocked on tournaments: convert casual updates into report_error
  let effectiveAction = input.action
  if (
    input.entityType === 'tournament' &&
    input.entityId &&
    input.action === 'update'
  ) {
    const [tRow] = await db
      .select({ verifiedLocked: tournaments.verifiedLocked })
      .from(tournaments)
      .where(eq(tournaments.id, input.entityId))
      .limit(1)
    if (tRow?.verifiedLocked) {
      effectiveAction = 'report_error'
    }
  }

  const groupKey = input.entityId
    ? `${input.entityType}:${input.entityId}:${effectiveAction}`
    : `create:${input.entityType}:${normalizeGroupPart(input.entityName)}`

  let trackingCode = generateTrackingCode()
  // Ensure uniqueness
  for (let i = 0; i < 3; i++) {
    const existing = await db
      .select({ id: communitySubmissions.id })
      .from(communitySubmissions)
      .where(eq(communitySubmissions.trackingCode, trackingCode))
      .limit(1)
    if (existing.length === 0) break
    trackingCode = generateTrackingCode()
  }

  // Sanitize URL fields in proposedChanges to allow only http:// or https:// URLs
  const sanitizedProposedChanges: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(input.proposedChanges)) {
    if (URL_PROPOSED_FIELDS.has(k)) {
      const safe = sanitizeSafeHttpUrl(v)
      if (typeof v === 'string' && v.trim() !== '' && !safe) {
        throw new Error(`Invalid URL for field "${k}": only http:// and https:// URLs are allowed.`)
      }
      if (safe) sanitizedProposedChanges[k] = safe
    } else {
      sanitizedProposedChanges[k] = v
    }
  }
  if (Object.keys(sanitizedProposedChanges).length === 0) {
    throw new Error('Please provide at least one valid updated or new field.')
  }

  const [created] = await db
    .insert(communitySubmissions)
    .values({
      trackingCode,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      entitySlug: input.entitySlug ?? null,
      entityName: input.entityName,
      gameSlug: input.gameSlug ?? null,
      action: effectiveAction,
      groupKey,
      baseSnapshot: input.baseSnapshot,
      proposedChanges: sanitizedProposedChanges,
      proofUrl: input.proofUrl,
      note: input.note ?? null,
      submitterHandle: input.submitterHandle.replace(/^@+/, ''),
      submitterContact: input.submitterContact ?? null,
      submitterIpHash: ipHash,
      status: 'pending',
    })
    .returning()

  return {
    id: created.id,
    trackingCode: created.trackingCode,
    entityType: created.entityType,
    entityName: created.entityName,
    action: created.action,
    status: created.status,
    createdAt: created.createdAt,
  }
}

export async function getSubmissionByTrackingCode(code: string) {
  if (!isDatabaseConfigured()) return null
  const clean = code.trim().toUpperCase()
  if (!clean) return null
  const db = getDb()
  const [row] = await db
    .select({
      trackingCode: communitySubmissions.trackingCode,
      entityType: communitySubmissions.entityType,
      entityName: communitySubmissions.entityName,
      entitySlug: communitySubmissions.entitySlug,
      gameSlug: communitySubmissions.gameSlug,
      action: communitySubmissions.action,
      proposedChanges: communitySubmissions.proposedChanges,
      proofUrl: communitySubmissions.proofUrl,
      submitterHandle: communitySubmissions.submitterHandle,
      status: communitySubmissions.status,
      reviewNote: communitySubmissions.reviewNote,
      createdAt: communitySubmissions.createdAt,
      reviewedAt: communitySubmissions.reviewedAt,
    })
    .from(communitySubmissions)
    .where(eq(communitySubmissions.trackingCode, clean))
    .limit(1)
  return row ?? null
}

export async function checkDuplicateEntities(
  entityType: 'player' | 'org' | 'team' | 'tournament',
  q: string
) {
  if (!isDatabaseConfigured()) return []
  const query = q.trim()
  if (query.length < 2) return []
  const db = getDb()
  const pattern = `%${query}%`

  if (entityType === 'player') {
    const rows = await db
      .select({
        id: players.id,
        slug: players.slug,
        name: players.ign,
        subtitle: players.realName,
        gameId: players.gameId,
      })
      .from(players)
      .where(
        and(
          isNull(players.archivedAt),
          or(ciLike(players.ign, pattern), ciLike(players.realName, pattern))
        )
      )
      .limit(5)
    return rows
  }

  if (entityType === 'org') {
    return db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        subtitle: orgs.shortCode,
      })
      .from(orgs)
      .where(
        and(
          isNull(orgs.archivedAt),
          or(ciLike(orgs.name, pattern), ciLike(orgs.shortCode, pattern))
        )
      )
      .limit(5)
  }

  if (entityType === 'team') {
    return db
      .select({
        id: teams.id,
        slug: teams.slug,
        name: teams.name,
        subtitle: teams.tag,
      })
      .from(teams)
      .where(
        and(
          isNull(teams.archivedAt),
          or(ciLike(teams.name, pattern), ciLike(teams.tag, pattern))
        )
      )
      .limit(5)
  }

  return db
    .select({
      id: tournaments.id,
      slug: tournaments.slug,
      name: tournaments.name,
      subtitle: tournaments.shortName,
    })
    .from(tournaments)
    .where(
      and(
        isNull(tournaments.archivedAt),
        or(
          ciLike(tournaments.name, pattern),
          ciLike(tournaments.shortName, pattern)
        )
      )
    )
    .limit(5)
}

async function fetchCurrentEntitySnapshot(
  entityType: string,
  entityId: string | null
): Promise<Record<string, unknown>> {
  if (!entityId) return {}
  const db = getDb()
  if (entityType === 'player') {
    const [p] = await db
      .select()
      .from(players)
      .where(eq(players.id, entityId))
      .limit(1)
    if (!p) return {}
    return {
      realName: p.realName ?? '',
      nationality: p.nationality,
      dateOfBirth: p.dateOfBirth ?? '',
      role: p.role,
      status: p.status,
      bio: p.bio ?? '',
      instagram: p.socials?.instagram ?? '',
      youtube: p.socials?.youtube ?? '',
      x: p.socials?.x ?? '',
      device: p.gearConfig?.device ?? '',
      sensitivityCode: p.gearConfig?.sensitivityCode ?? '',
      dpi: p.gearConfig?.dpi ?? '',
    }
  }
  if (entityType === 'org') {
    const [o] = await db
      .select()
      .from(orgs)
      .where(eq(orgs.id, entityId))
      .limit(1)
    if (!o) return {}
    return {
      country: o.country,
      region: o.region,
      foundedYear: o.foundedYear ?? '',
      headquarters: o.headquarters ?? '',
      ceo: o.ceo ?? '',
      bio: o.bio ?? '',
      websiteUrl: o.websiteUrl ?? '',
      instagram: o.socials?.instagram ?? '',
      youtube: o.socials?.youtube ?? '',
      x: o.socials?.x ?? '',
    }
  }
  if (entityType === 'tournament') {
    const [t] = await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, entityId))
      .limit(1)
    if (!t) return {}
    return {
      prizePoolInr: t.prizePoolInr,
      prizePoolUsd: t.prizePoolUsd,
      formatSummary: t.formatSummary ?? '',
      venue: t.venue ?? '',
      organizer: t.organizer ?? '',
      sourceUrl: t.sourceUrl ?? '',
    }
  }
  return {}
}

export async function listCommunitySubmissions(
  actor: AdminActor,
  statusFilter?: string
) {
  assertPermission(actor, 'review_queue')
  if (!isDatabaseConfigured()) return []
  const db = getDb()

  const rows = statusFilter
    ? await db
        .select()
        .from(communitySubmissions)
        .where(eq(communitySubmissions.status, statusFilter))
        .orderBy(desc(communitySubmissions.createdAt))
        .limit(100)
    : await db
        .select()
        .from(communitySubmissions)
        .orderBy(desc(communitySubmissions.createdAt))
        .limit(100)

  // Consensus group counts
  const groupCounts = new Map<string, number>()
  for (const r of rows) {
    groupCounts.set(r.groupKey, (groupCounts.get(r.groupKey) ?? 0) + 1)
  }

  return Promise.all(
    rows.map(async (r) => {
      const currentSnapshot =
        r.status === 'pending' && r.entityId
          ? await fetchCurrentEntitySnapshot(r.entityType, r.entityId)
          : {}
      const conflicts: string[] = []
      if (r.status === 'pending' && r.entityId) {
        for (const key of Object.keys(r.proposedChanges)) {
          const baseVal = r.baseSnapshot[key]
          const currVal = currentSnapshot[key]
          if (
            baseVal !== undefined &&
            currVal !== undefined &&
            String(baseVal) !== String(currVal)
          ) {
            conflicts.push(key)
          }
        }
      }
      return {
        ...r,
        groupCount: groupCounts.get(r.groupKey) ?? 1,
        currentSnapshot,
        conflicts,
      }
    })
  )
}

export async function reviewCommunitySubmission(
  actor: AdminActor,
  id: string,
  decision: 'approved' | 'rejected',
  reviewNote?: string,
  approvedFields?: string[]
) {
  assertPermission(actor, 'review_queue')
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()

  const [sub] = await db
    .select()
    .from(communitySubmissions)
    .where(eq(communitySubmissions.id, id))
    .limit(1)

  if (!sub) throw new Error('Submission not found')
  if (sub.status !== 'pending') {
    throw new Error(`Submission is already ${sub.status}`)
  }

  if (sub.gameSlug) {
    const [gRow] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, sub.gameSlug))
      .limit(1)
    if (gRow && !canAccessGame(actor, gRow.id)) {
      throw new Error('Permission denied: you do not have access to this game.')
    }
  }

  if (decision === 'approved' && sub.action === 'update' && sub.entityId) {
    const rawProposed = sub.proposedChanges
    const p: Record<string, unknown> =
      approvedFields && approvedFields.length > 0
        ? Object.fromEntries(
            Object.entries(rawProposed).filter(([k]) => approvedFields.includes(k))
          )
        : rawProposed
    if (sub.entityType === 'player') {
      const [existing] = await db
        .select()
        .from(players)
        .where(eq(players.id, sub.entityId))
        .limit(1)
      if (existing) {
        if (!canAccessGame(actor, existing.gameId)) {
          throw new Error('Permission denied: player belongs to a game outside your scope.')
        }
        if (existing.isVerified && actor.role !== 'super_admin') {
          throw new Error('Player is verified and cannot be auto-merged by community submission.')
        }
        const nextSocials = { ...existing.socials }
        const safeIg = sanitizeSafeHttpUrl(p.instagram)
        const safeYt = sanitizeSafeHttpUrl(p.youtube)
        const safeX = sanitizeSafeHttpUrl(p.x)
        if (safeIg) nextSocials.instagram = safeIg
        if (safeYt) nextSocials.youtube = safeYt
        if (safeX) nextSocials.x = safeX

        const nextGear = { ...existing.gearConfig }
        if (typeof p.device === 'string') nextGear.device = p.device
        if (typeof p.sensitivityCode === 'string')
          nextGear.sensitivityCode = p.sensitivityCode
        if (typeof p.dpi === 'string' || typeof p.dpi === 'number')
          nextGear.dpi = String(p.dpi)

        await updateWithSocialIdentityClaims(
          'player',
          existing.id,
          nextSocials,
          !existing.archivedAt,
          () => db
            .update(players)
            .set({
              ...(typeof p.realName === 'string' && p.realName.trim()
                ? { realName: p.realName.trim() }
                : {}),
              ...(typeof p.nationality === 'string' && p.nationality.trim()
                ? { nationality: p.nationality.trim() }
                : {}),
              ...(typeof p.dateOfBirth === 'string' && p.dateOfBirth.trim()
                ? { dateOfBirth: p.dateOfBirth.trim() }
                : {}),
              ...(typeof p.role === 'string' && p.role.trim()
                ? { role: p.role.trim() }
                : {}),
              ...(typeof p.bio === 'string' && p.bio.trim()
                ? { bio: p.bio.trim() }
                : {}),
              socials: nextSocials,
              gearConfig: nextGear,
              updatedByEmail: actor.email,
            })
            .where(eq(players.id, existing.id))
        )
      }
    } else if (sub.entityType === 'org') {
      const [existing] = await db
        .select()
        .from(orgs)
        .where(eq(orgs.id, sub.entityId))
        .limit(1)
      if (existing) {
        if (existing.isVerified && actor.role !== 'super_admin') {
          throw new Error('Organization is verified and cannot be auto-merged by community submission.')
        }
        const nextSocials = { ...existing.socials }
        const safeIg = sanitizeSafeHttpUrl(p.instagram)
        const safeYt = sanitizeSafeHttpUrl(p.youtube)
        const safeX = sanitizeSafeHttpUrl(p.x)
        if (safeIg) nextSocials.instagram = safeIg
        if (safeYt) nextSocials.youtube = safeYt
        if (safeX) nextSocials.x = safeX
        const safeWebsite = sanitizeSafeHttpUrl(p.websiteUrl)

        await updateWithSocialIdentityClaims(
          'org',
          existing.id,
          nextSocials,
          !existing.archivedAt,
          () => db
            .update(orgs)
            .set({
              ...(typeof p.country === 'string' && p.country.trim()
                ? { country: p.country.trim() }
                : {}),
              ...(typeof p.region === 'string' && p.region.trim()
                ? { region: p.region.trim() }
                : {}),
              ...(typeof p.headquarters === 'string' && p.headquarters.trim()
                ? { headquarters: p.headquarters.trim() }
                : {}),
              ...(typeof p.ceo === 'string' && p.ceo.trim()
                ? { ceo: p.ceo.trim() }
                : {}),
              ...(typeof p.bio === 'string' && p.bio.trim()
                ? { bio: p.bio.trim() }
                : {}),
              ...(safeWebsite ? { websiteUrl: safeWebsite } : {}),
              ...(p.foundedYear && !Number.isNaN(Number(p.foundedYear))
                ? { foundedYear: Number(p.foundedYear) }
                : {}),
              socials: nextSocials,
              updatedByEmail: actor.email,
            })
            .where(eq(orgs.id, existing.id))
        )
      }
    } else if (sub.entityType === 'tournament') {
      const [existing] = await db
        .select()
        .from(tournaments)
        .where(eq(tournaments.id, sub.entityId))
        .limit(1)
      if (existing) {
        if (!canAccessGame(actor, existing.gameId)) {
          throw new Error('Permission denied: tournament belongs to a game outside your scope.')
        }
        if (existing.verifiedLocked && actor.role !== 'super_admin') {
          throw new Error('Tournament is verified & locked and cannot be auto-merged by community submission.')
        }
        await db
          .update(tournaments)
          .set({
            ...(typeof p.formatSummary === 'string' && p.formatSummary.trim()
              ? { formatSummary: p.formatSummary.trim() }
              : {}),
            ...(typeof p.venue === 'string' && p.venue.trim()
              ? { venue: p.venue.trim() }
              : {}),
            ...(typeof p.organizer === 'string' && p.organizer.trim()
              ? { organizer: p.organizer.trim() }
              : {}),
            ...(p.prizePoolInr && !Number.isNaN(Number(p.prizePoolInr))
              ? { prizePoolInr: Number(p.prizePoolInr) }
              : {}),
            ...(p.prizePoolUsd && !Number.isNaN(Number(p.prizePoolUsd))
              ? { prizePoolUsd: Number(p.prizePoolUsd) }
              : {}),
            ...(sanitizeSafeHttpUrl(p.sourceUrl)
              ? { sourceUrl: sanitizeSafeHttpUrl(p.sourceUrl)! }
              : {}),
          })
          .where(eq(tournaments.id, sub.entityId))
      }
    }
  }

  const now = new Date()
  const [updated] = await db
    .update(communitySubmissions)
    .set({
      status: decision,
      reviewedByEmail: actor.email,
      reviewNote: reviewNote?.trim() || null,
      reviewedAt: now,
    })
    .where(eq(communitySubmissions.id, id))
    .returning()

  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action:
      decision === 'approved'
        ? 'community_submission_merged'
        : 'community_submission_rejected',
    entityType: sub.entityType,
    entityId: sub.entityId ?? sub.id,
    afterData: sub.proposedChanges,
    details: {
      trackingCode: sub.trackingCode,
      submitterHandle: sub.submitterHandle,
      proofUrl: sub.proofUrl,
      reviewNote: reviewNote ?? null,
    },
  })

  if (decision === 'approved') {
    const paths = ['/', '/players', '/orgs', '/tournaments']
    if (sub.gameSlug) {
      paths.push(`/${sub.gameSlug}`)
      if (sub.entitySlug) {
        if (sub.entityType === 'player') paths.push(`/${sub.gameSlug}/players/${sub.entitySlug}`)
        if (sub.entityType === 'tournament') paths.push(`/${sub.gameSlug}/tournaments/${sub.entitySlug}`)
      }
    }
    if (sub.entityType === 'org' && sub.entitySlug) {
      paths.push(`/org/${sub.entitySlug}`)
    }
    await triggerFrontendRevalidate(paths, [
      'players',
      'orgs',
      'tournaments',
      ...(sub.entityType ? [`${sub.entityType}s`] : []),
    ]).catch(() => {})
  }

  return updated
}
