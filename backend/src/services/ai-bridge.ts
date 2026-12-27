import crypto from 'node:crypto'
import { and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  auditLogs,
  cmsAiKeys,
  games,
  mediaAssets,
  orgCreators,
  orgs,
  players,
  teams,
  tournaments,
} from '../db/schema/index'
import { uploadMediaBuffer } from '../storage/r2'
import { assertPermission, type AdminActor } from './rbac'
import {
  resolveAdminActorByEmail,
  upsertCreator,
  upsertOrg,
  upsertPlayer,
  upsertTeam,
  upsertTournament,
} from './cms-ops'

const AI_KEY_PREFIX = 'et_ai_'
const AI_RATE_WINDOW_MS = 60_000
const AI_RATE_MAX_PER_MIN = 30
const aiKeyRateMap = new Map<string, { count: number; resetAt: number }>()

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex')
}

function checkAiRateLimit(keyId: string): void {
  const now = Date.now()
  if (aiKeyRateMap.size > 2000) {
    for (const [k, v] of aiKeyRateMap) {
      if (v.resetAt <= now) aiKeyRateMap.delete(k)
    }
  }
  const bucket = aiKeyRateMap.get(keyId)
  if (!bucket || bucket.resetAt <= now) {
    aiKeyRateMap.set(keyId, { count: 1, resetAt: now + AI_RATE_WINDOW_MS })
    return
  }
  bucket.count += 1
  if (bucket.count > AI_RATE_MAX_PER_MIN) {
    throw new Error('AI API key rate limit exceeded (30 requests/minute). Please slow down.')
  }
}

function isBlockedPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().trim()
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h === '[::1]' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true
  }
  // Basic IPv4 private/link-local blocks
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4Match) {
    const a = Number(ipv4Match[1])
    const b = Number(ipv4Match[2])
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true
    }
  }
  return false
}

// ============================================================================
// 1. Per-User Hashed AI API Key Management
// ============================================================================

export interface AiKeySummary {
  id: string
  ownerEmail: string
  label: string
  keyPrefix: string
  isActive: boolean
  lastUsedAt: string | null
  usageCount: number
  createdAt: string
  revokedAt: string | null
}

export async function createAiApiKey(
  actor: AdminActor,
  label: string
): Promise<{ key: AiKeySummary; rawKey: string }> {
  if (!isDatabaseConfigured()) {
    throw new Error('Database must be configured to generate AI access keys.')
  }
  const cleanLabel = label.trim().slice(0, 64) || 'Personal AI Key'
  const rawKey = `${AI_KEY_PREFIX}${crypto.randomBytes(28).toString('base64url')}`
  const keyPrefix = `${rawKey.slice(0, 14)}...`
  const keyHash = sha256Hex(rawKey)

  const db = getDb()
  const [inserted] = await db
    .insert(cmsAiKeys)
    .values({
      ownerEmail: actor.email.toLowerCase(),
      label: cleanLabel,
      keyPrefix,
      keyHash,
      isActive: true,
    })
    .returning()

  await db.insert(auditLogs).values({
    actorEmail: actor.email.toLowerCase(),
    action: 'create_ai_key',
    entityType: 'cms_ai_key',
    entityId: inserted.id,
    afterData: { keyPrefix, ownerEmail: inserted.ownerEmail },
    details: { label: cleanLabel },
  })

  return {
    rawKey,
    key: {
      id: inserted.id,
      ownerEmail: inserted.ownerEmail,
      label: inserted.label,
      keyPrefix: inserted.keyPrefix,
      isActive: inserted.isActive,
      lastUsedAt: inserted.lastUsedAt?.toISOString() ?? null,
      usageCount: inserted.usageCount,
      createdAt: inserted.createdAt.toISOString(),
      revokedAt: inserted.revokedAt?.toISOString() ?? null,
    },
  }
}

export async function listAiApiKeys(actor: AdminActor): Promise<AiKeySummary[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const rows =
    actor.role === 'super_admin'
      ? await db.select().from(cmsAiKeys).orderBy(desc(cmsAiKeys.createdAt))
      : await db
          .select()
          .from(cmsAiKeys)
          .where(eq(cmsAiKeys.ownerEmail, actor.email.toLowerCase()))
          .orderBy(desc(cmsAiKeys.createdAt))

  return rows.map((r) => ({
    id: r.id,
    ownerEmail: r.ownerEmail,
    label: r.label,
    keyPrefix: r.keyPrefix,
    isActive: r.isActive,
    lastUsedAt: r.lastUsedAt?.toISOString() ?? null,
    usageCount: r.usageCount,
    createdAt: r.createdAt.toISOString(),
    revokedAt: r.revokedAt?.toISOString() ?? null,
  }))
}

export async function revokeAiApiKey(
  actor: AdminActor,
  keyId: string
): Promise<{ ok: true }> {
  if (!isDatabaseConfigured()) {
    throw new Error('Database not configured')
  }
  const db = getDb()
  const [existing] = await db
    .select()
    .from(cmsAiKeys)
    .where(eq(cmsAiKeys.id, keyId))
    .limit(1)
  if (!existing) {
    throw new Error('AI key not found')
  }
  if (
    actor.role !== 'super_admin' &&
    existing.ownerEmail.toLowerCase() !== actor.email.toLowerCase()
  ) {
    throw new Error('Forbidden: You can only revoke your own AI keys.')
  }

  await db
    .update(cmsAiKeys)
    .set({ isActive: false, revokedAt: new Date() })
    .where(eq(cmsAiKeys.id, keyId))

  await db.insert(auditLogs).values({
    actorEmail: actor.email.toLowerCase(),
    action: 'revoke_ai_key',
    entityType: 'cms_ai_key',
    entityId: existing.id,
    afterData: { ownerEmail: existing.ownerEmail, revoked: true },
    details: { label: existing.label },
  })

  return { ok: true }
}

export async function resolveActorFromAiKey(
  rawKey: string | undefined
): Promise<AdminActor | null> {
  if (!rawKey || !rawKey.startsWith(AI_KEY_PREFIX) || rawKey.length < 24) {
    return null
  }
  if (!isDatabaseConfigured()) return null

  const db = getDb()
  const hash = sha256Hex(rawKey.trim())
  const [keyRow] = await db
    .select()
    .from(cmsAiKeys)
    .where(and(eq(cmsAiKeys.keyHash, hash), eq(cmsAiKeys.isActive, true)))
    .limit(1)

  if (!keyRow || keyRow.revokedAt) return null

  checkAiRateLimit(keyRow.id)

  const actor = await resolveAdminActorByEmail(keyRow.ownerEmail)
  if (!actor) return null

  // Update telemetry non-destructively
  db.update(cmsAiKeys)
    .set({
      lastUsedAt: new Date(),
      usageCount: sql`${cmsAiKeys.usageCount} + 1`,
    })
    .where(eq(cmsAiKeys.id, keyRow.id))
    .catch(() => {})

  return actor
}

// ============================================================================
// 2. Scoped Read & Search Helpers (Prevent Duplicates)
// ============================================================================

export async function listGamesForAi() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const rows = await db
    .select({
      id: games.id,
      slug: games.slug,
      name: games.name,
      shortName: games.shortName,
      engineType: games.engineType,
      platformType: games.platformType,
      isActive: games.isActive,
    })
    .from(games)
    .where(eq(games.isActive, true))
    .orderBy(games.sortOrder)
  return rows
}

export async function searchEntitiesForAi(params: {
  query: string
  type?: 'all' | 'org' | 'team' | 'player' | 'creator' | 'tournament'
  limit?: number
}) {
  if (!isDatabaseConfigured()) return { orgs: [], teams: [], players: [], creators: [], tournaments: [] }
  const q = params.query.trim().slice(0, 80)
  if (!q) return { orgs: [], teams: [], players: [], creators: [], tournaments: [] }
  const pattern = `%${q}%`
  const limit = Math.min(Math.max(1, params.limit ?? 10), 25)
  const target = params.type ?? 'all'
  const db = getDb()

  const [orgRows, teamRows, playerRows, creatorRows, tourneyRows] = await Promise.all([
    target === 'all' || target === 'org'
      ? db
          .select({
            id: orgs.id,
            name: orgs.name,
            slug: orgs.slug,
            shortCode: orgs.shortCode,
            region: orgs.region,
            status: orgs.status,
            isVerified: orgs.isVerified,
          })
          .from(orgs)
          .where(
            and(
              isNull(orgs.archivedAt),
              or(ilike(orgs.name, pattern), ilike(orgs.slug, pattern), ilike(orgs.shortCode, pattern))
            )
          )
          .limit(limit)
      : Promise.resolve([]),
    target === 'all' || target === 'team'
      ? db
          .select({
            id: teams.id,
            name: teams.name,
            tag: teams.tag,
            slug: teams.slug,
            gameId: teams.gameId,
            orgId: teams.orgId,
            region: teams.region,
            status: teams.status,
          })
          .from(teams)
          .where(
            and(
              isNull(teams.archivedAt),
              or(ilike(teams.name, pattern), ilike(teams.tag, pattern), ilike(teams.slug, pattern))
            )
          )
          .limit(limit)
      : Promise.resolve([]),
    target === 'all' || target === 'player'
      ? db
          .select({
            id: players.id,
            ign: players.ign,
            realName: players.realName,
            slug: players.slug,
            gameId: players.gameId,
            currentOrgId: players.currentOrgId,
            role: players.role,
            status: players.status,
            isVerified: players.isVerified,
          })
          .from(players)
          .where(
            and(
              isNull(players.archivedAt),
              or(
                ilike(players.ign, pattern),
                ilike(players.realName, pattern),
                ilike(players.slug, pattern)
              )
            )
          )
          .limit(limit)
      : Promise.resolve([]),
    target === 'all' || target === 'creator'
      ? db
          .select({
            id: orgCreators.id,
            name: orgCreators.name,
            realName: orgCreators.realName,
            slug: orgCreators.slug,
            orgId: orgCreators.orgId,
            category: orgCreators.category,
            status: orgCreators.status,
          })
          .from(orgCreators)
          .where(
            and(
              isNull(orgCreators.archivedAt),
              or(
                ilike(orgCreators.name, pattern),
                ilike(orgCreators.realName, pattern),
                ilike(orgCreators.slug, pattern)
              )
            )
          )
          .limit(limit)
      : Promise.resolve([]),
    target === 'all' || target === 'tournament'
      ? db
          .select({
            id: tournaments.id,
            name: tournaments.name,
            shortName: tournaments.shortName,
            slug: tournaments.slug,
            gameId: tournaments.gameId,
            status: tournaments.status,
            verifiedLocked: tournaments.verifiedLocked,
          })
          .from(tournaments)
          .where(
            and(
              isNull(tournaments.archivedAt),
              or(
                ilike(tournaments.name, pattern),
                ilike(tournaments.shortName, pattern),
                ilike(tournaments.slug, pattern)
              )
            )
          )
          .limit(limit)
      : Promise.resolve([]),
  ])

  return {
    orgs: orgRows,
    teams: teamRows,
    players: playerRows,
    creators: creatorRows,
    tournaments: tourneyRows,
  }
}

export type AiDetailEntityType = 'org' | 'team' | 'player' | 'creator' | 'tournament'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getEntityDetailForAi(
  entityType: AiDetailEntityType,
  idOrSlug: string
): Promise<Record<string, unknown> | null> {
  if (!isDatabaseConfigured()) return null
  const key = idOrSlug.trim()
  if (!key) return null
  const db = getDb()
  const isUuid = UUID_REGEX.test(key)
  const slugLower = key.toLowerCase()

  if (entityType === 'org') {
    const [row] = await db
      .select()
      .from(orgs)
      .where(and(isNull(orgs.archivedAt), isUuid ? eq(orgs.id, key) : eq(orgs.slug, slugLower)))
      .limit(1)
    return (row as unknown as Record<string, unknown>) ?? null
  }
  if (entityType === 'player') {
    const [row] = await db
      .select()
      .from(players)
      .where(
        and(isNull(players.archivedAt), isUuid ? eq(players.id, key) : eq(players.slug, slugLower))
      )
      .limit(1)
    return (row as unknown as Record<string, unknown>) ?? null
  }
  if (entityType === 'creator') {
    const [row] = await db
      .select()
      .from(orgCreators)
      .where(
        and(
          isNull(orgCreators.archivedAt),
          isUuid ? eq(orgCreators.id, key) : eq(orgCreators.slug, slugLower)
        )
      )
      .limit(1)
    return (row as unknown as Record<string, unknown>) ?? null
  }
  if (entityType === 'team') {
    const [row] = await db
      .select()
      .from(teams)
      .where(and(isNull(teams.archivedAt), isUuid ? eq(teams.id, key) : eq(teams.slug, slugLower)))
      .limit(1)
    return (row as unknown as Record<string, unknown>) ?? null
  }
  if (entityType === 'tournament') {
    const [row] = await db
      .select()
      .from(tournaments)
      .where(
        and(
          isNull(tournaments.archivedAt),
          isUuid ? eq(tournaments.id, key) : eq(tournaments.slug, slugLower)
        )
      )
      .limit(1)
    return (row as unknown as Record<string, unknown>) ?? null
  }
  return null
}

// Helper: Resolve gameSlug / gameId to UUID
async function resolveGameId(input: {
  gameId?: string | null
  gameSlug?: string | null
}): Promise<string | null> {
  if (input.gameId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.gameId)) {
    return input.gameId
  }
  const slug = input.gameSlug?.trim().toLowerCase()
  if (!slug || !isDatabaseConfigured()) return null
  const db = getDb()
  const [row] = await db
    .select({ id: games.id })
    .from(games)
    .where(or(eq(games.slug, slug), ilike(games.shortName, slug), ilike(games.name, slug)))
    .limit(1)
  return row?.id ?? null
}

// Helper: Resolve orgSlug / orgName / orgId to UUID
async function resolveOrgId(input: {
  orgId?: string | null
  orgSlug?: string | null
  orgName?: string | null
}): Promise<string | null> {
  if (input.orgId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.orgId)) {
    return input.orgId
  }
  const lookup = (input.orgSlug || input.orgName)?.trim()
  if (!lookup || !isDatabaseConfigured()) return null
  const db = getDb()
  const [row] = await db
    .select({ id: orgs.id })
    .from(orgs)
    .where(
      and(
        isNull(orgs.archivedAt),
        or(
          eq(orgs.slug, lookup.toLowerCase()),
          ilike(orgs.name, lookup),
          ilike(orgs.shortCode, lookup)
        )
      )
    )
    .limit(1)
  return row?.id ?? null
}

// ============================================================================
// 3. Safe R2 Image Uploads (URL with SSRF guard + Base64)
// ============================================================================

export async function uploadImageFromUrlForAi(
  actor: AdminActor,
  input: { url: string; filename?: string; folder?: string }
) {
  assertPermission(actor, 'manage_media')
  let parsed: URL
  try {
    parsed = new URL(input.url.trim())
  } catch {
    throw new Error('Invalid image URL')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http/https image URLs are allowed')
  }
  if (isBlockedPrivateHost(parsed.hostname)) {
    throw new Error('Blocked private or internal network URL')
  }

  const res = await fetch(parsed.toString(), {
    signal: AbortSignal.timeout(12_000),
    redirect: 'follow',
  })
  if (!res.ok) {
    throw new Error(`Failed to fetch image URL (HTTP ${res.status})`)
  }
  const finalUrl = new URL(res.url || parsed.toString())
  if (isBlockedPrivateHost(finalUrl.hostname)) {
    throw new Error('Redirect to private or internal host blocked')
  }

  const arrBuf = await res.arrayBuffer()
  const buffer = Buffer.from(arrBuf)
  const inferredName =
    input.filename?.trim() ||
    pathBasenameSafe(finalUrl.pathname) ||
    'ai-upload.webp'
  const folder = input.folder?.trim() || 'ai-uploads'

  const uploaded = await uploadMediaBuffer({
    buffer,
    filename: inferredName,
    mimeType: res.headers.get('content-type') || 'image/webp',
    folder,
  })

  if (isDatabaseConfigured()) {
    const db = getDb()
    await db.insert(mediaAssets).values({
      filename: inferredName,
      url: uploaded.url,
      key: uploaded.key,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
      folder,
    })
    await db.insert(auditLogs).values({
      actorEmail: actor.email.toLowerCase(),
      action: 'ai_upload_image_url',
      entityType: 'media_asset',
      afterData: { url: uploaded.url, folder, sizeBytes: uploaded.sizeBytes },
      details: { filename: inferredName },
    })
  }

  return uploaded
}

export async function uploadImageBase64ForAi(
  actor: AdminActor,
  input: { base64: string; filename: string; folder?: string; mimeType?: string }
) {
  assertPermission(actor, 'manage_media')
  const cleaned = input.base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim()
  if (!cleaned) {
    throw new Error('Base64 image data is required')
  }
  const buffer = Buffer.from(cleaned, 'base64')
  const folder = input.folder?.trim() || 'ai-uploads'
  const filename = input.filename.trim() || 'ai-upload.webp'

  const uploaded = await uploadMediaBuffer({
    buffer,
    filename,
    mimeType: input.mimeType || 'image/webp',
    folder,
  })

  if (isDatabaseConfigured()) {
    const db = getDb()
    await db.insert(mediaAssets).values({
      filename,
      url: uploaded.url,
      key: uploaded.key,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
      folder,
    })
    await db.insert(auditLogs).values({
      actorEmail: actor.email.toLowerCase(),
      action: 'ai_upload_image_base64',
      entityType: 'media_asset',
      afterData: { url: uploaded.url, folder, sizeBytes: uploaded.sizeBytes },
      details: { filename },
    })
  }

  return uploaded
}

function pathBasenameSafe(pathname: string): string {
  const seg = pathname.split('/').filter(Boolean).pop() ?? ''
  return seg.slice(0, 80)
}

// ============================================================================
// 4. Scoped Entity Write Wrappers (All Route Through RBAC + Review Queue)
// ============================================================================

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v
  }
  return out
}

export async function upsertOrgForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  const id = typeof cleanRaw.id === 'string' && cleanRaw.id.trim() ? cleanRaw.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(orgs).where(eq(orgs.id, id)).limit(1)
    if (row) existing = { ...row }
  }

  return upsertOrg(actor, {
    ...existing,
    ...cleanRaw,
    name: cleanRaw.name ?? existing.name,
    slug: cleanRaw.slug ?? existing.slug,
    shortCode: cleanRaw.shortCode ?? cleanRaw.tag ?? existing.shortCode ?? undefined,
    region: cleanRaw.region ?? existing.region ?? 'IN',
    status: cleanRaw.status ?? existing.status ?? 'active',
  })
}

export async function upsertPlayerForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  const id = typeof cleanRaw.id === 'string' && cleanRaw.id.trim() ? cleanRaw.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(players).where(eq(players.id, id)).limit(1)
    if (row) existing = { ...row }
  }

  const gameId =
    (await resolveGameId({
      gameId: cleanRaw.gameId as string | undefined,
      gameSlug: cleanRaw.gameSlug as string | undefined,
    })) ??
    (typeof existing.gameId === 'string' ? existing.gameId : null)
  if (!gameId) {
    throw new Error(
      `Could not resolve gameId. Pass a valid gameId UUID or gameSlug (e.g. "bgmi", "valorant", "cs2", "lol", "dota2", "free-fire", "chess").`
    )
  }

  const hasOrgInput =
    cleanRaw.currentOrgId !== undefined ||
    cleanRaw.orgId !== undefined ||
    cleanRaw.orgSlug !== undefined ||
    cleanRaw.orgName !== undefined
  const resolvedOrgId = hasOrgInput
    ? await resolveOrgId({
        orgId: (cleanRaw.currentOrgId ?? cleanRaw.orgId) as string | undefined,
        orgSlug: cleanRaw.orgSlug as string | undefined,
        orgName: cleanRaw.orgName as string | undefined,
      })
    : undefined

  // Preserve existing statsSourceUrls and merge any new sourceUrl/statsSourceUrls
  const existingUrls = Array.isArray(existing.statsSourceUrls)
    ? (existing.statsSourceUrls as string[]).filter(Boolean)
    : []
  const incomingUrls = Array.isArray(cleanRaw.statsSourceUrls)
    ? (cleanRaw.statsSourceUrls as string[]).filter(Boolean)
    : []
  const incomingSingle =
    typeof cleanRaw.sourceUrl === 'string' && cleanRaw.sourceUrl.trim()
      ? [cleanRaw.sourceUrl.trim()]
      : []
  const mergedStatsUrls =
    incomingUrls.length > 0
      ? Array.from(new Set([...existingUrls, ...incomingUrls, ...incomingSingle]))
      : incomingSingle.length > 0
        ? Array.from(new Set([...existingUrls, ...incomingSingle]))
        : existingUrls

  return upsertPlayer(actor, {
    ...existing,
    ...cleanRaw,
    gameId,
    currentOrgId: hasOrgInput
      ? (resolvedOrgId ?? cleanRaw.currentOrgId ?? null)
      : (existing.currentOrgId ?? null),
    currentTeamId:
      cleanRaw.currentTeamId !== undefined
        ? cleanRaw.currentTeamId
        : (existing.currentTeamId ?? null),
    ign: cleanRaw.ign ?? cleanRaw.name ?? existing.ign,
    slug: cleanRaw.slug ?? existing.slug,
    nationality: cleanRaw.nationality ?? existing.nationality,
    role: cleanRaw.role ?? existing.role ?? 'Player',
    status: cleanRaw.status ?? existing.status ?? 'active',
    statsSourceUrls: mergedStatsUrls,
  })
}

export async function upsertCreatorForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  const id = typeof cleanRaw.id === 'string' && cleanRaw.id.trim() ? cleanRaw.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(orgCreators).where(eq(orgCreators.id, id)).limit(1)
    if (row) existing = { ...row }
  }

  const hasGameInput =
    cleanRaw.primaryGameId !== undefined ||
    cleanRaw.gameId !== undefined ||
    cleanRaw.primaryGameSlug !== undefined ||
    cleanRaw.gameSlug !== undefined
  const primaryGameId = hasGameInput
    ? await resolveGameId({
        gameId: (cleanRaw.primaryGameId ?? cleanRaw.gameId) as string | undefined,
        gameSlug: (cleanRaw.primaryGameSlug ?? cleanRaw.gameSlug) as string | undefined,
      })
    : undefined

  const hasOrgInput =
    cleanRaw.orgId !== undefined ||
    cleanRaw.orgSlug !== undefined ||
    cleanRaw.orgName !== undefined
  const orgId = hasOrgInput
    ? await resolveOrgId({
        orgId: cleanRaw.orgId as string | undefined,
        orgSlug: cleanRaw.orgSlug as string | undefined,
        orgName: cleanRaw.orgName as string | undefined,
      })
    : undefined

  return upsertCreator(actor, {
    ...existing,
    ...cleanRaw,
    name: cleanRaw.name ?? existing.name,
    slug: cleanRaw.slug ?? existing.slug,
    orgId: hasOrgInput ? (orgId ?? cleanRaw.orgId ?? null) : (existing.orgId ?? null),
    primaryGameId: hasGameInput
      ? (primaryGameId ?? cleanRaw.primaryGameId ?? null)
      : (existing.primaryGameId ?? null),
    category: cleanRaw.category ?? existing.category ?? 'Content Creator',
    status: cleanRaw.status ?? existing.status ?? 'active',
  })
}

export async function upsertTeamForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  const id = typeof cleanRaw.id === 'string' && cleanRaw.id.trim() ? cleanRaw.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(teams).where(eq(teams.id, id)).limit(1)
    if (row) existing = { ...row }
  }

  const gameId =
    (await resolveGameId({
      gameId: cleanRaw.gameId as string | undefined,
      gameSlug: cleanRaw.gameSlug as string | undefined,
    })) ??
    (typeof existing.gameId === 'string' ? existing.gameId : null)
  if (!gameId) {
    throw new Error(
      `Could not resolve gameId. Pass a valid gameId UUID or gameSlug (e.g. "bgmi", "valorant", "cs2").`
    )
  }

  const hasOrgInput =
    cleanRaw.orgId !== undefined ||
    cleanRaw.orgSlug !== undefined ||
    cleanRaw.orgName !== undefined
  const orgId = hasOrgInput
    ? await resolveOrgId({
        orgId: cleanRaw.orgId as string | undefined,
        orgSlug: cleanRaw.orgSlug as string | undefined,
        orgName: cleanRaw.orgName as string | undefined,
      })
    : undefined

  return upsertTeam(actor, {
    ...existing,
    ...cleanRaw,
    gameId,
    orgId: hasOrgInput ? (orgId ?? cleanRaw.orgId ?? null) : (existing.orgId ?? null),
    name: cleanRaw.name ?? existing.name,
    slug: cleanRaw.slug ?? existing.slug,
    tag:
      cleanRaw.tag ??
      existing.tag ??
      String(cleanRaw.name ?? existing.name ?? '').slice(0, 5).toUpperCase(),
    region: cleanRaw.region ?? existing.region ?? 'IN',
    status: cleanRaw.status ?? existing.status ?? 'active',
  })
}

export async function upsertTournamentForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  const id = typeof cleanRaw.id === 'string' && cleanRaw.id.trim() ? cleanRaw.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(tournaments).where(eq(tournaments.id, id)).limit(1)
    if (row) existing = { ...row }
  }

  const gameId =
    (await resolveGameId({
      gameId: cleanRaw.gameId as string | undefined,
      gameSlug: cleanRaw.gameSlug as string | undefined,
    })) ??
    (typeof existing.gameId === 'string' ? existing.gameId : null)
  if (!gameId) {
    throw new Error(
      `Could not resolve gameId. Pass a valid gameId UUID or gameSlug (e.g. "bgmi", "valorant", "cs2", "lol", "dota2", "free-fire").`
    )
  }

  return upsertTournament(actor, {
    ...existing,
    ...cleanRaw,
    gameId,
    name: cleanRaw.name ?? existing.name,
    slug: cleanRaw.slug ?? existing.slug,
    shortName:
      cleanRaw.shortName ??
      existing.shortName ??
      String(cleanRaw.name ?? existing.name ?? '').slice(0, 40),
    tier: cleanRaw.tier ?? existing.tier ?? 'C',
    status: cleanRaw.status ?? existing.status ?? 'draft',
    region: cleanRaw.region ?? existing.region ?? 'IN',
    organizer: cleanRaw.organizer ?? existing.organizer ?? 'TBA',
    venue: cleanRaw.venue ?? existing.venue ?? 'Online',
    isLan: cleanRaw.isLan !== undefined ? Boolean(cleanRaw.isLan) : Boolean(existing.isLan ?? false),
    isOfficialCircuit:
      cleanRaw.isOfficialCircuit !== undefined
        ? Boolean(cleanRaw.isOfficialCircuit)
        : Boolean(existing.isOfficialCircuit ?? false),
    prizePoolInr:
      cleanRaw.prizePoolInr !== undefined
        ? Number(cleanRaw.prizePoolInr)
        : Number(existing.prizePoolInr ?? 0),
    prizePoolUsd:
      cleanRaw.prizePoolUsd !== undefined
        ? Number(cleanRaw.prizePoolUsd)
        : Number(existing.prizePoolUsd ?? 0),
  })
}

// ============================================================================
// 5. Bulk AI JSON Import (Step 1: Zero-Setup Preview & Apply)
// ============================================================================

export type AiImportEntityType = 'org' | 'player' | 'creator' | 'team' | 'tournament'

export interface AiImportPreviewRow {
  index: number
  label: string
  action: 'create' | 'update'
  existingMatch: { id: string; label: string; slug: string } | null
  warnings: string[]
  payload: Record<string, unknown>
}

export async function previewAiImport(
  actor: AdminActor,
  entityType: AiImportEntityType,
  items: Record<string, unknown>[]
): Promise<{ rows: AiImportPreviewRow[]; total: number; duplicates: number }> {
  const rows: AiImportPreviewRow[] = []
  let duplicates = 0

  for (let i = 0; i < Math.min(items.length, 50); i += 1) {
    const raw = items[i] ?? {}
    const label = String(
      raw.name ?? raw.ign ?? raw.shortName ?? `Row ${i + 1}`
    ).trim()
    const warnings: string[] = []

    if (!label || label.startsWith('Row ')) {
      warnings.push('Missing required name/ign')
    }
    if (entityType === 'player' || entityType === 'team' || entityType === 'tournament') {
      const gameId = await resolveGameId({
        gameId: raw.gameId as string | undefined,
        gameSlug: raw.gameSlug as string | undefined,
      })
      if (!gameId) {
        warnings.push('Missing or unknown gameSlug/gameId')
      }
    }

    const search = await searchEntitiesForAi({
      query: label,
      type: entityType,
      limit: 5,
    })

    const bucket =
      entityType === 'org'
        ? search.orgs
        : entityType === 'team'
          ? search.teams
          : entityType === 'player'
            ? search.players
            : entityType === 'tournament'
              ? search.tournaments
              : search.creators

    const exact = bucket.find((b) => {
      const bName = ('ign' in b ? b.ign : b.name).toLowerCase()
      return bName === label.toLowerCase() || b.slug === label.toLowerCase()
    })

    let existingMatch: AiImportPreviewRow['existingMatch'] = null
    if (exact) {
      duplicates += 1
      existingMatch = {
        id: exact.id,
        label: 'ign' in exact ? exact.ign : exact.name,
        slug: exact.slug,
      }
      if ('verifiedLocked' in exact && exact.verifiedLocked && actor.role !== 'super_admin') {
        warnings.push(`"${existingMatch.label}" is verified & locked by Super Admin.`)
      } else if (!raw.id) {
        warnings.push(`Matches existing record "${existingMatch.label}" — will update if ID attached or review carefully.`)
      }
    }

    rows.push({
      index: i,
      label,
      action: raw.id || exact ? 'update' : 'create',
      existingMatch,
      warnings,
      payload: raw,
    })
  }

  return {
    rows,
    total: rows.length,
    duplicates,
  }
}

export async function applyAiImport(
  actor: AdminActor,
  entityType: AiImportEntityType,
  items: Record<string, unknown>[]
): Promise<{
  results: { index: number; label: string; ok: boolean; queued?: boolean; id?: string; error?: string }[]
  succeeded: number
  queued: number
  failed: number
}> {
  const results: {
    index: number
    label: string
    ok: boolean
    queued?: boolean
    id?: string
    error?: string
  }[] = []
  let succeeded = 0
  let queued = 0
  let failed = 0

  for (let i = 0; i < Math.min(items.length, 50); i += 1) {
    const raw = items[i] ?? {}
    const label = String(raw.name ?? raw.ign ?? `Row ${i + 1}`).trim()
    try {
      let res: unknown
      if (entityType === 'org') res = await upsertOrgForAi(actor, raw)
      else if (entityType === 'player') res = await upsertPlayerForAi(actor, raw)
      else if (entityType === 'creator') res = await upsertCreatorForAi(actor, raw)
      else if (entityType === 'team') res = await upsertTeamForAi(actor, raw)
      else if (entityType === 'tournament') res = await upsertTournamentForAi(actor, raw)
      else throw new Error(`Unsupported entityType: ${entityType}`)

      const obj = (res ?? {}) as { id?: string; queued?: boolean; reviewQueueId?: string }
      const wasQueued = Boolean(obj.queued || obj.reviewQueueId)
      if (wasQueued) queued += 1
      succeeded += 1
      results.push({
        index: i,
        label,
        ok: true,
        queued: wasQueued,
        id: obj.id ?? obj.reviewQueueId,
      })
    } catch (err) {
      failed += 1
      results.push({
        index: i,
        label,
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to import row',
      })
    }
  }

  return { results, succeeded, queued, failed }
}

// ============================================================================
// 6. MCP Tool Definitions + Dispatcher + OpenAPI 3.1 Spec
// ============================================================================

export const AI_MCP_TOOLS = [
  {
    name: 'list_games',
    description:
      'List all active EsportsTalks games (id, slug, name, shortName, engineType). Always call this first when adding players or teams.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'search_entities',
    description:
      'Search existing orgs, teams, players, creators, and tournaments in EsportsTalks to avoid creating duplicates.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string', description: 'Name, IGN, tag, or slug to search' },
        type: {
          type: 'string',
          enum: ['all', 'org', 'team', 'player', 'creator', 'tournament'],
        },
        limit: { type: 'number', description: 'Max results per type (1-25)' },
      },
    },
  },
  {
    name: 'upsert_org',
    description:
      'Create or update an esports organization. Contributors are automatically routed to the CMS review queue.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        id: { type: 'string', description: 'Existing org UUID when updating' },
        name: { type: 'string' },
        shortCode: { type: 'string' },
        slug: { type: 'string' },
        region: { type: 'string', description: 'e.g. IN, SEA, EU, NA, GLOBAL' },
        status: { type: 'string', enum: ['active', 'inactive', 'disbanded'] },
        headquarters: { type: 'string' },
        foundedYear: { type: 'number' },
        ceo: { type: 'string' },
        founders: { type: 'array', items: { type: 'string' } },
        sponsors: { type: 'array', items: { type: 'string' } },
        description: { type: 'string' },
        logoUrl: { type: 'string' },
        bannerUrl: { type: 'string' },
        sourceUrl: { type: 'string' },
      },
    },
  },
  {
    name: 'upsert_player',
    description:
      'Create or update a pro esports player. On updates (when id is provided), omitted fields are preserved automatically — only the fields you pass are updated. Pass ign (+ gameSlug/gameId) when creating. Pass gameSlug (e.g. "bgmi", "valorant", "chess") or gameId, and optional orgName/orgSlug.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Existing player UUID when updating' },
        ign: { type: 'string' },
        slug: { type: 'string', description: 'Preserved automatically on update if omitted' },
        realName: { type: 'string' },
        birthDate: { type: 'string', description: 'YYYY-MM-DD' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        orgName: { type: 'string' },
        orgSlug: { type: 'string' },
        nationality: { type: 'string' },
        role: { type: 'string' },
        status: { type: 'string', enum: ['active', 'inactive', 'retired', 'free_agent', 'benched'] },
        photoUrl: { type: 'string' },
        bio: { type: 'string' },
        statsSourceUrls: { type: 'array', items: { type: 'string' } },
        sourceUrl: { type: 'string', description: 'Appended to statsSourceUrls without wiping existing links' },
      },
    },
  },
  {
    name: 'upsert_creator',
    description:
      'Create or update a content creator or streamer, optionally linked to an org or game.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        realName: { type: 'string' },
        orgName: { type: 'string' },
        orgSlug: { type: 'string' },
        primaryGameSlug: { type: 'string' },
        category: { type: 'string' },
        status: { type: 'string', enum: ['active', 'inactive'] },
        photoUrl: { type: 'string' },
        bio: { type: 'string' },
        sourceUrl: { type: 'string' },
      },
    },
  },
  {
    name: 'upsert_team',
    description:
      'Create or update a game-specific team division under an organization.',
    inputSchema: {
      type: 'object',
      required: ['name', 'tag'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        tag: { type: 'string' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        orgName: { type: 'string' },
        orgSlug: { type: 'string' },
        region: { type: 'string' },
        status: { type: 'string', enum: ['active', 'inactive', 'disbanded'] },
        logoUrl: { type: 'string' },
      },
    },
  },
  {
    name: 'get_entity_detail',
    description:
      'Fetch the full existing record for an org, team, player, creator, or tournament by UUID or slug. Always read before updating so existing fields are not wiped.',
    inputSchema: {
      type: 'object',
      required: ['type', 'id'],
      properties: {
        type: {
          type: 'string',
          enum: ['org', 'team', 'player', 'creator', 'tournament'],
        },
        id: { type: 'string', description: 'Entity UUID or slug' },
      },
    },
  },
  {
    name: 'upsert_tournament',
    description:
      'Create or update a tournament. Pass gameSlug (e.g. "bgmi", "valorant") or gameId. Respects verifiedLocked and routes Contributors to the review queue.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        id: { type: 'string', description: 'Existing tournament UUID when updating' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        name: { type: 'string' },
        shortName: { type: 'string' },
        slug: { type: 'string' },
        tier: { type: 'string', description: 'e.g. S, A, B, C' },
        status: { type: 'string', enum: ['draft', 'upcoming', 'live', 'completed'] },
        region: { type: 'string', description: 'e.g. IN, SEA, EU, NA, GLOBAL' },
        organizer: { type: 'string' },
        venue: { type: 'string' },
        isLan: { type: 'boolean' },
        isOfficialCircuit: { type: 'boolean' },
        prizePoolInr: { type: 'number' },
        prizePoolUsd: { type: 'number' },
        startsAt: { type: 'string', description: 'ISO date string' },
        endsAt: { type: 'string', description: 'ISO date string' },
        logoUrl: { type: 'string' },
        bannerUrl: { type: 'string' },
        formatSummary: { type: 'string' },
        sourceUrl: { type: 'string' },
      },
    },
  },
  {
    name: 'upload_image_from_url',
    description:
      'Download a public raster image (JPEG/PNG/WebP/AVIF/GIF, max 8 MB) and upload it to EsportsTalks R2 CDN. Returns the permanent CDN URL.',
    inputSchema: {
      type: 'object',
      required: ['url'],
      properties: {
        url: { type: 'string', description: 'Public HTTPS image URL' },
        filename: { type: 'string' },
        folder: { type: 'string', description: 'e.g. orgs, players, creators' },
      },
    },
  },
  {
    name: 'upload_image_base64',
    description:
      'Upload a base64-encoded raster image (JPEG/PNG/WebP/AVIF/GIF, max 8 MB) to EsportsTalks R2 CDN. Returns the permanent CDN URL.',
    inputSchema: {
      type: 'object',
      required: ['base64', 'filename'],
      properties: {
        base64: { type: 'string', description: 'Raw base64 string or data:image/...;base64,...' },
        filename: { type: 'string', description: 'e.g. logo.webp' },
        folder: { type: 'string', description: 'e.g. orgs, players, creators, tournaments' },
        mimeType: { type: 'string', description: 'e.g. image/webp, image/png' },
      },
    },
  },
]

export async function executeAiMcpTool(
  actor: AdminActor,
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  switch (name) {
    case 'list_games':
      return listGamesForAi()
    case 'search_entities':
      return searchEntitiesForAi({
        query: String(args.query ?? ''),
        type: (args.type as 'all' | 'org' | 'team' | 'player' | 'creator' | 'tournament') ?? 'all',
        limit: args.limit !== undefined ? Number(args.limit) : undefined,
      })
    case 'get_entity_detail':
      return getEntityDetailForAi(
        String(args.type ?? 'org') as AiDetailEntityType,
        String(args.id ?? '')
      )
    case 'upsert_org':
      return upsertOrgForAi(actor, args)
    case 'upsert_player':
      return upsertPlayerForAi(actor, args)
    case 'upsert_creator':
      return upsertCreatorForAi(actor, args)
    case 'upsert_team':
      return upsertTeamForAi(actor, args)
    case 'upsert_tournament':
      return upsertTournamentForAi(actor, args)
    case 'upload_image_from_url':
      return uploadImageFromUrlForAi(actor, {
        url: String(args.url ?? ''),
        filename: args.filename ? String(args.filename) : undefined,
        folder: args.folder ? String(args.folder) : undefined,
      })
    case 'upload_image_base64':
      return uploadImageBase64ForAi(actor, {
        base64: String(args.base64 ?? ''),
        filename: String(args.filename ?? 'upload.webp'),
        folder: args.folder ? String(args.folder) : undefined,
        mimeType: args.mimeType ? String(args.mimeType) : undefined,
      })
    default:
      throw new Error(`Unknown or disallowed AI tool: ${name}`)
  }
}

export function buildAiOpenApiSpec(baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/$/, '')
  return {
    openapi: '3.1.0',
    info: {
      title: 'EsportsTalks CMS AI Bridge',
      version: '1.0.0',
      description:
        'Scoped CMS actions for Bring-Your-Own-AI contributors. Authenticate with Bearer et_ai_... generated inside admin.esportstalks.com/ai-connect. No DB credentials required; contributor edits automatically route to the review queue.',
    },
    servers: [{ url: cleanBase }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'et_ai_token',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/api/ai/tools/games': {
        get: {
          operationId: 'listGames',
          summary: 'List all active EsportsTalks games',
          responses: { '200': { description: 'Active games list' } },
        },
      },
      '/api/ai/tools/search': {
        get: {
          operationId: 'searchEntities',
          summary: 'Search orgs, teams, players, creators, and tournaments',
          parameters: [
            { name: 'q', in: 'query', required: true, schema: { type: 'string' } },
            {
              name: 'type',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['all', 'org', 'team', 'player', 'creator', 'tournament'],
              },
            },
          ],
          responses: { '200': { description: 'Matching entities' } },
        },
      },
      '/api/ai/tools/entity': {
        get: {
          operationId: 'getEntityDetail',
          summary: 'Fetch full existing entity record by type and UUID or slug before updating',
          parameters: [
            {
              name: 'type',
              in: 'query',
              required: true,
              schema: {
                type: 'string',
                enum: ['org', 'team', 'player', 'creator', 'tournament'],
              },
            },
            { name: 'id', in: 'query', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Full entity record' },
            '404': { description: 'Entity not found' },
          },
        },
      },
      '/api/ai/tools/orgs': {
        post: {
          operationId: 'upsertOrg',
          summary: 'Create or update an esports organization',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', required: ['name'] },
              },
            },
          },
          responses: { '200': { description: 'Saved or queued for review' } },
        },
      },
      '/api/ai/tools/players': {
        post: {
          operationId: 'upsertPlayer',
          summary: 'Create or update an esports player',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', required: ['ign'] },
              },
            },
          },
          responses: { '200': { description: 'Saved or queued for review' } },
        },
      },
      '/api/ai/tools/creators': {
        post: {
          operationId: 'upsertCreator',
          summary: 'Create or update a content creator or streamer',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', required: ['name'] },
              },
            },
          },
          responses: { '200': { description: 'Saved or queued for review' } },
        },
      },
      '/api/ai/tools/teams': {
        post: {
          operationId: 'upsertTeam',
          summary: 'Create or update a team division',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', required: ['name', 'tag'] },
              },
            },
          },
          responses: { '200': { description: 'Saved or queued for review' } },
        },
      },
      '/api/ai/tools/tournaments': {
        post: {
          operationId: 'upsertTournament',
          summary: 'Create or update a tournament (respects verifiedLocked and review queue)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', required: ['name'] },
              },
            },
          },
          responses: { '200': { description: 'Saved or queued for review' } },
        },
      },
      '/api/ai/tools/upload-image': {
        post: {
          operationId: 'uploadImage',
          summary: 'Upload a raster image (via HTTPS url or base64) to R2 CDN',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    url: { type: 'string' },
                    base64: { type: 'string' },
                    filename: { type: 'string' },
                    folder: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Uploaded image CDN URL' } },
        },
      },
    },
  }
}
