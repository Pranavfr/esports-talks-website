import crypto from 'node:crypto'
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { ciLike, getDb, isDatabaseConfigured } from '../db/client'
import {
  adminUsers,
  aiBatchProgress,
  articles,
  auditLogs,
  cmsAiKeys,
  ewcSeasonSettings,
  gameCodexCategories,
  gameCodexEntries,
  games,
  liveStreams,
  matches,
  mediaAssets,
  orgCreators,
  orgs,
  players,
  teams,
  tournaments,
  tournamentParticipants,
  tournamentStages,
  tournamentTiers,
} from '../db/schema/index'
import { uploadMediaBuffer } from '../storage/r2'
import { assertPermission, type AdminActor } from './rbac'
import {
  bulkAddTournamentTeams,
  concludeTournament,
  listRankingsAdmin,
  recordOrUpdateBrMatch,
  recordOrUpdateSeriesMatch,
  recalculateTournamentStandingsFromMatches,
  resolveAdminActorByEmail,
  saveArticleWithRbac,
  saveRankingSnapshot,
  saveTournamentOverallStandings,
  switchPlayerOrg,
  upsertCreator,
  upsertGame,
  upsertLiveStream,
  upsertOrg,
  upsertPlayer,
  upsertTeam,
  upsertTournament,
  upsertTournamentStage,
  upsertTournamentTier,
  recordCreatorViewership,
  recordEarningsEntry,
  deletePlayerTenure,
  listAdminUsers,
  listReviewQueue,
  processReviewQueueItem,
  upsertAdminUser,
} from './cms-ops'
import { sendCmsAlertCampaign } from './activity-alerts'
import {
  upsertCodexCategory,
  upsertCodexEntry,
} from './codex-ops'
import { getPublicTournamentDetail, getTopOrgsByEarnings, getLiveMatchesGlobal } from './store'
import { syncCreatorStreamTelemetry } from './stream-telemetry'
import { addLineupAchievement } from './lineup-achievements'
import {
  advanceBracketMatch,
  getTournamentH2hStandings,
  validateTournamentData,
} from './tournament-ops-extra'
import {
  findOrphanMediaForAi,
  getPlayerHistoryForAi,
  mergeDuplicatePlayersForAi,
} from './ai-p1-ops'
import { defaultEwcClubPoints, EWC_CLUB_POINTS_BY_PLACEMENT, getEwcHubData } from './ewc'
import {
  AI_EXTRA_MCP_TOOLS,
  AI_EXTRA_WRITE_TOOLS,
  executeAiExtraMcpTool,
} from './ai-cms-full'
import { slugify } from './validators'
import { normalizeBracketMetadata } from './bracket-metadata'

const AI_KEY_PREFIX = 'et_ai_'
const AI_RATE_WINDOW_MS = 60_000
const AI_RATE_MAX_PER_MIN = 90
const aiKeyRateMap = new Map<string, { count: number; resetAt: number }>()

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex')
}

function getDefaultAiRateLimitForRole(role: string): number {
  if (role === 'super_admin') return 0 // Unlimited by default for Super Admins
  if (role === 'managing_editor' || role === 'stats_lead') return 180
  return AI_RATE_MAX_PER_MIN
}

function getEffectiveAiRateLimit(
  role: string,
  customLimit: number | null | undefined
): number {
  if (customLimit !== null && customLimit !== undefined && Number.isFinite(customLimit)) {
    return Math.max(0, Math.floor(customLimit))
  }
  return getDefaultAiRateLimitForRole(role)
}

function checkAiRateLimit(keyId: string, maxPerMin: number): void {
  if (maxPerMin <= 0) return // 0 = unlimited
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
  if (bucket.count > maxPerMin) {
    throw new Error(
      `AI API key rate limit exceeded (${maxPerMin} requests/minute). Ask a Super Admin to raise your limit in CMS -> AI Connect.`
    )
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
  rateLimitPerMin: number | null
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
      rateLimitPerMin: inserted.rateLimitPerMin ?? null,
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
    rateLimitPerMin: r.rateLimitPerMin ?? null,
    lastUsedAt: r.lastUsedAt?.toISOString() ?? null,
    usageCount: r.usageCount,
    createdAt: r.createdAt.toISOString(),
    revokedAt: r.revokedAt?.toISOString() ?? null,
  }))
}

export async function updateAiKeyRateLimit(
  actor: AdminActor,
  keyId: string,
  rateLimitPerMin: number | null
): Promise<{ ok: true; id: string; rateLimitPerMin: number | null }> {
  if (actor.role !== 'super_admin') {
    throw new Error('Forbidden: Only Super Admins can customize AI API key rate limits.')
  }
  if (!isDatabaseConfigured()) {
    throw new Error('Database not configured')
  }
  let sanitized: number | null = null
  if (rateLimitPerMin !== null && rateLimitPerMin !== undefined) {
    const n = Math.floor(Number(rateLimitPerMin))
    if (!Number.isFinite(n) || n < 0 || n > 10_000) {
      throw new Error('rateLimitPerMin must be null (role default), 0 (unlimited), or 1–10000')
    }
    sanitized = n
  }
  const db = getDb()
  const [updated] = await db
    .update(cmsAiKeys)
    .set({ rateLimitPerMin: sanitized })
    .where(eq(cmsAiKeys.id, keyId))
    .returning({ id: cmsAiKeys.id, ownerEmail: cmsAiKeys.ownerEmail, label: cmsAiKeys.label })
  if (!updated) {
    throw new Error('AI key not found')
  }
  await db.insert(auditLogs).values({
    actorEmail: actor.email.toLowerCase(),
    action: 'update_ai_key_rate_limit',
    entityType: 'cms_ai_key',
    entityId: updated.id,
    afterData: { rateLimitPerMin: sanitized },
    details: { ownerEmail: updated.ownerEmail, label: updated.label },
  })
  return { ok: true, id: updated.id, rateLimitPerMin: sanitized }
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

export interface AiKeyContext {
  actor: AdminActor
  keyLabel: string
  keyPrefix: string
}

export interface AiActivityEntry {
  id: string
  actorEmail: string
  action: string
  entityType: string
  entityId: string | null
  details: Record<string, unknown>
  createdAt: string
}

export interface AiToolCallMeta {
  source?: 'mcp' | 'rest' | 'import'
  keyLabel?: string | null
  keyPrefix?: string | null
}

const AI_ACTIVITY_ACTIONS = [
  'mcp_tool_call',
  'create_ai_key',
  'revoke_ai_key',
  'ai_upload_image_url',
  'ai_upload_image_base64',
  'ai_import_upload_image',
] as const

export async function resolveKeyContextFromAiKey(
  rawKey: string | undefined
): Promise<AiKeyContext | null> {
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

  const actor = await resolveAdminActorByEmail(keyRow.ownerEmail)
  if (!actor) return null

  const effectiveLimit = getEffectiveAiRateLimit(actor.role, keyRow.rateLimitPerMin)
  checkAiRateLimit(keyRow.id, effectiveLimit)

  // Update telemetry non-destructively
  db.update(cmsAiKeys)
    .set({
      lastUsedAt: new Date(),
      usageCount: sql`${cmsAiKeys.usageCount} + 1`,
    })
    .where(eq(cmsAiKeys.id, keyRow.id))
    .catch(() => {})

  return {
    actor,
    keyLabel: keyRow.label,
    keyPrefix: keyRow.keyPrefix,
  }
}

export async function resolveActorFromAiKey(
  rawKey: string | undefined
): Promise<AdminActor | null> {
  const ctx = await resolveKeyContextFromAiKey(rawKey)
  return ctx?.actor ?? null
}

export async function listAiActivityForCms(
  actor: AdminActor,
  limit = 60
): Promise<AiActivityEntry[]> {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const safeLimit = Math.min(Math.max(1, Number(limit) || 60), 200)
  const whereClause =
    actor.role === 'super_admin'
      ? inArray(auditLogs.action, [...AI_ACTIVITY_ACTIONS])
      : and(
          inArray(auditLogs.action, [...AI_ACTIVITY_ACTIONS]),
          eq(auditLogs.actorEmail, actor.email.toLowerCase())
        )

  const rows = await db
    .select({
      id: auditLogs.id,
      actorEmail: auditLogs.actorEmail,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      details: auditLogs.details,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt))
    .limit(safeLimit)

  return rows.map((r) => ({
    id: r.id,
    actorEmail: r.actorEmail,
    action: r.action,
    entityType: r.entityType,
    entityId: r.entityId ?? null,
    details: (r.details ?? {}) as Record<string, unknown>,
    createdAt: r.createdAt.toISOString(),
  }))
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

  const orgRows =
    target === 'all' || target === 'org'
      ? await db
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
              or(ciLike(orgs.name, pattern), ciLike(orgs.slug, pattern), ciLike(orgs.shortCode, pattern))
            )
          )
          .limit(limit)
      : []
  const teamRows =
    target === 'all' || target === 'team'
      ? await db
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
              or(ciLike(teams.name, pattern), ciLike(teams.tag, pattern), ciLike(teams.slug, pattern))
            )
          )
          .limit(limit)
      : []
  const playerRows =
    target === 'all' || target === 'player'
      ? await db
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
                ciLike(players.ign, pattern),
                ciLike(players.realName, pattern),
                ciLike(players.slug, pattern)
              )
            )
          )
          .limit(limit)
      : []
  const creatorRows =
    target === 'all' || target === 'creator'
      ? await db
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
                ciLike(orgCreators.name, pattern),
                ciLike(orgCreators.realName, pattern),
                ciLike(orgCreators.slug, pattern)
              )
            )
          )
          .limit(limit)
      : []
  const tourneyRows =
    target === 'all' || target === 'tournament'
      ? await db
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
                ciLike(tournaments.name, pattern),
                ciLike(tournaments.shortName, pattern),
                ciLike(tournaments.slug, pattern)
              )
            )
          )
          .limit(limit)
      : []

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
    if (!row) return null
    const teamRows = await db
      .select({
        id: teams.id,
        name: teams.name,
        tag: teams.tag,
        slug: teams.slug,
        gameId: teams.gameId,
        region: teams.region,
        status: teams.status,
      })
      .from(teams)
      .where(and(isNull(teams.archivedAt), eq(teams.orgId, row.id)))
    const playerRows = await db
      .select({
        id: players.id,
        ign: players.ign,
        realName: players.realName,
        slug: players.slug,
        gameId: players.gameId,
        currentTeamId: players.currentTeamId,
        currentOrgId: players.currentOrgId,
        role: players.role,
        status: players.status,
        nationality: players.nationality,
      })
      .from(players)
      .where(and(isNull(players.archivedAt), eq(players.currentOrgId, row.id)))
    const creatorRows = await db
      .select({
        id: orgCreators.id,
        name: orgCreators.name,
        realName: orgCreators.realName,
        slug: orgCreators.slug,
        category: orgCreators.category,
        status: orgCreators.status,
      })
      .from(orgCreators)
      .where(and(isNull(orgCreators.archivedAt), eq(orgCreators.orgId, row.id)))
    return {
      ...(row as unknown as Record<string, unknown>),
      teams: teamRows,
      players: playerRows,
      creators: creatorRows,
    }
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
    if (!row) return null
    const playerRows = await db
      .select({
        id: players.id,
        ign: players.ign,
        realName: players.realName,
        slug: players.slug,
        gameId: players.gameId,
        currentTeamId: players.currentTeamId,
        currentOrgId: players.currentOrgId,
        role: players.role,
        status: players.status,
        nationality: players.nationality,
      })
      .from(players)
      .where(
        and(
          isNull(players.archivedAt),
          row.orgId
            ? or(
                eq(players.currentTeamId, row.id),
                and(eq(players.currentOrgId, row.orgId), eq(players.gameId, row.gameId))
              )
            : eq(players.currentTeamId, row.id)
        )
      )
    return {
      ...(row as unknown as Record<string, unknown>),
      players: playerRows,
    }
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
  const normalizedSpace = slug.replace(/-/g, ' ')
  const db = getDb()
  const [row] = await db
    .select({ id: games.id })
    .from(games)
    .where(
      or(
        eq(games.slug, slug),
        ciLike(games.shortName, slug),
        ciLike(games.name, slug),
        ...(normalizedSpace !== slug
          ? [ciLike(games.shortName, normalizedSpace), ciLike(games.name, normalizedSpace)]
          : [])
      )
    )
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
          ciLike(orgs.name, lookup),
          ciLike(orgs.shortCode, lookup)
        )
      )
    )
    .limit(1)
  return row?.id ?? null
}

// Helper: Resolve tournamentId / tournamentSlug to UUID
async function resolveTournamentId(input: {
  tournamentId?: string | null
  tournamentSlug?: string | null
}): Promise<string | null> {
  if (input.tournamentId && UUID_REGEX.test(input.tournamentId)) {
    return input.tournamentId
  }
  const lookup = input.tournamentSlug?.trim()
  if (!lookup || !isDatabaseConfigured()) return null
  const db = getDb()
  const [row] = await db
    .select({ id: tournaments.id })
    .from(tournaments)
    .where(
      and(
        isNull(tournaments.archivedAt),
        or(
          eq(tournaments.slug, lookup.toLowerCase()),
          ciLike(tournaments.name, lookup),
          ciLike(tournaments.shortName, lookup)
        )
      )
    )
    .limit(1)
  return row?.id ?? null
}

// Helper: Resolve playerId / playerIgn (+ optional gameId) to player record
async function resolvePlayerRecord(input: {
  playerId?: string | null
  playerIgn?: string | null
  gameId?: string | null
}): Promise<{ id: string; ign: string; role: string; gameId: string; currentOrgId: string | null } | null> {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  if (input.playerId && UUID_REGEX.test(input.playerId)) {
    const [row] = await db
      .select({
        id: players.id,
        ign: players.ign,
        role: players.role,
        gameId: players.gameId,
        currentOrgId: players.currentOrgId,
      })
      .from(players)
      .where(and(isNull(players.archivedAt), eq(players.id, input.playerId)))
      .limit(1)
    return row ?? null
  }
  const ign = input.playerIgn?.trim()
  if (!ign) return null
  const conds = [
    isNull(players.archivedAt),
    or(eq(players.slug, ign.toLowerCase()), ciLike(players.ign, ign)),
  ]
  if (input.gameId) conds.push(eq(players.gameId, input.gameId))
  const [row] = await db
    .select({
      id: players.id,
      ign: players.ign,
      role: players.role,
      gameId: players.gameId,
      currentOrgId: players.currentOrgId,
    })
    .from(players)
    .where(and(...conds))
    .limit(1)
  return row ?? null
}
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

  const MAX_AI_IMAGE_BYTES = 8 * 1024 * 1024
  const contentLenHeader = res.headers.get('content-length')
  if (contentLenHeader) {
    const declaredLen = Number(contentLenHeader)
    if (Number.isFinite(declaredLen) && declaredLen > MAX_AI_IMAGE_BYTES) {
      throw new Error('Image URL exceeds maximum allowed size (8 MB)')
    }
  }
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  if (res.body) {
    const reader = res.body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > MAX_AI_IMAGE_BYTES) {
        await reader.cancel().catch(() => {})
        throw new Error('Image URL exceeds maximum allowed size (8 MB)')
      }
      chunks.push(value)
    }
  }
  const buffer = Buffer.concat(chunks)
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
  const MAX_AI_BASE64_CHARS = Math.ceil((8 * 1024 * 1024 * 4) / 3) + 64
  if (cleaned.length > MAX_AI_BASE64_CHARS) {
    throw new Error('Base64 image exceeds maximum allowed size (8 MB)')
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

function normalizeGalleryUrls(value: unknown): unknown {
  if (!Array.isArray(value)) return value
  return value.map((item) => (typeof item === 'string' ? { url: item } : item))
}

export async function upsertOrgForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  const id = typeof cleanRaw.id === 'string' && cleanRaw.id.trim() ? cleanRaw.id.trim() : null
  const lookupSlug = slugify(
    typeof cleanRaw.slug === 'string' && cleanRaw.slug.trim()
      ? cleanRaw.slug
      : typeof cleanRaw.name === 'string'
        ? cleanRaw.name
        : ''
  )
  let existing: Record<string, unknown> = {}
  if ((id || lookupSlug) && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db
      .select()
      .from(orgs)
      .where(id ? eq(orgs.id, id) : eq(orgs.slug, lookupSlug))
      .limit(1)
    if (row) existing = { ...row }
  }

  const providedCountry =
    typeof cleanRaw.country === 'string' && cleanRaw.country.trim()
      ? cleanRaw.country
      : cleanRaw.country === undefined
        ? undefined
        : existing.country

  if (cleanRaw.galleryUrls !== undefined) {
    cleanRaw.galleryUrls = normalizeGalleryUrls(cleanRaw.galleryUrls)
  }

  return upsertOrg(actor, {
    ...existing,
    ...cleanRaw,
    name: cleanRaw.name ?? existing.name,
    slug: cleanRaw.slug ?? existing.slug,
    shortCode: cleanRaw.shortCode ?? cleanRaw.tag ?? existing.shortCode ?? undefined,
    region: cleanRaw.region ?? existing.region ?? 'IN',
    country: providedCountry ?? existing.country ?? 'India',
    bio:
      cleanRaw.bio !== undefined
        ? cleanRaw.bio
        : cleanRaw.description !== undefined
          ? cleanRaw.description
          : existing.bio,
    status: cleanRaw.status ?? existing.status ?? 'active',
  })
}

export async function upsertPlayerForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  if (cleanRaw.galleryUrls !== undefined) {
    cleanRaw.galleryUrls = normalizeGalleryUrls(cleanRaw.galleryUrls)
  }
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
    dateOfBirth:
      cleanRaw.dateOfBirth !== undefined
        ? cleanRaw.dateOfBirth
        : cleanRaw.birthDate !== undefined
          ? cleanRaw.birthDate
          : existing.dateOfBirth,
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
  if (cleanRaw.galleryUrls !== undefined) {
    cleanRaw.galleryUrls = normalizeGalleryUrls(cleanRaw.galleryUrls)
  }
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

  let sourceUrlFromArray: string | undefined
  if (cleanRaw.sourceUrls !== undefined) {
    if (!Array.isArray(cleanRaw.sourceUrls)) {
      throw new Error('Creator sourceUrls must be an array containing at most one source.')
    }
    if (cleanRaw.sourceUrls.length > 1) {
      throw new Error('Creator records support one source URL. Pass sourceUrl or one sourceUrls entry.')
    }
    if (cleanRaw.sourceUrls.length === 1) {
      const source = cleanRaw.sourceUrls[0]
      if (
        !source ||
        typeof source !== 'object' ||
        !('url' in source) ||
        typeof source.url !== 'string'
      ) {
        throw new Error('Creator sourceUrls entries must include a URL.')
      }
      sourceUrlFromArray = source.url
    }
  }

  return upsertCreator(actor, {
    ...existing,
    ...cleanRaw,
    name: cleanRaw.name ?? existing.name,
    slug: cleanRaw.slug ?? existing.slug,
    orgId: hasOrgInput ? (orgId ?? cleanRaw.orgId ?? null) : (existing.orgId ?? null),
    primaryGameId: hasGameInput
      ? (primaryGameId ?? cleanRaw.primaryGameId ?? null)
      : (existing.primaryGameId ?? null),
    socials:
      cleanRaw.socials && typeof cleanRaw.socials === 'object'
        ? {
            ...((existing.socials as Record<string, unknown> | undefined) ?? {}),
            ...(cleanRaw.socials as Record<string, unknown>),
          }
        : (existing.socials ?? {}),
    category: cleanRaw.category ?? existing.category ?? 'Content Creator',
    status: cleanRaw.status ?? existing.status ?? 'active',
    sourceUrl:
      cleanRaw.sourceUrl !== undefined
        ? cleanRaw.sourceUrl
        : sourceUrlFromArray ?? existing.sourceUrl,
  })
}

export async function upsertTeamForAi(
  actor: AdminActor,
  raw: Record<string, unknown>
) {
  const cleanRaw = stripUndefined(raw)
  if (cleanRaw.galleryUrls !== undefined) {
    cleanRaw.galleryUrls = normalizeGalleryUrls(cleanRaw.galleryUrls)
  }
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
    peakViewers:
      cleanRaw.peakViewers !== undefined
        ? Number(cleanRaw.peakViewers)
        : Number(existing.peakViewers ?? 0),
    avgViewers:
      cleanRaw.avgViewers !== undefined
        ? Number(cleanRaw.avgViewers)
        : Number(existing.avgViewers ?? 0),
    hoursWatched:
      cleanRaw.hoursWatched !== undefined
        ? Number(cleanRaw.hoursWatched)
        : Number(existing.hoursWatched ?? 0),
    airtimeMinutes:
      cleanRaw.airtimeMinutes !== undefined
        ? Number(cleanRaw.airtimeMinutes)
        : Number(existing.airtimeMinutes ?? 0),
    viewershipSource:
      cleanRaw.viewershipSource !== undefined
        ? (cleanRaw.viewershipSource as string | null)
        : ((existing.viewershipSource as string | null) ?? null),
    ...(Array.isArray(cleanRaw.sourceUrls)
      ? { sourceUrls: cleanRaw.sourceUrls }
      : existing.sourceUrls
        ? { sourceUrls: existing.sourceUrls }
        : {}),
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
// 5b. Power Upgrade Helpers (Bulk Players, Missing Data, Stages, Teams, Transfers)
// ============================================================================

export type MissingDataEntityType = 'player' | 'org' | 'creator' | 'tournament'
export type MissingDataField =
  | 'realName'
  | 'bio'
  | 'photoUrl'
  | 'logoUrl'
  | 'bannerUrl'
  | 'statsSourceUrls'
  | 'prizePool'
  | 'viewership'
  | 'primaryPlatform'
  | 'peakViewersWeek'
  | 'any'

export async function bulkUpsertCreatorsForAi(
  actor: AdminActor,
  items: Array<Record<string, unknown>>,
  dryRun = false
) {
  const list = items.slice(0, 25)
  const results: Array<{ index: number; name: string; ok: boolean; dryRun?: boolean; id?: string; error?: string }> = []
  let succeeded = 0
  let failed = 0

  for (let i = 0; i < list.length; i += 1) {
    const raw = list[i] ?? {}
    const label = String(raw.name ?? raw.id ?? `Creator ${i + 1}`).trim()
    if (dryRun) {
      if (!raw.name && !raw.id) {
        failed += 1
        results.push({ index: i, name: label, ok: false, dryRun: true, error: 'Missing name or id' })
      } else {
        succeeded += 1
        results.push({ index: i, name: label, ok: true, dryRun: true })
      }
      continue
    }
    try {
      const res = (await upsertCreatorForAi(actor, raw)) as { id?: string; reviewQueueId?: string }
      succeeded += 1
      results.push({ index: i, name: label, ok: true, id: res?.id ?? res?.reviewQueueId })
    } catch (err) {
      failed += 1
      results.push({
        index: i,
        name: label,
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to upsert creator',
      })
    }
  }

  return { succeeded, failed, total: list.length, dryRun, results }
}

export async function listMediaAssetsForAi(params: {
  query?: string
  folder?: string
  limit?: number
}) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const limit = Math.min(Math.max(1, params.limit ?? 30), 60)
  const conds = []
  if (params.query?.trim()) {
    const pattern = `%${params.query.trim()}%`
    conds.push(ciLike(mediaAssets.filename, pattern))
  }
  if (params.folder?.trim()) {
    conds.push(eq(mediaAssets.folder, params.folder.trim()))
  }
  return db
    .select({
      id: mediaAssets.id,
      filename: mediaAssets.filename,
      url: mediaAssets.url,
      folder: mediaAssets.folder,
      mimeType: mediaAssets.mimeType,
      sizeBytes: mediaAssets.sizeBytes,
      createdAt: mediaAssets.createdAt,
    })
    .from(mediaAssets)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(limit)
}

export async function bulkUpsertPlayersForAi(
  actor: AdminActor,
  rawPlayers: Array<Record<string, unknown>>,
  dryRun = false
): Promise<{
  succeeded: number
  failed: number
  dryRun?: boolean
  results: Array<{
    index: number
    label: string
    ok: boolean
    dryRun?: boolean
    queued?: boolean
    id?: string
    error?: string
  }>
}> {
  if (!Array.isArray(rawPlayers)) {
    throw new Error('players must be an array of player objects.')
  }
  if (rawPlayers.length > 25) {
    throw new Error('bulk_upsert_players supports at most 25 players per call.')
  }

  let succeeded = 0
  let failed = 0
  const results: Array<{
    index: number
    label: string
    ok: boolean
    dryRun?: boolean
    queued?: boolean
    id?: string
    error?: string
  }> = []

  for (let i = 0; i < rawPlayers.length; i += 1) {
    const raw = (rawPlayers[i] ?? {}) as Record<string, unknown>
    const label = String(raw.ign ?? raw.name ?? raw.id ?? `Row ${i + 1}`).trim()
    if (dryRun) {
      if (!raw.ign && !raw.name && !raw.id) {
        failed += 1
        results.push({ index: i, label, ok: false, dryRun: true, error: 'Missing ign or id' })
      } else if (!raw.id && !raw.gameSlug && !raw.gameId) {
        failed += 1
        results.push({ index: i, label, ok: false, dryRun: true, error: 'New player requires gameSlug or gameId' })
      } else {
        succeeded += 1
        results.push({ index: i, label, ok: true, dryRun: true })
      }
      continue
    }
    try {
      const res = (await upsertPlayerForAi(actor, raw)) as {
        id?: string
        queued?: boolean
        reviewQueueId?: string
      } | null
      const wasQueued = Boolean(res?.queued || res?.reviewQueueId)
      succeeded += 1
      results.push({
        index: i,
        label,
        ok: true,
        queued: wasQueued,
        id: res?.id ?? res?.reviewQueueId,
      })
    } catch (err) {
      failed += 1
      results.push({
        index: i,
        label,
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to upsert player',
      })
    }
  }

  return { succeeded, failed, results }
}

function isBlankString(v: unknown): boolean {
  return typeof v !== 'string' || v.trim().length === 0
}

export async function listMissingDataForAi(params: {
  entityType: MissingDataEntityType
  gameSlug?: string
  missingField?: MissingDataField
  limit?: number
  offset?: number
}): Promise<{
  entityType: MissingDataEntityType
  missingField: MissingDataField
  count: number
  totalCount: number
  offset: number
  limit: number
  hasMore: boolean
  nextOffset: number | null
  items: Array<Record<string, unknown>>
}> {
  const missingField: MissingDataField = params.missingField ?? 'any'
  const safeLimit = Math.min(Math.max(1, Number(params.limit) || 30), 100)
  const safeOffset = Math.max(0, Math.floor(Number(params.offset) || 0))
  if (!isDatabaseConfigured()) {
    return {
      entityType: params.entityType,
      missingField,
      count: 0,
      totalCount: 0,
      offset: safeOffset,
      limit: safeLimit,
      hasMore: false,
      nextOffset: null,
      items: [],
    }
  }
  const db = getDb()
  const gameId = params.gameSlug
    ? await resolveGameId({ gameSlug: params.gameSlug })
    : null

  if (params.entityType === 'player') {
    const conds = [isNull(players.archivedAt)]
    if (gameId) conds.push(eq(players.gameId, gameId))
    if (missingField === 'realName') {
      conds.push(or(isNull(players.realName), eq(players.realName, ''))!)
    } else if (missingField === 'bio') {
      conds.push(or(isNull(players.bio), eq(players.bio, ''))!)
    } else if (missingField === 'photoUrl') {
      conds.push(or(isNull(players.photoUrl), eq(players.photoUrl, ''))!)
    } else if (missingField === 'statsSourceUrls') {
      conds.push(sql`json_array_length(${players.statsSourceUrls}) = 0`)
    } else if (missingField === 'any') {
      conds.push(
        or(
          isNull(players.realName),
          eq(players.realName, ''),
          isNull(players.bio),
          eq(players.bio, ''),
          isNull(players.photoUrl),
          eq(players.photoUrl, ''),
          sql`json_array_length(${players.statsSourceUrls}) = 0`
        )!
      )
    }

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(players)
      .where(and(...conds))
    const totalCount = Number(total ?? 0)

    const rows = await db
      .select({
        id: players.id,
        ign: players.ign,
        slug: players.slug,
        gameId: players.gameId,
        currentOrgId: players.currentOrgId,
        role: players.role,
        realName: players.realName,
        bio: players.bio,
        photoUrl: players.photoUrl,
        statsSourceUrls: players.statsSourceUrls,
      })
      .from(players)
      .where(and(...conds))
      .orderBy(players.ign)
      .limit(safeLimit)
      .offset(safeOffset)

    const items = rows.map((r) => {
      const missing: string[] = []
      if (isBlankString(r.realName)) missing.push('realName')
      if (isBlankString(r.bio)) missing.push('bio')
      if (isBlankString(r.photoUrl)) missing.push('photoUrl')
      if (!Array.isArray(r.statsSourceUrls) || r.statsSourceUrls.length === 0) {
        missing.push('statsSourceUrls')
      }
      return { ...r, missingFields: missing }
    })

    const hasMore = safeOffset + items.length < totalCount
    return {
      entityType: 'player',
      missingField,
      count: items.length,
      totalCount,
      offset: safeOffset,
      limit: safeLimit,
      hasMore,
      nextOffset: hasMore ? safeOffset + items.length : null,
      items,
    }
  }

  if (params.entityType === 'org') {
    const conds = [isNull(orgs.archivedAt)]
    if (missingField === 'logoUrl') {
      conds.push(or(isNull(orgs.logoUrl), eq(orgs.logoUrl, ''))!)
    } else if (missingField === 'bannerUrl') {
      conds.push(or(isNull(orgs.bannerUrl), eq(orgs.bannerUrl, ''))!)
    } else if (missingField === 'bio') {
      conds.push(or(isNull(orgs.bio), eq(orgs.bio, ''))!)
    } else if (missingField === 'any') {
      conds.push(
        or(
          isNull(orgs.logoUrl),
          eq(orgs.logoUrl, ''),
          isNull(orgs.bannerUrl),
          eq(orgs.bannerUrl, ''),
          isNull(orgs.bio),
          eq(orgs.bio, '')
        )!
      )
    }

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(orgs)
      .where(and(...conds))
    const totalCount = Number(total ?? 0)

    const rows = await db
      .select({
        id: orgs.id,
        name: orgs.name,
        slug: orgs.slug,
        shortCode: orgs.shortCode,
        region: orgs.region,
        logoUrl: orgs.logoUrl,
        bannerUrl: orgs.bannerUrl,
        bio: orgs.bio,
      })
      .from(orgs)
      .where(and(...conds))
      .orderBy(orgs.name)
      .limit(safeLimit)
      .offset(safeOffset)

    const items = rows.map((r) => {
      const missing: string[] = []
      if (isBlankString(r.logoUrl)) missing.push('logoUrl')
      if (isBlankString(r.bannerUrl)) missing.push('bannerUrl')
      if (isBlankString(r.bio)) missing.push('bio')
      return { ...r, missingFields: missing }
    })

    const hasMore = safeOffset + items.length < totalCount
    return {
      entityType: 'org',
      missingField,
      count: items.length,
      totalCount,
      offset: safeOffset,
      limit: safeLimit,
      hasMore,
      nextOffset: hasMore ? safeOffset + items.length : null,
      items,
    }
  }

  if (params.entityType === 'creator') {
    const conds = [isNull(orgCreators.archivedAt)]
    if (missingField === 'realName') {
      conds.push(or(isNull(orgCreators.realName), eq(orgCreators.realName, ''))!)
    } else if (missingField === 'bio') {
      conds.push(or(isNull(orgCreators.bio), eq(orgCreators.bio, ''))!)
    } else if (missingField === 'photoUrl') {
      conds.push(or(isNull(orgCreators.photoUrl), eq(orgCreators.photoUrl, ''))!)
    } else if (missingField === 'primaryPlatform') {
      conds.push(or(isNull(orgCreators.primaryPlatform), eq(orgCreators.primaryPlatform, ''))!)
    } else if (missingField === 'peakViewersWeek') {
      conds.push(sql`COALESCE(${orgCreators.peakViewersWeek}, 0) = 0`)
    } else if (missingField === 'any') {
      conds.push(
        or(
          isNull(orgCreators.realName),
          eq(orgCreators.realName, ''),
          isNull(orgCreators.bio),
          eq(orgCreators.bio, ''),
          isNull(orgCreators.photoUrl),
          eq(orgCreators.photoUrl, ''),
          isNull(orgCreators.primaryPlatform),
          eq(orgCreators.primaryPlatform, ''),
          sql`COALESCE(${orgCreators.peakViewersWeek}, 0) = 0`
        )!
      )
    }

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(orgCreators)
      .where(and(...conds))
    const totalCount = Number(total ?? 0)

    const rows = await db
      .select({
        id: orgCreators.id,
        name: orgCreators.name,
        slug: orgCreators.slug,
        orgId: orgCreators.orgId,
        category: orgCreators.category,
        realName: orgCreators.realName,
        bio: orgCreators.bio,
        photoUrl: orgCreators.photoUrl,
        primaryPlatform: orgCreators.primaryPlatform,
        peakViewersWeek: orgCreators.peakViewersWeek,
        peakViewersMonth: orgCreators.peakViewersMonth,
        socials: orgCreators.socials,
      })
      .from(orgCreators)
      .where(and(...conds))
      .orderBy(orgCreators.name)
      .limit(safeLimit)
      .offset(safeOffset)

    const items = rows.map((r) => {
      const missing: string[] = []
      if (isBlankString(r.realName)) missing.push('realName')
      if (isBlankString(r.bio)) missing.push('bio')
      if (isBlankString(r.photoUrl)) missing.push('photoUrl')
      if (isBlankString(r.primaryPlatform)) missing.push('primaryPlatform')
      if ((r.peakViewersWeek ?? 0) === 0) missing.push('peakViewersWeek')
      return { ...r, missingFields: missing }
    })

    const hasMore = safeOffset + items.length < totalCount
    return {
      entityType: 'creator',
      missingField,
      count: items.length,
      totalCount,
      offset: safeOffset,
      limit: safeLimit,
      hasMore,
      nextOffset: hasMore ? safeOffset + items.length : null,
      items,
    }
  }

  // tournament
  const conds = [isNull(tournaments.archivedAt)]
  if (gameId) conds.push(eq(tournaments.gameId, gameId))
  if (missingField === 'logoUrl') {
    conds.push(or(isNull(tournaments.logoUrl), eq(tournaments.logoUrl, ''))!)
  } else if (missingField === 'bannerUrl') {
    conds.push(or(isNull(tournaments.bannerUrl), eq(tournaments.bannerUrl, ''))!)
  } else if (missingField === 'prizePool') {
    conds.push(sql`COALESCE(${tournaments.prizePoolUsd}, 0) = 0 AND COALESCE(${tournaments.prizePoolInr}, 0) = 0`)
  } else if (missingField === 'viewership') {
    conds.push(sql`COALESCE(${tournaments.peakViewers}, 0) = 0`)
  } else if (missingField === 'any') {
    conds.push(
      or(
        isNull(tournaments.logoUrl),
        eq(tournaments.logoUrl, ''),
        isNull(tournaments.bannerUrl),
        eq(tournaments.bannerUrl, ''),
        sql`(COALESCE(${tournaments.prizePoolUsd}, 0) = 0 AND COALESCE(${tournaments.prizePoolInr}, 0) = 0)`,
        sql`COALESCE(${tournaments.peakViewers}, 0) = 0`
      )!
    )
  }

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(tournaments)
    .where(and(...conds))
  const totalCount = Number(total ?? 0)

  const rows = await db
    .select({
      id: tournaments.id,
      name: tournaments.name,
      slug: tournaments.slug,
      gameId: tournaments.gameId,
      tier: tournaments.tier,
      status: tournaments.status,
      logoUrl: tournaments.logoUrl,
      bannerUrl: tournaments.bannerUrl,
      prizePoolUsd: tournaments.prizePoolUsd,
      prizePoolInr: tournaments.prizePoolInr,
      peakViewers: tournaments.peakViewers,
      avgViewers: tournaments.avgViewers,
      hoursWatched: tournaments.hoursWatched,
    })
    .from(tournaments)
    .where(and(...conds))
    .orderBy(tournaments.name)
    .limit(safeLimit)
    .offset(safeOffset)

  const items = rows.map((r) => {
    const missing: string[] = []
    if (isBlankString(r.logoUrl)) missing.push('logoUrl')
    if (isBlankString(r.bannerUrl)) missing.push('bannerUrl')
    if ((r.prizePoolUsd ?? 0) === 0 && (r.prizePoolInr ?? 0) === 0) missing.push('prizePool')
    if ((r.peakViewers ?? 0) === 0) missing.push('viewership')
    return { ...r, missingFields: missing }
  })

  const hasMore = safeOffset + items.length < totalCount
  return {
    entityType: 'tournament',
    missingField,
    count: items.length,
    totalCount,
    offset: safeOffset,
    limit: safeLimit,
    hasMore,
    nextOffset: hasMore ? safeOffset + items.length : null,
    items,
  }
}

export async function inspectTableSchemaForAi(params: {
  tableName?: string
  includeCounts?: boolean
}) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const includeCounts = Boolean(params.includeCounts)
  const requested = params.tableName?.trim()

  const tableRows = (await db.all(
    sql.raw(
      `SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name ASC`
    )
  )) as Array<{ name: string; sql: string | null }>

  const validNames = new Set(tableRows.map((r) => r.name))
  const targets =
    requested && requested.toLowerCase() !== 'all'
      ? (() => {
          if (!validNames.has(requested)) {
            throw new Error(
              `Unknown table "${requested}". Available tables: ${Array.from(validNames).join(', ')}`
            )
          }
          return tableRows.filter((r) => r.name === requested)
        })()
      : tableRows

  const tables = await Promise.all(
    targets.map(async (tbl) => {
      const quoted = `"${tbl.name.replace(/"/g, '""')}"`
      const [cols, fks, idxs] = await Promise.all([
        db.all(sql.raw(`PRAGMA table_info(${quoted})`)) as Promise<
          Array<{
            cid: number
            name: string
            type: string
            notnull: number
            dflt_value: string | null
            pk: number
          }>
        >,
        db.all(sql.raw(`PRAGMA foreign_key_list(${quoted})`)) as Promise<
          Array<{
            id: number
            seq: number
            table: string
            from: string
            to: string
            on_update: string
            on_delete: string
          }>
        >,
        db.all(sql.raw(`PRAGMA index_list(${quoted})`)) as Promise<
          Array<{
            seq: number
            name: string
            unique: number
            origin: string
          }>
        >,
      ])

      let rowCount: number | undefined
      if (includeCounts || targets.length === 1) {
        const countRows = (await db.all(
          sql.raw(`SELECT COUNT(*) AS cnt FROM ${quoted}`)
        )) as Array<{ cnt: number }>
        rowCount = Number(countRows[0]?.cnt ?? 0)
      }

      return {
        name: tbl.name,
        ...(rowCount !== undefined ? { rowCount } : {}),
        columns: cols.map((c) => ({
          name: c.name,
          type: c.type,
          notNull: Boolean(c.notnull),
          defaultValue: c.dflt_value,
          primaryKey: c.pk > 0,
        })),
        foreignKeys: fks.map((fk) => ({
          from: fk.from,
          referencesTable: fk.table,
          referencesColumn: fk.to,
          onDelete: fk.on_delete,
          onUpdate: fk.on_update,
        })),
        indexes: idxs.map((idx) => ({
          name: idx.name,
          unique: Boolean(idx.unique),
        })),
        ...(targets.length === 1 ? { createSql: tbl.sql } : {}),
      }
    })
  )

  return {
    tableCount: tables.length,
    tables,
  }
}

export async function listBatchProgressForAi(params: {
  status?: string
  entityType?: string
  limit?: number
}) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const limit = Math.min(Math.max(Number(params.limit ?? 30) || 30, 1), 100)
  const conds = []
  if (params.status?.trim()) {
    conds.push(eq(aiBatchProgress.status, params.status.trim()))
  }
  if (params.entityType?.trim()) {
    conds.push(eq(aiBatchProgress.entityType, params.entityType.trim()))
  }
  const rows = await db
    .select()
    .from(aiBatchProgress)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(aiBatchProgress.updatedAt))
    .limit(limit)

  return { count: rows.length, jobs: rows }
}

export async function getBatchProgressForAi(jobKey: string) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const key = jobKey.trim()
  if (!key) throw new Error('jobKey is required')
  const db = getDb()
  const [row] = await db
    .select()
    .from(aiBatchProgress)
    .where(eq(aiBatchProgress.jobKey, key))
    .limit(1)
  if (!row) return { found: false, jobKey: key, job: null }
  return { found: true, jobKey: key, job: row }
}

export async function upsertBatchProgressForAi(
  actor: AdminActor,
  args: Record<string, unknown>
) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const jobKey = typeof args.jobKey === 'string' ? args.jobKey.trim() : ''
  if (!jobKey) throw new Error('jobKey is required')

  const db = getDb()
  const [existing] = await db
    .select()
    .from(aiBatchProgress)
    .where(eq(aiBatchProgress.jobKey, jobKey))
    .limit(1)

  const now = new Date()
  const incrementBy =
    args.incrementProcessedBy !== undefined && args.incrementProcessedBy !== null
      ? Number(args.incrementProcessedBy) || 0
      : 0

  const nextProcessed =
    args.processedCount !== undefined && args.processedCount !== null
      ? Math.max(0, Number(args.processedCount) || 0)
      : Math.max(0, (existing?.processedCount ?? 0) + incrementBy)

  const nextCursor =
    args.cursorOffset !== undefined && args.cursorOffset !== null
      ? Math.max(0, Number(args.cursorOffset) || 0)
      : (existing?.cursorOffset ?? 0)

  const nextStatus =
    typeof args.status === 'string' && args.status.trim()
      ? args.status.trim()
      : (existing?.status ?? 'in_progress')

  const nextEntityType =
    typeof args.entityType === 'string' && args.entityType.trim()
      ? args.entityType.trim()
      : (existing?.entityType ?? 'player')

  const nextTotal =
    args.totalCount !== undefined
      ? (args.totalCount === null ? null : Math.max(0, Number(args.totalCount) || 0))
      : (existing?.totalCount ?? null)

  const nextLastEntityId =
    args.lastEntityId !== undefined
      ? (args.lastEntityId ? String(args.lastEntityId).trim() : null)
      : (existing?.lastEntityId ?? null)

  const nextNotes =
    args.notes !== undefined
      ? (args.notes ? String(args.notes) : null)
      : (existing?.notes ?? null)

  const nextMetadata =
    args.metadata && typeof args.metadata === 'object' && !Array.isArray(args.metadata)
      ? { ...(existing?.metadata ?? {}), ...(args.metadata as Record<string, unknown>) }
      : (existing?.metadata ?? {})

  const [saved] = await db
    .insert(aiBatchProgress)
    .values({
      jobKey,
      entityType: nextEntityType,
      status: nextStatus,
      cursorOffset: nextCursor,
      processedCount: nextProcessed,
      totalCount: nextTotal,
      lastEntityId: nextLastEntityId,
      notes: nextNotes,
      metadata: nextMetadata,
      updatedByEmail: actor.email.toLowerCase(),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: aiBatchProgress.jobKey,
      set: {
        entityType: nextEntityType,
        status: nextStatus,
        cursorOffset: nextCursor,
        processedCount: nextProcessed,
        totalCount: nextTotal,
        lastEntityId: nextLastEntityId,
        notes: nextNotes,
        metadata: nextMetadata,
        updatedByEmail: actor.email.toLowerCase(),
        updatedAt: now,
      },
    })
    .returning()

  return { ok: true, job: saved }
}

export async function upsertTournamentStageForAi(
  actor: AdminActor,
  args: Record<string, unknown>
) {
  const tournamentId = await resolveTournamentId({
    tournamentId: args.tournamentId as string | undefined,
    tournamentSlug: args.tournamentSlug as string | undefined,
  })
  if (!tournamentId) {
    throw new Error('Could not resolve tournament. Pass a valid tournamentId UUID or tournamentSlug.')
  }
  const name = typeof args.name === 'string' ? args.name.trim() : ''
  if (!name) {
    throw new Error('Stage name is required.')
  }
  return upsertTournamentStage(actor, {
    id: typeof args.id === 'string' && args.id.trim() ? args.id.trim() : undefined,
    tournamentId,
    name,
    stageType: typeof args.stageType === 'string' ? args.stageType : 'lobby_points',
    sortOrder: args.sortOrder !== undefined ? Number(args.sortOrder) : 0,
    qualifyCount:
      args.qualifyCount !== undefined && args.qualifyCount !== null
        ? Number(args.qualifyCount)
        : null,
    isActive: args.isActive !== undefined ? Boolean(args.isActive) : true,
  })
}

export async function addTournamentTeamsForAi(
  actor: AdminActor,
  args: Record<string, unknown>
) {
  const tournamentId = await resolveTournamentId({
    tournamentId: args.tournamentId as string | undefined,
    tournamentSlug: args.tournamentSlug as string | undefined,
  })
  if (!tournamentId) {
    throw new Error('Could not resolve tournament. Pass a valid tournamentId UUID or tournamentSlug.')
  }

  const orgIdSet = new Set<string>()
  if (Array.isArray(args.orgIds)) {
    for (const id of args.orgIds) {
      if (typeof id === 'string' && UUID_REGEX.test(id.trim())) {
        orgIdSet.add(id.trim())
      }
    }
  }

  const unresolvedOrgNames: string[] = []
  if (Array.isArray(args.orgNames)) {
    for (const rawName of args.orgNames) {
      const name = String(rawName ?? '').trim()
      if (!name) continue
      const resolved = await resolveOrgId({ orgName: name, orgSlug: name })
      if (resolved) orgIdSet.add(resolved)
      else unresolvedOrgNames.push(name)
    }
  }

  let stageId: string | null = null
  if (typeof args.stageId === 'string' && UUID_REGEX.test(args.stageId.trim())) {
    stageId = args.stageId.trim()
  } else if (typeof args.stageName === 'string' && args.stageName.trim() && isDatabaseConfigured()) {
    const db = getDb()
    const [stage] = await db
      .select({ id: tournamentStages.id })
      .from(tournamentStages)
      .where(
        and(
          eq(tournamentStages.tournamentId, tournamentId),
          ciLike(tournamentStages.name, args.stageName.trim())
        )
      )
      .limit(1)
    if (stage) stageId = stage.id
  }

  const teamIdSet = new Set<string>()
  if (typeof args.teamId === 'string' && UUID_REGEX.test(args.teamId.trim())) {
    teamIdSet.add(args.teamId.trim())
  }
  if (Array.isArray(args.teamIds)) {
    for (const id of args.teamIds) {
      if (typeof id === 'string' && UUID_REGEX.test(id.trim())) {
        teamIdSet.add(id.trim())
      }
    }
  }

  const res = await bulkAddTournamentTeams(actor, {
    tournamentId,
    orgIds: Array.from(orgIdSet),
    teamIds: Array.from(teamIdSet),
    seedType: args.seedType === 'invited' ? 'invited' : 'qualified',
    stageId,
  })

  if (unresolvedOrgNames.length > 0 && res && typeof res === 'object') {
    return { ...(res as Record<string, unknown>), unresolvedOrgNames }
  }
  return res
}

export async function recordTransferForAi(
  actor: AdminActor,
  args: Record<string, unknown>
) {
  try {
    const gameId =
      args.gameSlug || args.gameId
        ? await resolveGameId({
            gameId: args.gameId as string | undefined,
            gameSlug: args.gameSlug as string | undefined,
          })
        : null

    const player = await resolvePlayerRecord({
      playerId: args.playerId as string | undefined,
      playerIgn: args.playerIgn as string | undefined,
      gameId,
    })
    if (!player) {
      return {
        ok: false,
        error: 'Could not resolve player. Pass a valid playerId UUID or playerIgn (optionally with gameSlug).',
      }
    }

    const toOrgRaw = typeof args.toOrgName === 'string' ? args.toOrgName.trim() : ''
    let toOrgId: string | null = null
    if (toOrgRaw && !['free agent', 'fa', 'none', 'null'].includes(toOrgRaw.toLowerCase())) {
      toOrgId = await resolveOrgId({ orgName: toOrgRaw, orgSlug: toOrgRaw })
      if (!toOrgId) {
        return { ok: false, error: `Could not resolve destination org "${toOrgRaw}".` }
      }
    }

    const transferType = String(args.transferType ?? 'permanent').toLowerCase()
    const tenureType =
      transferType === 'loan'
        ? 'loan'
        : transferType === 'stand_in'
          ? 'stand_in'
          : transferType === 'trial'
            ? 'trial'
            : 'permanent'
    const moveMode =
      transferType === 'loan'
        ? 'loan_out'
        : transferType === 'return_to_parent'
          ? 'return_to_parent'
          : 'replace'

    const rawCred = String(args.credibility ?? 'official').toLowerCase()
    const credibility =
      rawCred === 'confirmed' || rawCred === 'rumor' ? rawCred : 'official'

    const sourceUrl =
      typeof args.sourceUrl === 'string' && args.sourceUrl.trim()
        ? args.sourceUrl.trim()
        : undefined
    if (credibility !== 'rumor' && !sourceUrl) {
      return {
        ok: false,
        error: 'sourceUrl is required for official or confirmed transfers (or set credibility to "rumor").',
      }
    }

    const fromLabel =
      typeof args.fromOrgName === 'string' && args.fromOrgName.trim()
        ? args.fromOrgName.trim()
        : 'previous team'
    const toLabel = toOrgRaw || 'Free Agent'
    const summary =
      typeof args.summary === 'string' && args.summary.trim().length >= 5
        ? args.summary.trim().slice(0, 300)
        : `${player.ign} moved from ${fromLabel} to ${toLabel}`.slice(0, 300)

    const result = await switchPlayerOrg(actor, {
      playerId: player.id,
      toOrgId,
      role: typeof args.role === 'string' && args.role.trim() ? args.role.trim() : (player.role || 'Player'),
      tenureType,
      moveMode,
      credibility,
      effectiveDate:
        typeof args.announcedAt === 'string' && args.announcedAt.trim()
          ? args.announcedAt.trim()
          : undefined,
      summary,
      sourceUrl,
      postToTransfers: true,
    })

    return result
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to record transfer',
    }
  }
}

// ============================================================================
// 5b. Full-CMS Automation Wrappers (Articles, Matches, Rankings, Streams, Codex, Games, Tiers)
// ============================================================================

async function requireTournamentId(raw: {
  tournamentId?: string
  tournamentSlug?: string
}): Promise<string> {
  const found = await resolveTournamentId(raw)
  if (!found) {
    throw new Error('Could not resolve tournament. Pass a valid tournamentId UUID or tournamentSlug.')
  }
  return found
}

export async function listArticlesForAi(params: {
  status?: string
  category?: string
  gameSlug?: string
  limit?: number
}) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const limit = Math.min(Math.max(1, params.limit ?? 25), 100)
  let gameIdFilter: string | null = null
  if (params.gameSlug) {
    gameIdFilter = await resolveGameId({ gameSlug: params.gameSlug })
  }
  const conds = []
  if (params.status) conds.push(eq(articles.status, params.status))
  if (params.category) conds.push(ciLike(articles.category, params.category))
  if (gameIdFilter) conds.push(eq(articles.gameId, gameIdFilter))
  const rows = await db
    .select({
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      category: articles.category,
      status: articles.status,
      authorName: articles.authorName,
      coverImageUrl: articles.coverImageUrl,
      excerpt: articles.excerpt,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
    })
    .from(articles)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(articles.updatedAt))
    .limit(limit)
  return rows
}

export async function getArticleForAi(idOrSlug: string) {
  if (!isDatabaseConfigured()) return null
  const key = idOrSlug.trim()
  if (!key) return null
  const db = getDb()
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)
  const [row] = await db
    .select()
    .from(articles)
    .where(isUuid ? eq(articles.id, key) : eq(articles.slug, key.toLowerCase()))
    .limit(1)
  return row ?? null
}

export async function upsertArticleForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const id = typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim() : null
  let existing: typeof articles.$inferSelect | null = null
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(articles).where(eq(articles.id, id)).limit(1)
    existing = row ?? null
  } else if (typeof clean.slug === 'string' && clean.slug.trim() && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db
      .select()
      .from(articles)
      .where(eq(articles.slug, clean.slug.trim().toLowerCase()))
      .limit(1)
    existing = row ?? null
  }

  let existingGameSlug: string | null = null
  if (existing?.gameId && isDatabaseConfigured()) {
    const db = getDb()
    const [g] = await db
      .select({ slug: games.slug })
      .from(games)
      .where(eq(games.id, existing.gameId))
      .limit(1)
    existingGameSlug = g?.slug ?? null
  }

  const title = String(clean.title ?? existing?.title ?? '').trim()
  const slug =
    String(clean.slug ?? existing?.slug ?? '').trim() ||
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (!slug || !title) {
    throw new Error('title (and slug) are required to create/update an article.')
  }
  return saveArticleWithRbac(actor, {
    id: existing?.id ?? (id ?? undefined),
    slug,
    title,
    excerpt: clean.excerpt !== undefined ? String(clean.excerpt) : (existing?.excerpt ?? undefined),
    contentMarkdown:
      clean.contentMarkdown !== undefined
        ? String(clean.contentMarkdown)
        : (existing?.contentMarkdown ?? undefined),
    category: String(clean.category ?? existing?.category ?? 'News'),
    gameSlug:
      clean.gameSlug !== undefined
        ? (clean.gameSlug ? String(clean.gameSlug) : null)
        : existingGameSlug,
    coverImageUrl:
      clean.coverImageUrl !== undefined
        ? String(clean.coverImageUrl)
        : (existing?.coverImageUrl ?? undefined),
    authorName:
      clean.authorName !== undefined
        ? String(clean.authorName)
        : (existing?.authorName ?? undefined),
    isEditorsPick:
      clean.isEditorsPick !== undefined
        ? Boolean(clean.isEditorsPick)
        : (existing?.isEditorsPick ?? undefined),
    status: clean.status !== undefined ? String(clean.status) : (existing?.status ?? 'draft'),
  })
}

export async function recordBrMatchForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const tournamentId = await requireTournamentId({
    tournamentId: clean.tournamentId as string | undefined,
    tournamentSlug: clean.tournamentSlug as string | undefined,
  })
  const rawEntries = Array.isArray(clean.entries)
    ? clean.entries
    : Array.isArray(clean.results)
      ? clean.results
      : []
  const rawPlayerStats = Array.isArray(clean.playerStats) ? clean.playerStats : []

  const isUuidVal = (val: unknown): val is string =>
    typeof val === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim())

  const needsTeamLookup =
    rawEntries.some((item) => !isUuidVal((item as Record<string, unknown> | undefined)?.teamId)) ||
    rawPlayerStats.some((item) => {
      const p = item as Record<string, unknown> | undefined
      return p?.teamId !== undefined && p?.teamId !== null && !isUuidVal(p.teamId)
    })
  const needsPlayerLookup = rawPlayerStats.some(
    (item) => !isUuidVal((item as Record<string, unknown> | undefined)?.playerId)
  )

  const db = getDb()
  const [tRow] = await db
    .select({ id: tournaments.id, gameId: tournaments.gameId })
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!tRow) throw new Error('Tournament not found')

  const [gameTeams, allOrgs, gamePlayers] = await Promise.all([
    needsTeamLookup
      ? db
          .select({ id: teams.id, slug: teams.slug, name: teams.name, tag: teams.tag, orgId: teams.orgId })
          .from(teams)
          .where(and(eq(teams.gameId, tRow.gameId), isNull(teams.archivedAt)))
      : Promise.resolve([]),
    needsTeamLookup
      ? db
          .select({ id: orgs.id, slug: orgs.slug, name: orgs.name, shortCode: orgs.shortCode })
          .from(orgs)
          .where(isNull(orgs.archivedAt))
      : Promise.resolve([]),
    needsPlayerLookup
      ? db
          .select({ id: players.id, slug: players.slug, ign: players.ign })
          .from(players)
          .where(and(eq(players.gameId, tRow.gameId), isNull(players.archivedAt)))
      : Promise.resolve([]),
  ])

  const orgById = new Map(allOrgs.map((o) => [o.id, o]))
  const resolveTeamId = (item: Record<string, unknown>): string | null => {
    if (isUuidVal(item.teamId)) return item.teamId.trim()
    const lookup = String(
      item.teamSlug ?? item.teamName ?? item.teamTag ?? item.orgName ?? item.team ?? ''
    )
      .trim()
      .toLowerCase()
    if (!lookup) return null
    const matched =
      gameTeams.find((tm) => tm.slug.toLowerCase() === lookup) ??
      gameTeams.find((tm) => tm.name.toLowerCase() === lookup) ??
      gameTeams.find((tm) => tm.tag.toLowerCase() === lookup) ??
      gameTeams.find((tm) => {
        const o = tm.orgId ? orgById.get(tm.orgId) : undefined
        return (
          o?.name.toLowerCase() === lookup ||
          o?.shortCode.toLowerCase() === lookup ||
          o?.slug.toLowerCase() === lookup
        )
      })
    return matched?.id ?? null
  }

  const normalizedEntries = rawEntries.map((item) => {
    const r = (item ?? {}) as Record<string, unknown>
    const resolvedTeamId = resolveTeamId(r)
    if (!resolvedTeamId) {
      throw new Error(
        `Could not resolve team in match entry (${String(r.teamName ?? r.teamSlug ?? r.teamTag ?? r.teamId ?? 'unknown')}). Pass valid teamId, teamSlug, or teamName.`
      )
    }
    const breakdown =
      r.scoreBreakdown && typeof r.scoreBreakdown === 'object' && !Array.isArray(r.scoreBreakdown)
        ? (r.scoreBreakdown as Record<string, number | string | boolean>)
        : undefined
    const totalOverride =
      typeof r.totalPointsOverride === 'number' && Number.isFinite(r.totalPointsOverride)
        ? Math.round(r.totalPointsOverride)
        : typeof r.totalPoints === 'number' && Number.isFinite(r.totalPoints) && breakdown
          ? Math.round(r.totalPoints)
          : undefined
    return {
      teamId: resolvedTeamId,
      placement: Number(r.placement ?? r.rank ?? 1),
      elims: Number(r.elims ?? r.kills ?? 0),
      bonusPoints: Number(r.bonusPoints ?? 0),
      ...(totalOverride !== undefined ? { totalPointsOverride: totalOverride } : {}),
      ...(breakdown ? { scoreBreakdown: breakdown } : {}),
    }
  })

  const normalizedPlayerStats = rawPlayerStats.map((item) => {
    const p = (item ?? {}) as Record<string, unknown>
    let resolvedPlayerId = isUuidVal(p.playerId) ? p.playerId.trim() : null
    if (!resolvedPlayerId) {
      const pLookup = String(p.playerSlug ?? p.playerIgn ?? p.ign ?? '').trim().toLowerCase()
      if (pLookup) {
        const matched =
          gamePlayers.find((gp) => gp.slug.toLowerCase() === pLookup) ??
          gamePlayers.find((gp) => gp.ign.toLowerCase() === pLookup)
        if (matched) resolvedPlayerId = matched.id
      }
    }
    if (!resolvedPlayerId) {
      throw new Error(
        `Could not resolve player in playerStats (${String(p.playerIgn ?? p.ign ?? p.playerSlug ?? p.playerId ?? 'unknown')}).`
      )
    }
    const resolvedTeamId = resolveTeamId(p)
    return {
      playerId: resolvedPlayerId,
      ...(resolvedTeamId ? { teamId: resolvedTeamId } : {}),
      elims: Number(p.elims ?? p.kills ?? 0),
      assists: Number(p.assists ?? 0),
      damage: Number(p.damage ?? 0),
      isMvp: Boolean(p.isMvp),
    }
  })

  return recordOrUpdateBrMatch(actor, {
    ...clean,
    tournamentId,
    entries: normalizedEntries,
    playerStats: normalizedPlayerStats,
  })
}

export async function recordSeriesMatchForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const tournamentId = await requireTournamentId({
    tournamentId: clean.tournamentId as string | undefined,
    tournamentSlug: clean.tournamentSlug as string | undefined,
  })
  const rawSeries = (clean.seriesDetails ?? {}) as Record<string, unknown>
  const rawMaps = Array.isArray(clean.maps)
    ? clean.maps
    : Array.isArray(rawSeries.maps)
      ? rawSeries.maps
      : []
  const normalizedMaps = rawMaps.map((m) => {
    const row = (m ?? {}) as Record<string, unknown>
    const teamA = Number(row.teamA ?? 0)
    const teamB = Number(row.teamB ?? 0)
    const winner =
      row.winner === 'teamA' || row.winner === 'teamB' || row.winner === 'draw'
        ? row.winner
        : teamA > teamB
          ? 'teamA'
          : teamB > teamA
            ? 'teamB'
            : 'draw'
    const rawDraft =
      row.draft && typeof row.draft === 'object' ? (row.draft as Record<string, unknown>) : null
    const toStrArr = (v: unknown) =>
      Array.isArray(v) ? v.map((x) => String(x ?? '').trim()).filter(Boolean) : undefined
    const draft = rawDraft
      ? {
          ...(toStrArr(rawDraft.teamAPicks) ? { teamAPicks: toStrArr(rawDraft.teamAPicks) } : {}),
          ...(toStrArr(rawDraft.teamABans) ? { teamABans: toStrArr(rawDraft.teamABans) } : {}),
          ...(toStrArr(rawDraft.teamBPicks) ? { teamBPicks: toStrArr(rawDraft.teamBPicks) } : {}),
          ...(toStrArr(rawDraft.teamBBans) ? { teamBBans: toStrArr(rawDraft.teamBBans) } : {}),
        }
      : undefined
    return {
      map: String(row.map ?? ''),
      ...(row.mode ? { mode: String(row.mode) } : {}),
      teamA,
      teamB,
      winner,
      ...(row.duration ? { duration: String(row.duration) } : {}),
      ...(row.mvp ? { mvp: String(row.mvp) } : {}),
      ...(row.teamAStartingSide ? { teamAStartingSide: row.teamAStartingSide } : {}),
      ...(typeof row.teamAHalf1 === 'number' ? { teamAHalf1: row.teamAHalf1 } : {}),
      ...(typeof row.teamAHalf2 === 'number' ? { teamAHalf2: row.teamAHalf2 } : {}),
      ...(typeof row.teamBHalf1 === 'number' ? { teamBHalf1: row.teamBHalf1 } : {}),
      ...(typeof row.teamBHalf2 === 'number' ? { teamBHalf2: row.teamBHalf2 } : {}),
      ...(Array.isArray(row.halfScores) ? { halfScores: row.halfScores } : {}),
      ...(Array.isArray(row.overtimes) ? { overtimes: row.overtimes } : {}),
      ...(row.teamStats && typeof row.teamStats === 'object' ? { teamStats: row.teamStats } : {}),
      ...(Array.isArray(row.rounds) ? { rounds: row.rounds } : {}),
      ...(Array.isArray(row.playerStats) ? { playerStats: row.playerStats } : {}),
      ...(row.statsSourceUrl ? { statsSourceUrl: String(row.statsSourceUrl) } : {}),
      ...(draft && Object.keys(draft).length > 0 ? { draft } : {}),
    }
  })
  const bracketMetadata = normalizeBracketMetadata({
    title: typeof clean.title === 'string' ? clean.title : null,
    stageName: typeof clean.stageName === 'string' ? clean.stageName : null,
    round:
      typeof clean.round === 'string'
        ? clean.round
        : typeof rawSeries.round === 'string'
          ? rawSeries.round
          : null,
    bracketRound:
      typeof clean.bracketRound === 'string'
        ? clean.bracketRound
        : typeof rawSeries.bracketRound === 'string'
          ? rawSeries.bracketRound
          : null,
    bracketSide:
      typeof clean.bracketSide === 'string'
        ? clean.bracketSide
        : typeof rawSeries.bracketSide === 'string'
          ? rawSeries.bracketSide
          : null,
    roundOrder:
      typeof clean.roundOrder === 'number'
        ? clean.roundOrder
        : typeof rawSeries.roundOrder === 'number'
          ? rawSeries.roundOrder
          : null,
    slotOrder:
      typeof clean.slotOrder === 'number'
        ? clean.slotOrder
        : typeof rawSeries.slotOrder === 'number'
          ? rawSeries.slotOrder
          : null,
    matchCode:
      typeof clean.matchCode === 'string'
        ? clean.matchCode
        : typeof rawSeries.matchCode === 'string'
          ? rawSeries.matchCode
          : null,
  })
  const seriesDetails = {
    ...rawSeries,
    ...bracketMetadata,
    ...(clean.format ? { format: String(clean.format) } : {}),
    maps: normalizedMaps,
  }
  const scheduledAt =
    typeof clean.scheduledAt === 'string' && clean.scheduledAt.trim()
      ? clean.scheduledAt.trim()
      : typeof clean.playedAt === 'string' && clean.playedAt.trim()
        ? clean.playedAt.trim()
        : undefined
  const saved = await recordOrUpdateSeriesMatch(actor, {
    ...clean,
    tournamentId,
    seriesDetails,
    ...(scheduledAt ? { scheduledAt } : {}),
  })
  if (clean.autoAdvance && saved?.match?.id && saved.match.status === 'completed') {
    const advancement = await advanceBracketMatch(actor, saved.match.id).catch((err) => ({
      ok: false,
      error: err instanceof Error ? err.message : 'Auto-advance skipped',
    }))
    return { ...saved, advancement }
  }
  return saved
}

export async function recalculateStandingsForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const tournamentId = await requireTournamentId({
    tournamentId: raw.tournamentId as string | undefined,
    tournamentSlug: raw.tournamentSlug as string | undefined,
  })
  return recalculateTournamentStandingsFromMatches(actor, tournamentId)
}

export async function saveOverallStandingsForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const tournamentId = await requireTournamentId({
    tournamentId: clean.tournamentId as string | undefined,
    tournamentSlug: clean.tournamentSlug as string | undefined,
  })
  const rawRows = Array.isArray(clean.rows) ? clean.rows : []
  const db = getDb()
  const [tRow] = await db
    .select({ id: tournaments.id, gameId: tournaments.gameId })
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!tRow) throw new Error('Tournament not found')

  const needsTeamResolution = rawRows.some((item) => {
    const r = (item ?? {}) as Record<string, unknown>
    return !(
      typeof r.teamId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.teamId.trim())
    )
  })

  const [gameTeams, allOrgs] = needsTeamResolution
    ? await Promise.all([
        db
          .select({ id: teams.id, slug: teams.slug, name: teams.name, tag: teams.tag, orgId: teams.orgId })
          .from(teams)
          .where(and(eq(teams.gameId, tRow.gameId), isNull(teams.archivedAt))),
        db
          .select({ id: orgs.id, slug: orgs.slug, name: orgs.name, shortCode: orgs.shortCode })
          .from(orgs)
          .where(isNull(orgs.archivedAt)),
      ])
    : [[], []]

  const orgById = new Map(allOrgs.map((o) => [o.id, o]))

  const normalizedRows = rawRows.map((item) => {
    const r = (item ?? {}) as Record<string, unknown>
    let resolvedTeamId =
      typeof r.teamId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.teamId.trim())
        ? r.teamId.trim()
        : null

    if (!resolvedTeamId) {
      const lookup = String(
        r.teamSlug ?? r.teamName ?? r.teamTag ?? r.orgName ?? r.team ?? ''
      )
        .trim()
        .toLowerCase()
      if (lookup) {
        const matched =
          gameTeams.find((tm) => tm.slug.toLowerCase() === lookup) ??
          gameTeams.find((tm) => tm.name.toLowerCase() === lookup) ??
          gameTeams.find((tm) => tm.tag.toLowerCase() === lookup) ??
          gameTeams.find((tm) => {
            const o = tm.orgId ? orgById.get(tm.orgId) : undefined
            return (
              o?.name.toLowerCase() === lookup ||
              o?.shortCode.toLowerCase() === lookup ||
              o?.slug.toLowerCase() === lookup
            )
          })
        if (matched) resolvedTeamId = matched.id
      }
    }

    if (!resolvedTeamId) {
      throw new Error(
        `Could not resolve team in row (${String(r.teamName ?? r.teamSlug ?? r.teamTag ?? r.teamId ?? 'unknown')}). Pass valid teamId, teamSlug, or teamName.`
      )
    }

    const placementPoints = r.placementPoints ?? r.pp ?? r.placePts
    const elims = r.elims ?? r.fp ?? r.finishPoints ?? r.kills
    const matchesPlayed = r.matchesPlayed ?? r.matches
    const totalPoints = r.totalPoints ?? r.total

    return {
      teamId: resolvedTeamId,
      ...(r.rank !== undefined ? { rank: Number(r.rank) } : {}),
      matchesPlayed: matchesPlayed !== undefined ? Number(matchesPlayed) : 0,
      wwcd: r.wwcd !== undefined ? Number(r.wwcd) : 0,
      elims: elims !== undefined ? Number(elims) : 0,
      placementPoints: placementPoints !== undefined ? Number(placementPoints) : 0,
      bonusPoints: r.bonusPoints !== undefined ? Number(r.bonusPoints) : 0,
      ...(totalPoints !== undefined ? { totalPoints: Number(totalPoints) } : {}),
      ...(r.lastMatchPoints !== undefined
        ? {
            lastMatchPoints:
              r.lastMatchPoints === null ? null : Number(r.lastMatchPoints),
          }
        : {}),
    }
  })

  return saveTournamentOverallStandings(actor, {
    ...clean,
    tournamentId,
    standingsMode: clean.standingsMode ?? 'manual',
    rows: normalizedRows,
  })
}

export async function concludeTournamentForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const tournamentId = await requireTournamentId({
    tournamentId: raw.tournamentId as string | undefined,
    tournamentSlug: raw.tournamentSlug as string | undefined,
  })
  return concludeTournament(actor, { ...stripUndefined(raw), tournamentId })
}

export async function saveRankingSnapshotForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const gameId = await resolveGameId({
    gameId: clean.gameId as string | undefined,
    gameSlug: clean.gameSlug as string | undefined,
  })
  if (!gameId) throw new Error('Could not resolve gameId. Pass a valid gameSlug or gameId.')
  const rawEntries = Array.isArray(clean.entries) ? clean.entries : []
  const db = getDb()
  const resolvedEntries = []
  for (const item of rawEntries) {
    const e = (item ?? {}) as Record<string, unknown>
    let teamId = typeof e.teamId === 'string' && e.teamId.trim() ? e.teamId.trim() : null
    let playerId = typeof e.playerId === 'string' && e.playerId.trim() ? e.playerId.trim() : null
    if (!teamId && typeof e.teamSlug === 'string' && e.teamSlug.trim() && isDatabaseConfigured()) {
      const [t] = await db
        .select({ id: teams.id })
        .from(teams)
        .where(and(eq(teams.gameId, gameId), eq(teams.slug, e.teamSlug.trim())))
        .limit(1)
      teamId = t?.id ?? null
    }
    if (!playerId && typeof e.playerSlug === 'string' && e.playerSlug.trim() && isDatabaseConfigured()) {
      const [p] = await db
        .select({ id: players.id })
        .from(players)
        .where(and(eq(players.gameId, gameId), eq(players.slug, e.playerSlug.trim())))
        .limit(1)
      playerId = p?.id ?? null
    }
    resolvedEntries.push({
      teamId,
      playerId,
      rank: Number(e.rank ?? 1),
      previousRank: e.previousRank !== undefined && e.previousRank !== null ? Number(e.previousRank) : null,
      points: Number(e.points ?? 0),
      eventsCount: Number(e.eventsCount ?? 1),
    })
  }
  return saveRankingSnapshot(actor, {
    ...clean,
    gameId,
    circuitName:
      typeof clean.circuitName === 'string' && clean.circuitName.trim().length >= 2
        ? clean.circuitName.trim()
        : 'ET Power Index',
    snapshotLabel:
      typeof clean.snapshotLabel === 'string' && clean.snapshotLabel.trim().length >= 2
        ? clean.snapshotLabel.trim()
        : new Date().toISOString().slice(0, 10),
    decayPercent: clean.decayPercent !== undefined ? Number(clean.decayPercent) : 75,
    entries: resolvedEntries,
  })
}

export async function upsertLiveStreamForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const id = typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(liveStreams).where(eq(liveStreams.id, id)).limit(1)
    if (row) existing = { ...row }
  }
  const gameId =
    (await resolveGameId({
      gameId: clean.gameId as string | undefined,
      gameSlug: clean.gameSlug as string | undefined,
    })) ?? (typeof existing.gameId === 'string' ? existing.gameId : null)
  return upsertLiveStream(actor, {
    ...existing,
    ...clean,
    channelName: clean.channelName ?? clean.title ?? existing.channelName,
    embedUrl: clean.embedUrl ?? clean.streamUrl ?? existing.embedUrl,
    ...(gameId ? { gameId } : {}),
  })
}

export async function listCodexForAi(raw: {
  gameSlug?: string
  gameId?: string
  categoryId?: string
  categorySlug?: string
  query?: string
  limit?: number
  offset?: number
  includeFull?: boolean
}) {
  if (!isDatabaseConfigured()) {
    return { games: [], categories: [], entries: [], totalEntries: 0 }
  }
  const db = getDb()

  if (!raw.gameSlug && !raw.gameId) {
    const [gRows, catCounts, entryCounts] = await Promise.all([
      db
        .select({
          id: games.id,
          slug: games.slug,
          name: games.name,
          shortName: games.shortName,
        })
        .from(games)
        .orderBy(asc(games.sortOrder), asc(games.name)),
      db
        .select({ gameId: gameCodexCategories.gameId, n: sql<number>`count(*)` })
        .from(gameCodexCategories)
        .groupBy(gameCodexCategories.gameId),
      db
        .select({ gameId: gameCodexEntries.gameId, n: sql<number>`count(*)` })
        .from(gameCodexEntries)
        .where(isNull(gameCodexEntries.archivedAt))
        .groupBy(gameCodexEntries.gameId),
    ])
    const catCountMap = new Map(catCounts.map((r) => [r.gameId, Number(r.n ?? 0)]))
    const entryCountMap = new Map(entryCounts.map((r) => [r.gameId, Number(r.n ?? 0)]))
    return {
      games: gRows.map((g) => ({
        ...g,
        categoryCount: catCountMap.get(g.id) ?? 0,
        entryCount: entryCountMap.get(g.id) ?? 0,
      })),
    }
  }

  const gameId = await resolveGameId({ gameId: raw.gameId, gameSlug: raw.gameSlug })
  if (!gameId) throw new Error('Could not resolve gameSlug/gameId for codex.')

  const includeFull = Boolean(raw.includeFull)
  const limit = Math.min(Math.max(1, Math.floor(Number(raw.limit ?? 60))), 150)
  const offset = Math.max(0, Math.floor(Number(raw.offset ?? 0)))

  const [cats, catEntryCounts] = await Promise.all([
    db
      .select()
      .from(gameCodexCategories)
      .where(eq(gameCodexCategories.gameId, gameId))
      .orderBy(asc(gameCodexCategories.sortOrder), asc(gameCodexCategories.name)),
    db
      .select({ categoryId: gameCodexEntries.categoryId, n: sql<number>`count(*)` })
      .from(gameCodexEntries)
      .where(and(eq(gameCodexEntries.gameId, gameId), isNull(gameCodexEntries.archivedAt)))
      .groupBy(gameCodexEntries.categoryId),
  ])
  const countByCat = new Map(catEntryCounts.map((r) => [r.categoryId, Number(r.n ?? 0)]))

  let resolvedCatId = raw.categoryId?.trim() || undefined
  if (!resolvedCatId && raw.categorySlug?.trim()) {
    const cleanCatSlug = raw.categorySlug.trim().toLowerCase()
    const matchedCat = cats.find(
      (c) => c.slug.toLowerCase() === cleanCatSlug || c.name.toLowerCase() === cleanCatSlug
    )
    resolvedCatId = matchedCat?.id
  }

  const conds = [eq(gameCodexEntries.gameId, gameId), isNull(gameCodexEntries.archivedAt)]
  if (resolvedCatId) conds.push(eq(gameCodexEntries.categoryId, resolvedCatId))
  const cleanQ = raw.query?.trim()
  if (cleanQ) {
    const pattern = `%${cleanQ}%`
    conds.push(
      or(
        ciLike(gameCodexEntries.name, pattern),
        ciLike(gameCodexEntries.slug, pattern),
        ciLike(gameCodexEntries.subCategory, pattern)
      )!
    )
  }
  const whereExpr = and(...conds)

  const [{ n: totalRaw }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(gameCodexEntries)
    .where(whereExpr)
  const totalEntries = Number(totalRaw ?? 0)

  const entries = includeFull
    ? await db
        .select()
        .from(gameCodexEntries)
        .where(whereExpr)
        .orderBy(asc(gameCodexEntries.sortOrder), asc(gameCodexEntries.name))
        .limit(limit)
        .offset(offset)
    : await db
        .select({
          id: gameCodexEntries.id,
          categoryId: gameCodexEntries.categoryId,
          slug: gameCodexEntries.slug,
          name: gameCodexEntries.name,
          subCategory: gameCodexEntries.subCategory,
          rarityOrTier: gameCodexEntries.rarityOrTier,
          patchVersion: gameCodexEntries.patchVersion,
          summary: gameCodexEntries.summary,
          imageUrl: gameCodexEntries.imageUrl,
        })
        .from(gameCodexEntries)
        .where(whereExpr)
        .orderBy(asc(gameCodexEntries.sortOrder), asc(gameCodexEntries.name))
        .limit(limit)
        .offset(offset)

  return {
    gameId,
    categories: cats.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      singularName: c.singularName,
      subCategories: c.subCategories,
      entryCount: countByCat.get(c.id) ?? 0,
      ...(includeFull
        ? {
            description: c.description,
            attributeSchema: c.attributeSchema,
            variantColumns: c.variantColumns,
          }
        : {}),
    })),
    entries,
    totalEntries,
    offset,
    limit,
    hasMore: offset + entries.length < totalEntries,
    compactMode: !includeFull,
  }
}

export async function getCodexEntryForAi(raw: {
  id?: string
  slug?: string
  gameSlug?: string
  gameId?: string
}) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  if (raw.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw.id)) {
    const [row] = await db
      .select()
      .from(gameCodexEntries)
      .where(and(eq(gameCodexEntries.id, raw.id), isNull(gameCodexEntries.archivedAt)))
      .limit(1)
    return row ?? null
  }
  const cleanSlug = raw.slug?.trim().toLowerCase()
  if (!cleanSlug) {
    throw new Error('Provide id or slug (with optional gameSlug) for get_codex_entry.')
  }
  const gameId =
    raw.gameId || raw.gameSlug
      ? await resolveGameId({ gameId: raw.gameId, gameSlug: raw.gameSlug })
      : null
  const [row] = await db
    .select()
    .from(gameCodexEntries)
    .where(
      and(
        eq(gameCodexEntries.slug, cleanSlug),
        ...(gameId ? [eq(gameCodexEntries.gameId, gameId)] : []),
        isNull(gameCodexEntries.archivedAt)
      )
    )
    .limit(1)
  return row ?? null
}

export async function upsertCodexCategoryForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const id = typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db
      .select()
      .from(gameCodexCategories)
      .where(eq(gameCodexCategories.id, id))
      .limit(1)
    if (row) existing = { ...row }
  }
  const gameId =
    (await resolveGameId({
      gameId: clean.gameId as string | undefined,
      gameSlug: clean.gameSlug as string | undefined,
    })) ?? (typeof existing.gameId === 'string' ? existing.gameId : null)
  if (!gameId) throw new Error('Could not resolve gameId for codex category.')
  return upsertCodexCategory(actor, { ...existing, ...clean, gameId })
}

export async function upsertCodexEntryForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const id = typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db
      .select()
      .from(gameCodexEntries)
      .where(eq(gameCodexEntries.id, id))
      .limit(1)
    if (row) existing = { ...row }
  }
  const gameId =
    (await resolveGameId({
      gameId: clean.gameId as string | undefined,
      gameSlug: clean.gameSlug as string | undefined,
    })) ?? (typeof existing.gameId === 'string' ? existing.gameId : null)
  if (!gameId) throw new Error('Could not resolve gameId for codex entry.')
  return upsertCodexEntry(actor, { ...existing, ...clean, gameId })
}

export async function upsertGameForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const id = typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db.select().from(games).where(eq(games.id, id)).limit(1)
    if (row) existing = { ...row }
  }
  return upsertGame(actor, { ...existing, ...clean })
}

export async function upsertTierForAi(actor: AdminActor, raw: Record<string, unknown>) {
  const clean = stripUndefined(raw)
  const id = typeof clean.id === 'string' && clean.id.trim() ? clean.id.trim() : null
  let existing: Record<string, unknown> = {}
  if (id && isDatabaseConfigured()) {
    const db = getDb()
    const [row] = await db
      .select()
      .from(tournamentTiers)
      .where(eq(tournamentTiers.id, id))
      .limit(1)
    if (row) existing = { ...row }
  }
  return upsertTournamentTier(actor, { ...existing, ...clean })
}

// ============================================================================
// 6. MCP Tool Definitions + Dispatcher + OpenAPI 3.1 Spec
// ============================================================================

const RAW_AI_MCP_TOOLS = [
  {
    name: 'whoami',
    description:
      'Return the authenticated CMS user profile, role, assigned games, publishing mode (direct vs review queue), and exact effective permissions. Call this first when verifying permissions instead of probing admin tools.',
    inputSchema: { type: 'object', properties: {} },
  },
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
        shortCode: {
          type: 'string',
          description: 'Required when creating an organization; retained automatically on updates.',
        },
        slug: { type: 'string' },
        region: { type: 'string', description: 'e.g. IN, SEA, EU, NA, GLOBAL' },
        country: { type: 'string', description: 'Organization country; defaults to India when omitted.' },
        status: { type: 'string', enum: ['active', 'inactive', 'disbanded'] },
        headquarters: { type: 'string' },
        foundedYear: { type: 'number' },
        disbandedYear: { type: 'number' },
        ceo: { type: 'string' },
        founders: { type: 'array', items: { type: 'string' } },
        sponsors: { type: 'array', items: { type: 'string' } },
        bio: { type: 'string' },
        description: { type: 'string', description: 'Legacy alias for bio.' },
        logoUrl: { type: 'string' },
        bannerUrl: { type: 'string' },
        galleryUrls: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url'],
            properties: { url: { type: 'string' }, caption: { type: 'string' } },
          },
        },
        websiteUrl: { type: 'string' },
        socials: { type: 'object', description: 'e.g. { instagram, youtube, x, website, discord }' },
        aliases: { type: 'array', items: { type: 'string' } },
        gameIds: { type: 'array', items: { type: 'string' } },
        sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'Multiple concurrent verification sources (e.g. HLTV + Liquipedia + Official + Esports Charts): [{ label, url, kind?: official|liquipedia|hltv|vlr|escharts|other }].',
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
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
        dateOfBirth: { type: 'string', description: 'YYYY-MM-DD' },
        birthDate: { type: 'string', description: 'Legacy alias for dateOfBirth (YYYY-MM-DD).' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        orgName: { type: 'string' },
        orgSlug: { type: 'string' },
        currentTeamId: { type: 'string', description: 'Specific team/division UUID' },
        nationality: { type: 'string' },
        role: { type: 'string' },
        status: { type: 'string', enum: ['active', 'benched', 'loaned', 'free_agent', 'retired'] },
        photoUrl: { type: 'string' },
        galleryUrls: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url'],
            properties: { url: { type: 'string' }, caption: { type: 'string' } },
          },
        },
        videoUrls: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url'],
            properties: {
              url: { type: 'string' },
              title: { type: 'string' },
              caption: { type: 'string' },
            },
          },
        },
        socials: { type: 'object', description: 'e.g. { instagram, youtube, x, twitch, kick, liquipedia }' },
        bio: { type: 'string' },
        statsMode: { type: 'string', enum: ['hybrid', 'tracked_only', 'manual_override'] },
        baselineElims: { type: 'number' },
        baselineMatches: { type: 'number' },
        baselineCutoffDate: { type: 'string' },
        statsSourceNote: { type: 'string' },
        statsSourceUrls: { type: 'array', items: { type: 'string' } },
        sourceUrl: { type: 'string', description: 'Appended to statsSourceUrls without wiping existing links' },
        gearConfig: {
          type: 'object',
          properties: {
            device: { type: 'string' },
            mouse: { type: 'string' },
            dpi: { type: 'string' },
            sensitivityCode: { type: 'string' },
            gyroSensitivity: { type: 'string' },
            crosshairCode: { type: 'string' },
            controlLayout: { type: 'string' },
            resolution: { type: 'string' },
          },
        },
      },
    },
  },
  {
    name: 'upsert_creator',
    description:
      'Create or update a content creator or streamer, optionally linked to an org, game, or pro player profile. On updates (when id is provided), omitted fields are preserved automatically.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Existing creator UUID when updating' },
        name: { type: 'string' },
        slug: { type: 'string', description: 'Preserved automatically on update if omitted' },
        realName: { type: 'string' },
        nationality: { type: 'string', description: 'e.g. India, Poland, USA' },
        orgName: { type: 'string' },
        orgSlug: { type: 'string' },
        primaryGameSlug: { type: 'string' },
        linkedPlayerId: { type: 'string', description: 'UUID of linked pro-player record if creator is also a player/founder' },
        category: {
          type: 'string',
          enum: ['Content Creator', 'Streamer', 'YouTuber', 'Coach / Analyst', 'Caster'],
        },
        status: { type: 'string', enum: ['active', 'former', 'hiatus'] },
        photoUrl: { type: 'string' },
        galleryUrls: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url'],
            properties: { url: { type: 'string' }, caption: { type: 'string' } },
          },
        },
        socials: { type: 'object', description: 'e.g. { instagram, youtube, x, twitch, kick, discord }' },
        primaryPlatform: { type: 'string', enum: ['youtube', 'twitch', 'kick'], description: 'Primary streaming platform shown in Trending Across Platforms.' },
        peakViewersWeek: { type: 'number', description: 'Weekly peak concurrent viewers.' },
        peakViewersMonth: { type: 'number', description: 'Monthly peak concurrent viewers.' },
        avgViewersWeek: { type: 'number', description: 'Weekly average viewers.' },
        avgViewersMonth: { type: 'number', description: 'Monthly average viewers.' },
        hoursWatchedWeek: { type: 'number' },
        hoursWatchedMonth: { type: 'number' },
        isFeaturedTrending: { type: 'boolean', description: 'Highlight creator in homepage trending cards.' },
        bio: { type: 'string' },
        sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'At most one source is stored for creators; use sourceUrl or a one-item array here.',
          maxItems: 1,
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
      },
    },
  },
  {
    name: 'bulk_upsert_creators',
    description:
      'Batch create or update up to 25 content creators in one call. Each row merges safely with its existing DB record when id is passed.',
    inputSchema: {
      type: 'object',
      required: ['creators'],
      properties: {
        dryRun: { type: 'boolean', description: 'Preview validation results without writing to DB.' },
        creators: {
          type: 'array',
          description: 'Array of creator objects (max 25). Supports id, name, realName, orgName, photoUrl, socials, primaryPlatform ("youtube"|"twitch"|"kick"), isFeaturedTrending, peakViewersWeek, peakViewersMonth, avgViewersWeek, avgViewersMonth, hoursWatchedWeek, hoursWatchedMonth, linkedPlayerId, bio, etc.',
          items: { type: 'object' },
        },
      },
    },
  },
  {
    name: 'list_media_assets',
    description:
      'Search images already uploaded to the EsportsTalks Cloudflare R2 Media Library so you can attach existing CDN URLs to creators, players, orgs, or articles.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Filename substring (e.g. "mortal", "dynamo", "godl")' },
        folder: { type: 'string', description: 'Optional folder filter (e.g. creators, players, orgs)' },
        limit: { type: 'number', description: 'Max assets to return (1-60)' },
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
        galleryUrls: {
          type: 'array',
          items: {
            type: 'object',
            required: ['url'],
            properties: { url: { type: 'string' }, caption: { type: 'string' } },
          },
        },
        powerRating: { type: 'number' },
        totalEarningsInr: { type: 'number' },
        bio: { type: 'string' },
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
        peakViewers: { type: 'number', description: 'Peak concurrent viewers for broadcast telemetry.' },
        avgViewers: { type: 'number', description: 'Average viewers across broadcast.' },
        hoursWatched: { type: 'number', description: 'Total hours watched.' },
        airtimeMinutes: { type: 'number', description: 'Total airtime in minutes.' },
        viewershipSource: { type: 'string', description: 'Source e.g. escharts, manual, live_stream.' },
        startsAt: { type: 'string', description: 'ISO date string' },
        endsAt: { type: 'string', description: 'ISO date string' },
        logoUrl: { type: 'string' },
        bannerUrl: { type: 'string' },
        formatSummary: { type: 'string' },
        sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'Multiple concurrent verification sources (e.g. HLTV + Liquipedia + Official + Esports Charts): [{ label, url, kind?: official|liquipedia|hltv|vlr|escharts|other }].',
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
        liveStreamUrl: { type: 'string', description: 'Optional YouTube/Twitch/Kick live stream URL surfaced automatically on /live when tournament status is live.' },
      },
    },
  },
  {
    name: 'record_creator_viewership',
    description:
      'Log a creator viewership snapshot (weekly/monthly/daily) for YouTube, Twitch, or Kick and automatically update cached trending metrics on org_creators.',
    inputSchema: {
      type: 'object',
      required: ['creatorId', 'platform', 'periodStart'],
      properties: {
        creatorId: { type: 'string' },
        platform: { type: 'string', enum: ['youtube', 'twitch', 'kick'] },
        periodType: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
        periodStart: { type: 'string', description: 'ISO date e.g. 2026-12-28' },
        peakViewers: { type: 'number' },
        avgViewers: { type: 'number' },
        hoursWatched: { type: 'number' },
        followersCount: { type: 'number' },
        source: { type: 'string' },
      },
    },
  },
  {
    name: 'record_tournament_earnings',
    description:
      'Record a tournament prize payout entry in earnings_ledger (linked to org, team, or player) so it flows into the homepage Top Organizations by Earnings chart.',
    inputSchema: {
      type: 'object',
      required: ['tournamentId'],
      properties: {
        tournamentId: { type: 'string' },
        orgId: { type: 'string' },
        teamId: { type: 'string' },
        playerId: { type: 'string' },
        placementLabel: { type: 'string', description: 'e.g. 1st, 2nd, Top 4' },
        amountUsd: { type: 'number' },
        amountInr: { type: 'number' },
        note: { type: 'string' },
        sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'Multiple concurrent verification sources (e.g. HLTV + Liquipedia + Official + Esports Charts): [{ label, url, kind?: official|liquipedia|hltv|vlr|escharts|other }].',
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
      },
    },
  },
  {
    name: 'get_homepage_telemetry',
    description:
      'Audit live data powering the EsportsTalks homepage: top orgs by estimated earnings, global live matches across all games, and tournaments with viewership metrics.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max rows per section (default 6)' },
      },
    },
  },
  {
    name: 'sync_creator_stream_telemetry',
    description:
      'Poll official YouTube Data API v3, Twitch Helix API, and Kick Public API (whichever keys are configured) to refresh weekly & monthly peak viewers for live creators.',
    inputSchema: {
      type: 'object',
      properties: {},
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
  {
    name: 'bulk_upsert_players',
    description:
      'Batch create or update up to 25 players in one call. Each row merges safely into the existing player when id is provided.',
    inputSchema: {
      type: 'object',
      required: ['players'],
      properties: {
        dryRun: { type: 'boolean', description: 'Preview validation results without writing to DB.' },
        players: {
          type: 'array',
          description: 'Array of player objects (max 25). Same fields as upsert_player.',
          items: { type: 'object' },
        },
      },
    },
  },
  {
    name: 'list_missing_data',
    description:
      'Find players, orgs, creators, or tournaments that are missing key fields (realName, bio, photoUrl, logoUrl, bannerUrl, statsSourceUrls, prizePool, viewership, primaryPlatform, peakViewersWeek) so you can batch-fill real data fast.',
    inputSchema: {
      type: 'object',
      required: ['entityType'],
      properties: {
        entityType: {
          type: 'string',
          enum: ['player', 'org', 'creator', 'tournament'],
        },
        gameSlug: { type: 'string', description: 'Optional filter for player/tournament (e.g. "bgmi", "valorant")' },
        missingField: {
          type: 'string',
          enum: ['realName', 'bio', 'photoUrl', 'logoUrl', 'bannerUrl', 'statsSourceUrls', 'prizePool', 'viewership', 'primaryPlatform', 'peakViewersWeek', 'any'],
        },
        limit: { type: 'number', description: 'Max rows to return (1-100, default 30)' },
        offset: { type: 'number', description: 'Number of matching rows to skip for pagination (default 0). Use nextOffset from the previous response to exhaustively scan all records.' },
      },
    },
  },
  {
    name: 'inspect_table_schema',
    description:
      'Inspect the live SQLite/D1 database schema (columns, types, nullability, defaults, primary keys, foreign keys, indexes, and optional row counts) for a specific table or all tables.',
    inputSchema: {
      type: 'object',
      properties: {
        tableName: {
          type: 'string',
          description: 'Optional table name (e.g. "players", "tournaments"). Omit or pass "all" to inspect every table.',
        },
        includeCounts: {
          type: 'boolean',
          description: 'Include row count for every table when listing all tables (default false; always included for a single table).',
        },
      },
    },
  },
  {
    name: 'list_batch_progress',
    description:
      'List persistent AI batch-progress tracker jobs stored in D1 so multi-turn backfills can resume cleanly.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['in_progress', 'completed', 'paused', 'failed'] },
        entityType: { type: 'string', description: 'Optional entity filter (e.g. "player", "org", "creator")' },
        limit: { type: 'number', description: 'Max jobs to return (1-100, default 30)' },
      },
    },
  },
  {
    name: 'get_batch_progress',
    description: 'Fetch a single persistent batch-progress tracker record by jobKey.',
    inputSchema: {
      type: 'object',
      required: ['jobKey'],
      properties: {
        jobKey: { type: 'string', description: 'Unique job identifier (e.g. "bgmi-players-bio-fill").' },
      },
    },
  },
  {
    name: 'upsert_batch_progress',
    description:
      'Create or update a persistent batch-progress tracker record in D1 (cursorOffset, processedCount, totalCount, status, lastEntityId, notes, metadata).',
    inputSchema: {
      type: 'object',
      required: ['jobKey'],
      properties: {
        jobKey: { type: 'string', description: 'Unique job identifier.' },
        entityType: { type: 'string', description: 'Entity type being processed (default "player").' },
        status: { type: 'string', enum: ['in_progress', 'completed', 'paused', 'failed'] },
        cursorOffset: { type: 'number', description: 'Next pagination offset to resume from.' },
        processedCount: { type: 'number', description: 'Absolute count of processed items.' },
        incrementProcessedBy: { type: 'number', description: 'Add this delta to existing processedCount when processedCount is omitted.' },
        totalCount: { type: 'number', description: 'Optional total target count.' },
        lastEntityId: { type: 'string', description: 'Last processed entity ID or slug.' },
        notes: { type: 'string', description: 'Optional progress summary or error notes.' },
        metadata: { type: 'object', description: 'Arbitrary JSON metadata merged into existing job metadata.' },
      },
    },
  },
  {
    name: 'upsert_tournament_stage',
    description:
      'Create or update a stage inside a tournament (e.g. League Stage, Grand Finals). Pass tournamentId or tournamentSlug.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        id: { type: 'string', description: 'Existing stage UUID when updating' },
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        name: { type: 'string' },
        stageType: { type: 'string', enum: ['lobby_points', 'bracket', 'swiss', 'group_stage'] },
        sortOrder: { type: 'number' },
        qualifyCount: { type: 'number' },
        isActive: { type: 'boolean' },
      },
    },
  },
  {
    name: 'get_h2h_standings',
    description:
      'Compute Head-to-Head / series standings (played, wins, losses, draws, mapsWon, mapsLost, mapDiff, points, winRate) for a tournament or stage/group.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        stageId: { type: 'string' },
        groupName: { type: 'string' },
      },
    },
  },
  {
    name: 'advance_bracket_match',
    description:
      'Automatically advance the winner (nextMatchLabel) and loser (loserNextLabel) of a completed series match into downstream bracket slots.',
    inputSchema: {
      type: 'object',
      required: ['matchId'],
      properties: {
        matchId: { type: 'string', description: 'Completed match UUID.' },
      },
    },
  },
  {
    name: 'bulk_upsert_orgs',
    description: 'Create or update up to 25 organizations in one call (supports dryRun preview).',
    inputSchema: {
      type: 'object',
      required: ['orgs'],
      properties: {
        dryRun: { type: 'boolean', description: 'Preview validation without writing to DB.' },
        orgs: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'bulk_upsert_teams',
    description: 'Create or update up to 25 teams in one call (supports dryRun preview).',
    inputSchema: {
      type: 'object',
      required: ['teams'],
      properties: {
        dryRun: { type: 'boolean', description: 'Preview validation without writing to DB.' },
        teams: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'bulk_record_series_matches',
    description: 'Record or update up to 25 series/bracket matches in one call (supports dryRun and autoAdvance).',
    inputSchema: {
      type: 'object',
      required: ['matches'],
      properties: {
        dryRun: { type: 'boolean', description: 'Preview validation without writing to DB.' },
        autoAdvance: { type: 'boolean', description: 'Automatically advance completed winners/losers.' },
        matches: {
          type: 'array',
          description: 'Each match accepts the same bracket metadata as record_series_match.',
          items: {
            type: 'object',
            properties: {
              tournamentId: { type: 'string' },
              tournamentSlug: { type: 'string' },
              matchId: { type: 'string' },
              stageId: {
                type: 'string',
                description: 'Stage ID from this tournament. Group-stage and Swiss stage types determine bracket classification.',
              },
              groupName: { type: 'string' },
              title: { type: 'string' },
              bracketSide: {
                type: 'string',
                enum: ['upper', 'lower', 'grand_final', 'group', 'swiss', 'play_in', 'single_elim', 'third_place'],
              },
              bracketRound: { type: 'string' },
              round: { type: 'string' },
              roundOrder: { type: 'number' },
              slotOrder: { type: 'number' },
              matchCode: { type: 'string' },
              teamAId: { type: 'string' },
              teamBId: { type: 'string' },
              teamAScore: { type: 'number' },
              teamBScore: { type: 'number' },
              status: { type: 'string', enum: ['scheduled', 'live', 'completed'] },
              format: { type: 'string' },
              maps: { type: 'array', items: { type: 'object' } },
              seriesDetails: { type: 'object' },
            },
          },
        },
      },
    },
  },
  {
    name: 'delete_player_tenure',
    description:
      'Delete an erroneous roster tenure / career history entry for a player (e.g. player never played for that org). Use get_player_history first to get the exact tenureId.',
    inputSchema: {
      type: 'object',
      required: ['tenureId'],
      properties: {
        tenureId: { type: 'string', description: 'Exact ID of the roster_tenures row from get_player_history.' },
        playerId: { type: 'string', description: 'Optional player UUID for extra safety verification.' },
      },
    },
  },
  {
    name: 'get_player_history',
    description: 'Read a player roster tenure history, transfers, tournament stats count, and achievements.',
    inputSchema: {
      type: 'object',
      properties: {
        playerId: { type: 'string' },
        playerSlug: { type: 'string' },
      },
    },
  },
  {
    name: 'merge_duplicate_players',
    description: 'Merge a duplicate player into a primary player (Super Admin only). Reassigns all history/stats/rankings and archives the duplicate.',
    inputSchema: {
      type: 'object',
      required: ['primaryPlayerId', 'duplicatePlayerId'],
      properties: {
        primaryPlayerId: { type: 'string', description: 'UUID of the player to keep.' },
        duplicatePlayerId: { type: 'string', description: 'UUID of the duplicate player to merge and archive.' },
      },
    },
  },
  {
    name: 'find_orphan_media',
    description: 'Find media_assets rows whose URLs are not referenced by any org, team, player, creator, tournament, article, codex entry, game, or contributor.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max orphans to return (default 100, max 250).' },
      },
    },
  },
  {
    name: 'get_ewc_hub',
    description: 'Read Esports World Cup (EWC) hub data: season years, Club Championship leaderboard, game cards, India org spotlight, and live/upcoming matches.',
    inputSchema: {
      type: 'object',
      properties: {
        seasonYear: { type: 'number', description: 'Optional season year, e.g. 2026.' },
      },
    },
  },
  {
    name: 'tag_ewc_tournament',
    description: 'Tag any existing tournament as an Esports World Cup (EWC) event (sets seriesSlug="ewc" and seasonYear) without touching any other fields.',
    inputSchema: {
      type: 'object',
      required: ['tournamentId', 'seasonYear'],
      properties: {
        tournamentId: { type: 'string', description: 'Tournament UUID or slug.' },
        seriesSlug: { type: 'string', description: 'Default: "ewc".' },
        seasonYear: { type: 'number', description: 'e.g. 2025 or 2026.' },
      },
    },
  },
  {
    name: 'untag_ewc_tournament',
    description: 'Remove the Esports World Cup (EWC) tag from a tournament (clears seriesSlug and seasonYear).',
    inputSchema: {
      type: 'object',
      required: ['tournamentId'],
      properties: {
        tournamentId: { type: 'string', description: 'Tournament UUID or slug.' },
      },
    },
  },
  {
    name: 'list_ewc_candidates',
    description: 'List tournaments matching "EWC" or "Esports World Cup" (plus optional search query) so you can see which events are already tagged vs missing seriesSlug="ewc" or seasonYear.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Optional name/slug search filter.' },
        onlyUntagged: { type: 'boolean', description: 'If true, only return tournaments not yet tagged seriesSlug="ewc".' },
        limit: { type: 'number', description: 'Max rows (default 50, max 100).' },
      },
    },
  },
  {
    name: 'set_ewc_club_points',
    description: 'Set or clear EWC Club Championship points override, final placement, and prize payout on a tournament participant (resolves tournament/org/team by UUID, slug, or name).',
    inputSchema: {
      type: 'object',
      required: ['tournamentId'],
      properties: {
        tournamentId: { type: 'string', description: 'Tournament UUID or slug.' },
        orgId: { type: 'string', description: 'Org UUID, slug, or name (recommended).' },
        teamId: { type: 'string', description: 'Optional team UUID if updating a specific roster.' },
        clubPointsOverride: { type: ['number', 'null'], description: 'Manual EWC Club Championship points override, or null to revert to auto placement formula.' },
        finalPlacement: { type: 'number', description: 'Optional final placement rank (e.g. 1, 2, 3).' },
        qualificationPath: { type: 'string', description: 'Optional qualification path label (e.g. Partner Invite, Regional Qualifier, LCQ).' },
        prizeWonUsd: { type: 'number', description: 'Optional prize won in USD.' },
        prizeWonInr: { type: 'number', description: 'Optional prize won in INR.' },
      },
    },
  },
  {
    name: 'bulk_tag_ewc_tournaments',
    description: 'Tag up to 30 tournaments into an Esports World Cup (EWC) season in a single call.',
    inputSchema: {
      type: 'object',
      required: ['tournamentIds', 'seasonYear'],
      properties: {
        tournamentIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of tournament UUIDs or slugs (max 30).',
        },
        seriesSlug: { type: 'string', description: 'Default: "ewc".' },
        seasonYear: { type: 'number', description: 'e.g. 2025 or 2026.' },
      },
    },
  },
  {
    name: 'list_ewc_participants',
    description: 'List every participant/org inside an EWC tournament with finalPlacement, clubPointsOverride, auto-computed clubPoints, prizeWonUsd, and prizeWonInr, plus the official EWC points formula.',
    inputSchema: {
      type: 'object',
      required: ['tournamentId'],
      properties: {
        tournamentId: { type: 'string', description: 'Tournament UUID or slug.' },
      },
    },
  },
  {
    name: 'set_ewc_partner_club',
    description: 'Flag or unflag an existing organization as an official Esports World Cup (EWC) Partner Club (zero duplicates created).',
    inputSchema: {
      type: 'object',
      required: ['orgId', 'isPartner'],
      properties: {
        orgId: { type: 'string', description: 'Existing org UUID, slug, or name.' },
        isPartner: { type: 'boolean', description: 'true to mark as EWC Partner Club, false to remove.' },
        partnerYear: { type: 'number', description: 'Optional season year, e.g. 2026.' },
      },
    },
  },
  {
    name: 'bulk_set_ewc_partner_clubs',
    description: 'Flag up to 40 existing organizations as official Esports World Cup (EWC) Partner Clubs in a single call.',
    inputSchema: {
      type: 'object',
      required: ['orgs'],
      properties: {
        orgs: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of existing org UUIDs, slugs, or names (max 40).',
        },
        isPartner: { type: 'boolean', description: 'Default: true.' },
        partnerYear: { type: 'number', description: 'e.g. 2026.' },
      },
    },
  },
  {
    name: 'set_ewc_season_settings',
    description:
      'Set the Esports World Cup (EWC) Club Championship prize pool (separate from individual games prize pools) and optional note for a season year. Combined Total = Games Prize Pool + Club Championship Prize Pool.',
    inputSchema: {
      type: 'object',
      required: ['seasonYear'],
      properties: {
        seasonYear: { type: 'number', description: 'EWC season year, e.g. 2025 or 2026.' },
        clubChampionshipPrizeUsd: { type: 'number', description: 'Club Championship prize pool in USD (e.g. 27000000 for $27M).' },
        clubChampionshipPrizeInr: { type: 'number', description: 'Optional Club Championship prize pool in INR.' },
        note: { type: ['string', 'null'], description: 'Optional note describing the prize pool breakdown.' },
      },
    },
  },
  {
    name: 'validate_tournament',
    description:
      'Run a full data integrity audit on a tournament (dates, stages, duplicate participants, orphan matches, missing scores/maps) and return a 0-100 health score.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
      },
    },
  },
  {
    name: 'get_tournament_full',
    description:
      'Read complete tournament data in one call: tournament metadata, stages, participants, matches (BR & series/bracket), and standings.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string', description: 'Tournament UUID.' },
        tournamentSlug: { type: 'string', description: 'Tournament slug.' },
        gameSlug: { type: 'string', description: 'Optional game slug (auto-resolved if omitted).' },
      },
    },
  },
  {
    name: 'add_tournament_teams',
    description:
      'Add participating orgs or direct team UUIDs to a tournament (and optionally to a specific stage). Resolves orgNames and tournamentSlug automatically.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        orgNames: { type: 'array', items: { type: 'string' } },
        orgIds: { type: 'array', items: { type: 'string' } },
        teamId: { type: 'string', description: 'Single team UUID to add directly.' },
        teamIds: { type: 'array', items: { type: 'string' }, description: 'Direct team UUIDs to add.' },
        stageId: { type: 'string' },
        stageName: { type: 'string' },
        seedType: { type: 'string', enum: ['invited', 'qualified'] },
      },
    },
  },
  {
    name: 'record_transfer',
    description:
      'Record a player roster transfer/move between orgs (or to Free Agent). Official/confirmed moves require sourceUrl.',
    inputSchema: {
      type: 'object',
      properties: {
        playerId: { type: 'string' },
        playerIgn: { type: 'string' },
        gameSlug: { type: 'string' },
        fromOrgName: { type: 'string' },
        toOrgName: { type: 'string' },
        transferType: { type: 'string', enum: ['permanent', 'loan', 'stand_in', 'trial', 'return_to_parent'] },
        credibility: { type: 'string', enum: ['official', 'confirmed', 'rumor'] },
        sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'Multiple concurrent verification sources (e.g. HLTV + Liquipedia + Official + Esports Charts): [{ label, url, kind?: official|liquipedia|hltv|vlr|escharts|other }].',
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
        announcedAt: { type: 'string', description: 'ISO date string' },
      },
    },
  },
  {
    name: 'list_articles',
    description: 'List or filter newsroom articles (id, slug, title, category, status, authorName).',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['draft', 'in_review', 'published'] },
        category: { type: 'string' },
        gameSlug: { type: 'string' },
        limit: { type: 'number' },
      },
    },
  },
  {
    name: 'get_article',
    description: 'Fetch a full article (including contentMarkdown) by UUID or slug before editing.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Article UUID or slug' },
      },
    },
  },
  {
    name: 'upsert_article',
    description:
      'Create, edit, or publish a newsroom article (Markdown supported). Contributors are automatically saved as status "in_review".',
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        title: { type: 'string' },
        excerpt: { type: 'string' },
        contentMarkdown: { type: 'string' },
        category: { type: 'string' },
        gameSlug: { type: 'string' },
        coverImageUrl: { type: 'string' },
        authorName: { type: 'string' },
        isEditorsPick: { type: 'boolean' },
        status: { type: 'string', enum: ['draft', 'in_review', 'published'] },
      },
    },
  },
  {
    name: 'record_br_match',
    description:
      'Record or update a Battle Royale / lobby match scorecard with team placements, elims (or kills), and optional player stats.',
    inputSchema: {
      type: 'object',
      required: ['title', 'results'],
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        matchId: { type: 'string' },
        stageId: { type: 'string' },
        groupName: { type: 'string' },
        title: { type: 'string' },
        mapName: { type: 'string' },
        status: { type: 'string', enum: ['scheduled', 'live', 'completed'] },
        streamUrl: { type: 'string' },
        results: {
          type: 'array',
          description: 'Lobby team placements: [{ teamId (or teamName/teamSlug), placement, elims, bonusPoints?, totalPointsOverride?, scoreBreakdown? }]. For extraction shooters like Delta Force Operations, pass scoreBreakdown (e.g. { extractionValue, operatorKills, bossKills, contractPoints, extracted }) and totalPointsOverride.',
          items: {
            type: 'object',
            properties: {
              teamId: { type: 'string' },
              teamName: { type: 'string' },
              teamSlug: { type: 'string' },
              placement: { type: 'number' },
              elims: { type: 'number' },
              bonusPoints: { type: 'number' },
              totalPointsOverride: { type: 'number' },
              scoreBreakdown: { type: 'object', description: 'Flexible custom scoring components for extraction/custom-scored modes (e.g. Delta Force Operations).' },
            },
          },
        },
        playerStats: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              playerId: { type: 'string' },
              playerIgn: { type: 'string' },
              teamId: { type: 'string' },
              teamName: { type: 'string' },
              elims: { type: 'number' },
              assists: { type: 'number' },
              damage: { type: 'number' },
              isMvp: { type: 'boolean' },
            },
          },
        },
      },
    },
  },
  {
    name: 'record_series_match',
    description:
      'Record or update a H2H / BO1-BO7 / MOBA / 1v1 series match with bracket skeleton metadata (upper/lower/grand_final) and per-map breakdown (map, optional mode, teamA/teamB score, winner).',
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        matchId: { type: 'string' },
        stageId: {
          type: 'string',
          description: 'Stage ID from this tournament. Group-stage and Swiss stage types determine bracket classification.',
        },
        groupName: { type: 'string' },
        title: { type: 'string' },
        teamAId: { type: 'string' },
        teamBId: { type: 'string' },
        teamAScore: { type: 'number' },
        teamBScore: { type: 'number' },
        status: { type: 'string', enum: ['scheduled', 'live', 'completed'] },
        scheduledAt: { type: 'string', description: 'Optional historical/scheduled ISO timestamp.' },
        playedAt: { type: 'string', description: 'Alias for scheduledAt (ISO timestamp).' },
        format: { type: 'string', description: 'Series format, e.g. BO1, BO3, BO5, BO7.' },
        round: { type: 'string', description: 'Optional canonical bracket round label.' },
        roundOrder: { type: 'number', description: 'Optional round column order; inferred from bracketRound/title when omitted.' },
        slotOrder: { type: 'number', description: 'Optional match order within the round; inferred from matchCode/title when omitted.' },
        bracketSide: {
          type: 'string',
          enum: ['upper', 'lower', 'grand_final', 'group', 'swiss', 'play_in', 'single_elim', 'third_place'],
          description: 'Places the match cleanly inside Upper Bracket, Lower Bracket, Grand Final, etc.',
        },
        bracketRound: {
          type: 'string',
          description: 'Round label, e.g. Quarterfinals, Semifinals, Upper Final, Lower Round 1.',
        },
        matchCode: { type: 'string', description: 'Optional ordering code, e.g. UB-QF1, LB-R1, GF.' },
        maps: {
          type: 'array',
          description:
            'Per-map breakdown: { map, mode?, teamA, teamB, winner?, duration?, mvp?, draft?: { teamAPicks[], teamABans[], teamBPicks[], teamBBans[] } }.',
          items: {
            type: 'object',
            properties: {
              map: { type: 'string' },
              mode: { type: 'string', description: 'Optional game mode (e.g. Hardpoint, Search & Destroy, Control).' },
              teamA: { type: 'number' },
              teamB: { type: 'number' },
              winner: { type: 'string', enum: ['teamA', 'teamB', 'draw'] },
              duration: { type: 'string', description: 'Optional map duration (e.g. 14:32).' },
              mvp: { type: 'string', description: 'Optional map MVP player IGN.' },
              teamAStartingSide: { type: 'string', enum: ['CT', 'T', 'ATK', 'DEF'] },
              teamAHalf1: { type: 'number', description: 'Team A first-half rounds.' },
              teamAHalf2: { type: 'number', description: 'Team A second-half rounds.' },
              teamBHalf1: { type: 'number', description: 'Team B first-half rounds.' },
              teamBHalf2: { type: 'number', description: 'Team B second-half rounds.' },
              halfScores: {
                type: 'array',
                description: 'Half-by-half splits: [{ label, teamA, teamB, sideA? }].',
                items: { type: 'object' },
              },
              overtimes: {
                type: 'array',
                description: 'Overtime splits: [{ otNumber, teamA, teamB, sideA? }].',
                items: { type: 'object' },
              },
              teamStats: {
                type: 'object',
                description:
                  'Per-map team stats: { teamA?: { bombPlants, bombDefuses, pistolWins, openingKills, openingDeaths, clutchesWon, clutchesAttempted, avgEconomy, ecoWins, forceWins, fullBuyWins, firstBloods, tradedKills, flashAssists, utilityDamage }, teamB?: {...} }.',
              },
              rounds: {
                type: 'array',
                description:
                  'Round-by-round log: [{ roundNumber, half?, sideA?, winner, winType?, bombPlanted?, bombDefused?, teamAEconomy?, teamBEconomy?, buyTypeA?, buyTypeB?, note? }].',
                items: { type: 'object' },
              },
              playerStats: {
                type: 'array',
                description:
                  'Per-map CS2/FPS player box score: [{ playerId?, ign, team: teamA|teamB, kills, deaths, assists?, damage?, adr?, kastPct?, rating?, hsPct?, openingKills?, openingDeaths?, awpKills?, utilityDamage?, flashAssists?, clutchesWon?, mvps?, extraStats? }].',
                items: { type: 'object' },
              },
              statsSourceUrl: { type: 'string', description: 'Source URL for this map stats sheet (e.g. HLTV/VLR).' },
              draft: {
                type: 'object',
                description: 'MOBA/hero-shooter draft picks and bans for this game.',
                properties: {
                  teamAPicks: { type: 'array', items: { type: 'string' } },
                  teamABans: { type: 'array', items: { type: 'string' } },
                  teamBPicks: { type: 'array', items: { type: 'string' } },
                  teamBBans: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        autoAdvance: { type: 'boolean', description: 'If true and status is completed, automatically advance winner/loser into next bracket match.' },
        seriesDetails: { type: 'object' },
      },
    },
  },
  {
    name: 'recalculate_standings',
    description: 'Recompute tournament standings and player stats rollups from logged matches.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
      },
    },
  },
  {
    name: 'save_overall_standings',
    description:
      'Save manual overall or stage-scoped tournament standings with Placement Points (placementPoints / PP), Finish Points (elims / FP), WWCD, Matches, and Total Points. Automatically enables manual standingsMode so the table displays immediately.',
    inputSchema: {
      type: 'object',
      required: ['rows'],
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        stageId: { type: 'string', description: 'Optional stage UUID for stage-level standings' },
        standingsMode: {
          type: 'string',
          enum: ['manual', 'auto'],
          description: 'Defaults to "manual" so saved standings overrides display on the frontend',
        },
        pointsTableLayout: { type: 'string', enum: ['broadcast', 'compact'] },
        pointsTableStageLabel: { type: 'string' },
        pointsTableLastMatchLabel: { type: 'string' },
        rows: {
          type: 'array',
          description: 'Squad rows with PP (placementPoints), FP (elims), WWCD, and Total Points',
          items: {
            type: 'object',
            properties: {
              teamId: { type: 'string', description: 'Team UUID (optional if teamName/teamSlug/teamTag is given)' },
              teamName: { type: 'string' },
              teamSlug: { type: 'string' },
              teamTag: { type: 'string' },
              rank: { type: 'number' },
              matchesPlayed: { type: 'number' },
              wwcd: { type: 'number', description: 'Chicken dinners / 1st-place finishes' },
              placementPoints: { type: 'number', description: 'Placement Points (PP)' },
              elims: { type: 'number', description: 'Finish Points / Kills (FP)' },
              bonusPoints: { type: 'number' },
              totalPoints: { type: 'number', description: 'Optional (auto-calculated from elims + placementPoints + bonusPoints if omitted)' },
              lastMatchPoints: { type: 'number' },
            },
          },
        },
      },
    },
  },
  {
    name: 'conclude_tournament',
    description: 'Finalize placements and mark a tournament as completed.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        stageId: { type: 'string' },
      },
    },
  },
  {
    name: 'update_player_achievements',
    description:
      'Set or append individual player achievements (MVP, FMVP, Best Fragger, Best IGL, Champion, awards, etc.) per game without overwriting other profile fields.',
    inputSchema: {
      type: 'object',
      required: ['playerId', 'achievements'],
      properties: {
        playerId: { type: 'string', description: 'Player UUID or slug.' },
        mode: {
          type: 'string',
          enum: ['replace', 'append'],
          description: 'replace (default) sets the full list; append adds new awards.',
        },
        achievements: {
          type: 'array',
          items: {
            type: 'object',
            required: ['title'],
            properties: {
              title: { type: 'string', description: 'e.g. Finals MVP, Best Fragger, 2x Champion' },
              category: { type: 'string', description: 'e.g. mvp, fmvp, champion, best_fragger, best_igl, runner_up, award' },
              gameSlug: { type: 'string' },
              tournamentName: { type: 'string' },
              year: { type: 'string' },
              sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'Multiple concurrent verification sources (e.g. HLTV + Liquipedia + Official + Esports Charts): [{ label, url, kind?: official|liquipedia|hltv|vlr|escharts|other }].',
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
            },
          },
        },
      },
    },
  },
  {
    name: 'add_lineup_achievement',
    description:
      'Record an achievement on a team/lineup and automatically cascade it to the lineup Trophy Cabinet, the parent organization god-level Trophy Cabinet, AND every player on that lineup (deduplicated). Winning amount (prizeWonUsd / prizeWonInr) is optional and decided by the admin/contributor.',
    inputSchema: {
      type: 'object',
      required: ['teamId', 'title'],
      properties: {
        teamId: { type: 'string', description: 'Team/lineup UUID, slug, or exact name.' },
        gameSlug: { type: 'string', description: 'Optional game slug to disambiguate team name/slug.' },
        title: { type: 'string', description: 'e.g. Champion · Skyesports Championship 2026' },
        category: {
          type: 'string',
          enum: ['champion', 'runner_up', 'podium', 'mvp', 'fmvp', 'award'],
          description: 'Achievement category (default: award).',
        },
        placement: { type: 'number', description: 'Optional final placement (e.g. 1, 2, 3, 4).' },
        year: { type: 'string', description: 'Optional 4-digit year (e.g. "2026").' },
        tournamentId: { type: 'string', description: 'Optional tournament UUID to link placement & prize.' },
        tournamentSlug: { type: 'string', description: 'Optional tournament slug to link placement & prize.' },
        tournamentName: { type: 'string', description: 'Optional tournament display name.' },
        prizeWonUsd: { type: 'number', description: 'Optional winning amount in USD (admin/contributor fills).' },
        prizeWonInr: { type: 'number', description: 'Optional winning amount in INR (admin/contributor fills).' },
        sourceUrl: { type: 'string', description: 'Optional source URL (Liquipedia, announcement, etc.).' },
        playerIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of player UUIDs/slugs who were on this lineup. If omitted, cascades to all active players currently on this lineup.',
        },
      },
    },
  },
  {
    name: 'list_matches',
    description:
      'List existing match IDs and metadata across one or multiple tournaments (including draft presence, map count, status, scores, and team IDs).',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string', description: 'Optional tournament UUID filter.' },
        tournamentSlug: { type: 'string', description: 'Optional tournament slug filter.' },
        gameSlug: { type: 'string', description: 'Optional game slug filter (e.g. mlbb, valorant, bgmi).' },
        status: { type: 'string', enum: ['scheduled', 'live', 'completed'] },
        limit: { type: 'number', description: 'Max matches to return (default 100, max 300).' },
      },
    },
  },
  {
    name: 'get_tournament_player_stats',
    description:
      'Retrieve tournament-specific player stats and ranking rows (kills, assists, damage, MVPs, matches played) for a given tournament.',
    inputSchema: {
      type: 'object',
      properties: {
        tournamentId: { type: 'string' },
        tournamentSlug: { type: 'string' },
        gameSlug: { type: 'string' },
      },
    },
  },
  {
    name: 'list_review_queue',
    description:
      'List pending edits, returned items, and Delete Requests in the Review Queue (automatically scoped to the Game Lead\'s assigned game(s)). Requires review_queue permission.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'approved', 'returned', 'rejected', 'all'] },
        action: { type: 'string', enum: ['create', 'update', 'delete', 'all'] },
        entityType: { type: 'string' },
        limit: { type: 'number', description: 'Default 50, max 200.' },
      },
    },
  },
  {
    name: 'process_review_item',
    description:
      'Approve, return, or reject a Review Queue submission (including feedback note). Approving action="delete" Delete Requests requires Super Admin (hard_delete).',
    inputSchema: {
      type: 'object',
      required: ['id', 'decision'],
      properties: {
        id: { type: 'string', description: 'Review queue item UUID.' },
        decision: { type: 'string', enum: ['approved', 'returned', 'rejected'] },
        reviewNote: { type: 'string', description: 'Feedback note sent to submitter.' },
      },
    },
  },
  {
    name: 'list_team_members',
    description:
      'List CMS team accounts with roles, assigned game IDs, active status, and last login. Game Leads only see team members within their assigned game(s).',
    inputSchema: {
      type: 'object',
      properties: {
        role: { type: 'string' },
        activeOnly: { type: 'boolean' },
      },
    },
  },
  {
    name: 'upsert_team_member',
    description:
      'Create or update a CMS team member. Hierarchy rules are strictly enforced (Game Leads can only manage roles below them within their own assigned game(s)).',
    inputSchema: {
      type: 'object',
      required: ['email', 'displayName', 'role'],
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
        displayName: { type: 'string' },
        publicName: { type: 'string' },
        password: { type: 'string' },
        role: { type: 'string' },
        assignedGameIds: { type: 'array', items: { type: 'string' } },
        allGamesAccess: { type: 'boolean' },
        customPermissions: { type: 'array', items: { type: 'string' } },
        revokedPermissions: { type: 'array', items: { type: 'string' } },
        canPublishDirectly: { type: 'boolean' },
        requireApproval: { type: 'boolean' },
        isActive: { type: 'boolean' },
      },
    },
  },
  {
    name: 'get_audit_report',
    description:
      'Audit recent CMS & MCP activity logs (actions, entity types, actor emails, before/after diffs). Requires view_audit permission.',
    inputSchema: {
      type: 'object',
      properties: {
        actorEmail: { type: 'string' },
        entityType: { type: 'string' },
        action: { type: 'string' },
        limit: { type: 'number', description: 'Default 50, max 200.' },
      },
    },
  },
  {
    name: 'send_team_alert',
    description:
      'Send a CMS alert/notification to specific users, a role, or all active users. Requires send_alerts permission.',
    inputSchema: {
      type: 'object',
      required: ['audienceType', 'title', 'message'],
      properties: {
        audienceType: { type: 'string', enum: ['all', 'users', 'role'] },
        targetEmails: { type: 'array', items: { type: 'string' } },
        targetRole: { type: 'string' },
        severity: { type: 'string', enum: ['info', 'success', 'warning', 'critical'] },
        title: { type: 'string' },
        message: { type: 'string' },
        actionUrl: { type: 'string' },
        actionLabel: { type: 'string' },
      },
    },
  },
  {
    name: 'list_contributors',
    description:
      'List CMS contributors with their immutable username (displayName), editable publicName, role, avatarUrl, bannerUrl, bio, and socials.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'update_contributor_profile',
    description:
      'Update a contributor profile (publicName / display name, bio, avatarUrl, bannerUrl, socials). The username (displayName) is admin-assigned and immutable.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Contributor UUID.' },
        email: { type: 'string', description: 'Contributor email.' },
        username: { type: 'string', description: 'Contributor immutable username (displayName).' },
        publicName: { type: 'string', description: 'Editable proper display name (max 80 chars).' },
        bio: { type: 'string', description: 'Short bio (max 400 chars).' },
        avatarUrl: { type: 'string', description: 'Profile photo HTTPS URL.' },
        bannerUrl: { type: 'string', description: 'Profile banner HTTPS URL / GIF.' },
        socials: { type: 'object', description: 'Social links: { x, instagram, youtube, twitch, kick, discord, website }.' },
      },
    },
  },
  {
    name: 'list_rankings',
    description: 'List published team and player power ranking snapshots across games (powers /rankings page).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'save_ranking_snapshot',
    description:
      'Publish a team or player power ranking snapshot for a game/circuit. Entries accept teamId/teamSlug or playerId/playerSlug.',
    inputSchema: {
      type: 'object',
      required: ['boardType', 'entries'],
      properties: {
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        boardType: { type: 'string', enum: ['teams', 'players'] },
        circuitName: { type: 'string', description: 'Optional circuit name (default: ET Power Index).' },
        snapshotLabel: { type: 'string', description: 'Optional label (default: today YYYY-MM-DD).' },
        decayPercent: { type: 'number', description: 'Optional decay % (0-100, default: 75).' },
        entries: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              teamId: { type: 'string' },
              teamSlug: { type: 'string' },
              playerId: { type: 'string' },
              playerSlug: { type: 'string' },
              rank: { type: 'number' },
              previousRank: { type: 'number' },
              points: { type: 'number' },
              eventsCount: { type: 'number' },
            },
          },
        },
      },
    },
  },
  {
    name: 'upsert_live_stream',
    description: 'Add, update, or toggle a live YouTube/Twitch/Kick broadcast stream.',
    inputSchema: {
      type: 'object',
      required: ['title', 'platform', 'streamUrl'],
      properties: {
        id: { type: 'string' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        title: { type: 'string' },
        platform: { type: 'string', enum: ['youtube', 'twitch', 'kick', 'other'] },
        streamUrl: { type: 'string' },
        isLive: { type: 'boolean' },
      },
    },
  },
  {
    name: 'list_codex',
    description:
      'List Game Codex summary across games, or categories + compact entries for a specific game (supports query, categoryId, limit, offset, includeFull). Use get_codex_entry to fetch full attributes/variants for a single item.',
    inputSchema: {
      type: 'object',
      properties: {
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        categoryId: { type: 'string' },
        categorySlug: { type: 'string' },
        query: { type: 'string' },
        limit: { type: 'number', description: 'Max entries to return (1-150, default 60)' },
        offset: { type: 'number' },
        includeFull: { type: 'boolean', description: 'Include full markdown/attributes/variants (default false for smaller payloads)' },
      },
    },
  },
  {
    name: 'get_codex_entry',
    description: 'Fetch a single Game Codex entry with full descriptionMarkdown, attributes, variants, and specs before updating.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
      },
    },
  },
  {
    name: 'upsert_codex_category',
    description: 'Create or update a Game Codex category and its attribute schema.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        id: { type: 'string' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        attributeSchema: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'upsert_codex_entry',
    description: 'Create or update a Game Codex entry (weapon, agent, map, item, spec).',
    inputSchema: {
      type: 'object',
      required: ['categoryId', 'name'],
      properties: {
        id: { type: 'string' },
        gameSlug: { type: 'string' },
        gameId: { type: 'string' },
        categoryId: { type: 'string' },
        name: { type: 'string' },
        slug: { type: 'string' },
        subtitle: { type: 'string' },
        summary: { type: 'string' },
        descriptionMarkdown: { type: 'string' },
        imageUrl: { type: 'string' },
        attributes: { type: 'object' },
      },
    },
  },
  {
    name: 'upsert_game',
    description: 'Create or update an esports game title (requires manage_games permission).',
    inputSchema: {
      type: 'object',
      required: ['slug', 'name'],
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        name: { type: 'string' },
        shortName: { type: 'string' },
        engineType: { type: 'string' },
        platformType: { type: 'string' },
        logoUrl: { type: 'string' },
        bannerUrl: { type: 'string' },
        isActive: { type: 'boolean' },
      },
    },
  },
  {
    name: 'upsert_tier',
    description: 'Create or update a tournament tier (e.g. S-Tier, A-Tier, requires manage_tiers permission).',
    inputSchema: {
      type: 'object',
      required: ['slug', 'name'],
      properties: {
        id: { type: 'string' },
        slug: { type: 'string' },
        name: { type: 'string' },
        shortLabel: { type: 'string' },
        description: { type: 'string' },
        badgeColor: { type: 'string' },
        sortOrder: { type: 'number' },
        isActive: { type: 'boolean' },
      },
    },
  },
  ...AI_EXTRA_MCP_TOOLS,
]

const AI_WRITE_TOOLS = new Set([
  'upsert_org',
  'upsert_player',
  'bulk_upsert_players',
  'bulk_upsert_creators',
  'upsert_creator',
  'upsert_team',
  'upsert_tournament',
  'upsert_tournament_stage',
  'add_tournament_teams',
  'record_transfer',
  'upsert_article',
  'record_br_match',
  'record_series_match',
  'recalculate_standings',
  'save_overall_standings',
  'conclude_tournament',
  'save_ranking_snapshot',
  'upsert_live_stream',
  'upsert_codex_category',
  'upsert_codex_entry',
  'upsert_game',
  'upsert_tier',
  'upload_image_from_url',
  'upload_image_base64',
  'upsert_batch_progress',
  ...AI_EXTRA_WRITE_TOOLS,
])

export const AI_MCP_TOOLS = RAW_AI_MCP_TOOLS.map((tool) => {
  const isWrite = AI_WRITE_TOOLS.has(tool.name)
  return {
    ...tool,
    annotations: {
      readOnlyHint: !isWrite,
      destructiveHint:
        isWrite &&
        (tool.name.startsWith('delete_') ||
          tool.name === 'archive_entity' ||
          tool.name === 'remove_tournament_team' ||
          tool.name === 'remove_creator_from_org'),
      idempotentHint:
        !isWrite ||
        tool.name.startsWith('upsert_') ||
        tool.name.startsWith('toggle_'),
      openWorldHint: tool.name === 'upload_image_from_url',
    },
  }
})

function buildToolSummary(name: string, args: Record<string, unknown>, result: unknown): string {
  const resObj = result && typeof result === 'object' ? (result as Record<string, unknown>) : null
  if (name === 'bulk_upsert_players') {
    return `Bulk players: ${resObj?.succeeded ?? 0} succeeded, ${resObj?.failed ?? 0} failed`
  }
  if (name === 'bulk_upsert_creators') {
    return `Bulk creators: ${resObj?.succeeded ?? 0} succeeded, ${resObj?.failed ?? 0} failed`
  }
  if (name === 'upsert_player') return `Player: ${String(args.ign ?? args.id ?? 'unknown')}`
  if (name === 'upsert_org') return `Org: ${String(args.name ?? args.id ?? 'unknown')}`
  if (name === 'upsert_creator') return `Creator: ${String(args.name ?? args.id ?? 'unknown')}`
  if (name === 'upsert_team') return `Team: ${String(args.name ?? args.id ?? 'unknown')}`
  if (name === 'upsert_tournament') return `Tournament: ${String(args.name ?? args.id ?? 'unknown')}`
  if (name === 'upsert_tournament_stage') return `Stage: ${String(args.name ?? 'unknown')}`
  if (name === 'add_tournament_teams') {
    const count =
      (Array.isArray(args.orgNames) ? args.orgNames.length : 0) +
      (Array.isArray(args.orgIds) ? args.orgIds.length : 0)
    return `Added ${count} teams to ${String(args.tournamentSlug ?? args.tournamentId ?? 'tournament')}`
  }
  if (name === 'record_transfer') {
    return `Transfer: ${String(args.playerIgn ?? args.playerId ?? 'player')} -> ${String(args.toOrgName ?? 'Free Agent')}`
  }
  if (name === 'upload_image_from_url' || name === 'upload_image_base64') {
    return `Uploaded image: ${String(args.filename ?? args.folder ?? 'asset')}`
  }
  return name
}

function logAiToolCall(
  actor: AdminActor,
  name: string,
  meta: AiToolCallMeta | undefined,
  opts: { ok: boolean; error?: string; summary: string; entityId?: string | null }
): void {
  if (!isDatabaseConfigured()) return
  const db = getDb()
  db.insert(auditLogs)
    .values({
      actorEmail: actor.email.toLowerCase(),
      action: 'mcp_tool_call',
      entityType: name,
      entityId: opts.entityId ?? null,
      details: {
        source: meta?.source ?? 'mcp',
        tool: name,
        keyLabel: meta?.keyLabel ?? null,
        keyPrefix: meta?.keyPrefix ?? null,
        ok: opts.ok,
        ...(opts.error ? { error: opts.error } : {}),
        summary: opts.summary,
      },
    })
    .catch(() => {})
}

export async function executeAiMcpTool(
  actor: AdminActor,
  name: string,
  args: Record<string, unknown>,
  meta?: AiToolCallMeta
): Promise<unknown> {
  const isWrite = AI_WRITE_TOOLS.has(name)
  try {
    let result: unknown
    switch (name) {
      case 'whoami': {
        const { getEffectivePermissions, ROLE_DESCRIPTIONS } = await import('./rbac')
        const assignedNames: { id: string; slug: string; name: string }[] = []
        if (isDatabaseConfigured() && actor.assignedGameIds.length > 0) {
          const db = getDb()
          const rows = await db
            .select({ id: games.id, slug: games.slug, name: games.name })
            .from(games)
            .where(inArray(games.id, actor.assignedGameIds))
          assignedNames.push(...rows)
        }
        result = {
          id: actor.id,
          email: actor.email,
          displayName: actor.displayName,
          role: actor.role,
          roleLabel: ROLE_DESCRIPTIONS[actor.role]?.label ?? actor.role,
          allGamesAccess: Boolean(actor.allGamesAccess),
          assignedGameIds: actor.assignedGameIds,
          assignedGames: assignedNames,
          requireApproval: Boolean(actor.requireApproval),
          canPublishDirectly: actor.canPublishDirectly,
          effectivePermissions: getEffectivePermissions(actor),
        }
        break
      }
      case 'list_games':
        result = await listGamesForAi()
        break
      case 'search_entities':
        result = await searchEntitiesForAi({
          query: String(args.query ?? ''),
          type: (args.type as 'all' | 'org' | 'team' | 'player' | 'creator' | 'tournament') ?? 'all',
          limit: args.limit !== undefined ? Number(args.limit) : undefined,
        })
        break
      case 'get_entity_detail':
        result = await getEntityDetailForAi(
          String(args.type ?? 'org') as AiDetailEntityType,
          String(args.id ?? '')
        )
        break
      case 'list_missing_data':
        result = await listMissingDataForAi({
          entityType: String(args.entityType ?? 'player') as MissingDataEntityType,
          gameSlug: args.gameSlug ? String(args.gameSlug) : undefined,
          missingField: args.missingField ? (String(args.missingField) as MissingDataField) : 'any',
          limit: args.limit !== undefined ? Number(args.limit) : undefined,
          offset: args.offset !== undefined ? Number(args.offset) : undefined,
        })
        break
      case 'upsert_org':
        result = await upsertOrgForAi(actor, args)
        break
      case 'upsert_player':
        result = await upsertPlayerForAi(actor, args)
        break
      case 'bulk_upsert_players':
        result = await bulkUpsertPlayersForAi(
          actor,
          Array.isArray(args.players) ? (args.players as Array<Record<string, unknown>>) : [],
          Boolean(args.dryRun)
        )
        break
      case 'bulk_upsert_creators':
        result = await bulkUpsertCreatorsForAi(
          actor,
          Array.isArray(args.creators) ? (args.creators as Array<Record<string, unknown>>) : [],
          Boolean(args.dryRun)
        )
        break
      case 'list_media_assets':
        result = await listMediaAssetsForAi({
          query: args.query ? String(args.query) : undefined,
          folder: args.folder ? String(args.folder) : undefined,
          limit: args.limit !== undefined ? Number(args.limit) : undefined,
        })
        break
      case 'upsert_creator':
        result = await upsertCreatorForAi(actor, args)
        break
      case 'upsert_team':
        result = await upsertTeamForAi(actor, args)
        break
      case 'upsert_tournament':
        result = await upsertTournamentForAi(actor, args)
        break
      case 'upsert_tournament_stage':
        result = await upsertTournamentStageForAi(actor, args)
        break
      case 'get_h2h_standings':
        result = await getTournamentH2hStandings({
          tournamentId: args.tournamentId ? String(args.tournamentId) : undefined,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : undefined,
          stageId: args.stageId ? String(args.stageId) : undefined,
          groupName: args.groupName ? String(args.groupName) : undefined,
        })
        break
      case 'advance_bracket_match':
        result = await advanceBracketMatch(actor, String(args.matchId ?? ''))
        break
      case 'bulk_upsert_orgs': {
        const list = Array.isArray(args.orgs) ? (args.orgs as Array<Record<string, unknown>>).slice(0, 25) : []
        const dryRun = Boolean(args.dryRun)
        const results: Array<{ index: number; label: string; ok: boolean; dryRun?: boolean; error?: string }> = []
        let succeeded = 0
        let failed = 0
        for (let i = 0; i < list.length; i += 1) {
          const item = list[i] ?? {}
          const label = String(item.name ?? item.id ?? `Org ${i + 1}`)
          if (dryRun) {
            if (!item.name && !item.id) {
              failed += 1
              results.push({ index: i, label, ok: false, dryRun: true, error: 'Missing name or id' })
            } else {
              succeeded += 1
              results.push({ index: i, label, ok: true, dryRun: true })
            }
            continue
          }
          try {
            await upsertOrgForAi(actor, item)
            succeeded += 1
            results.push({ index: i, label, ok: true })
          } catch (err) {
            failed += 1
            results.push({ index: i, label, ok: false, error: err instanceof Error ? err.message : 'Failed' })
          }
        }
        result = { succeeded, failed, total: list.length, dryRun, results }
        break
      }
      case 'bulk_upsert_teams': {
        const list = Array.isArray(args.teams) ? (args.teams as Array<Record<string, unknown>>).slice(0, 25) : []
        const dryRun = Boolean(args.dryRun)
        const results: Array<{ index: number; label: string; ok: boolean; dryRun?: boolean; error?: string }> = []
        let succeeded = 0
        let failed = 0
        for (let i = 0; i < list.length; i += 1) {
          const item = list[i] ?? {}
          const label = String(item.name ?? item.id ?? `Team ${i + 1}`)
          if (dryRun) {
            if (!item.name && !item.id) {
              failed += 1
              results.push({ index: i, label, ok: false, dryRun: true, error: 'Missing name or id' })
            } else {
              succeeded += 1
              results.push({ index: i, label, ok: true, dryRun: true })
            }
            continue
          }
          try {
            await upsertTeamForAi(actor, item)
            succeeded += 1
            results.push({ index: i, label, ok: true })
          } catch (err) {
            failed += 1
            results.push({ index: i, label, ok: false, error: err instanceof Error ? err.message : 'Failed' })
          }
        }
        result = { succeeded, failed, total: list.length, dryRun, results }
        break
      }
      case 'bulk_record_series_matches': {
        const list = Array.isArray(args.matches) ? (args.matches as Array<Record<string, unknown>>).slice(0, 25) : []
        const dryRun = Boolean(args.dryRun)
        const autoAdvance = Boolean(args.autoAdvance)
        const results: Array<{ index: number; title: string; ok: boolean; dryRun?: boolean; error?: string }> = []
        let succeeded = 0
        let failed = 0
        for (let i = 0; i < list.length; i += 1) {
          const item = list[i] ?? {}
          const title = String(item.title ?? `Match ${i + 1}`)
          if (dryRun) {
            if (!item.title) {
              failed += 1
              results.push({ index: i, title, ok: false, dryRun: true, error: 'Missing title' })
            } else {
              succeeded += 1
              results.push({ index: i, title, ok: true, dryRun: true })
            }
            continue
          }
          try {
            await recordSeriesMatchForAi(actor, { ...item, autoAdvance })
            succeeded += 1
            results.push({ index: i, title, ok: true })
          } catch (err) {
            failed += 1
            results.push({ index: i, title, ok: false, error: err instanceof Error ? err.message : 'Failed' })
          }
        }
        result = { succeeded, failed, total: list.length, dryRun, results }
        break
      }
      case 'delete_player_tenure':
      return deletePlayerTenure(actor, {
        tenureId: String(args.tenureId ?? ''),
        ...(args.playerId ? { playerId: String(args.playerId) } : {}),
      })
    case 'get_player_history':
        result = await getPlayerHistoryForAi({
          playerId: args.playerId ? String(args.playerId) : undefined,
          playerSlug: args.playerSlug ? String(args.playerSlug) : undefined,
        })
        break
      case 'merge_duplicate_players':
        result = await mergeDuplicatePlayersForAi(
          actor,
          String(args.primaryPlayerId ?? ''),
          String(args.duplicatePlayerId ?? '')
        )
        break
      case 'find_orphan_media':
        result = await findOrphanMediaForAi(actor, args.limit ? Number(args.limit) : 100)
        break
      case 'get_ewc_hub':
        result = await getEwcHubData(args.seasonYear ? Number(args.seasonYear) : undefined)
        break
      case 'tag_ewc_tournament': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const raw = String(args.tournamentId ?? '').trim()
        if (!raw) throw new Error('tournamentId (UUID or slug) is required')
        const db = getDb()
        const isUuid = UUID_REGEX.test(raw)
        const [tRow] = await db
          .select()
          .from(tournaments)
          .where(isUuid ? eq(tournaments.id, raw) : eq(tournaments.slug, raw))
          .limit(1)
        if (!tRow) throw new Error('Tournament not found')
        assertPermission(actor, 'manage_tournaments', tRow.gameId)
        const seriesSlug = args.seriesSlug ? String(args.seriesSlug).trim().toLowerCase() : 'ewc'
        const seasonYear = Number(args.seasonYear)
        const [updated] = await db
          .update(tournaments)
          .set({ seriesSlug, seasonYear: Number.isFinite(seasonYear) ? seasonYear : null })
          .where(eq(tournaments.id, tRow.id))
          .returning({ id: tournaments.id, name: tournaments.name, seriesSlug: tournaments.seriesSlug, seasonYear: tournaments.seasonYear })
        await db.insert(auditLogs).values({
          actorEmail: actor.email.toLowerCase(),
          action: 'tag_ewc_tournament',
          entityType: 'tournament',
          entityId: tRow.id,
          afterData: { seriesSlug, seasonYear },
          details: { source: 'mcp', name: tRow.name },
        })
        result = updated
        break
      }

      case 'add_lineup_achievement': {
        result = await addLineupAchievement(actor, {
          teamId: String(args.teamId ?? ''),
          gameSlug: args.gameSlug ? String(args.gameSlug) : null,
          title: String(args.title ?? ''),
          category: args.category ? String(args.category) : null,
          placement: typeof args.placement === 'number' ? args.placement : null,
          year: args.year ? String(args.year) : null,
          tournamentId: args.tournamentId ? String(args.tournamentId) : null,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : null,
          tournamentName: args.tournamentName ? String(args.tournamentName) : null,
          prizeWonUsd: typeof args.prizeWonUsd === 'number' ? args.prizeWonUsd : null,
          prizeWonInr: typeof args.prizeWonInr === 'number' ? args.prizeWonInr : null,
          sourceUrl: args.sourceUrl ? String(args.sourceUrl) : null,
          playerIds: Array.isArray(args.playerIds)
            ? args.playerIds.map((v) => String(v))
            : null,
        })
        break
      }
      case 'untag_ewc_tournament': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const raw = String(args.tournamentId ?? '').trim()
        if (!raw) throw new Error('tournamentId (UUID or slug) is required')
        const db = getDb()
        const isUuid = UUID_REGEX.test(raw)
        const [tRow] = await db
          .select()
          .from(tournaments)
          .where(isUuid ? eq(tournaments.id, raw) : eq(tournaments.slug, raw))
          .limit(1)
        if (!tRow) throw new Error('Tournament not found')
        assertPermission(actor, 'manage_tournaments', tRow.gameId)
        const [updated] = await db
          .update(tournaments)
          .set({ seriesSlug: 'ewc-excluded', seasonYear: null })
          .where(eq(tournaments.id, tRow.id))
          .returning({ id: tournaments.id, name: tournaments.name, seriesSlug: tournaments.seriesSlug, seasonYear: tournaments.seasonYear })
        await db.insert(auditLogs).values({
          actorEmail: actor.email.toLowerCase(),
          action: 'untag_ewc_tournament',
          entityType: 'tournament',
          entityId: tRow.id,
          afterData: { seriesSlug: 'ewc-excluded', seasonYear: null },
          details: { source: 'mcp', name: tRow.name },
        })
        result = updated
        break
      }

      case 'add_lineup_achievement': {
        result = await addLineupAchievement(actor, {
          teamId: String(args.teamId ?? ''),
          gameSlug: args.gameSlug ? String(args.gameSlug) : null,
          title: String(args.title ?? ''),
          category: args.category ? String(args.category) : null,
          placement: typeof args.placement === 'number' ? args.placement : null,
          year: args.year ? String(args.year) : null,
          tournamentId: args.tournamentId ? String(args.tournamentId) : null,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : null,
          tournamentName: args.tournamentName ? String(args.tournamentName) : null,
          prizeWonUsd: typeof args.prizeWonUsd === 'number' ? args.prizeWonUsd : null,
          prizeWonInr: typeof args.prizeWonInr === 'number' ? args.prizeWonInr : null,
          sourceUrl: args.sourceUrl ? String(args.sourceUrl) : null,
          playerIds: Array.isArray(args.playerIds)
            ? args.playerIds.map((v) => String(v))
            : null,
        })
        break
      }
      case 'list_ewc_candidates': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const qStr = typeof args.q === 'string' ? args.q.trim().toLowerCase() : ''
        const onlyUntagged = Boolean(args.onlyUntagged)
        const safeLimit = Math.min(Math.max(1, Number(args.limit) || 50), 100)
        const allRows = await db
          .select({
            id: tournaments.id,
            name: tournaments.name,
            slug: tournaments.slug,
            gameId: tournaments.gameId,
            seriesSlug: tournaments.seriesSlug,
            seasonYear: tournaments.seasonYear,
            status: tournaments.status,
            tier: tournaments.tier,
            prizePoolUsd: tournaments.prizePoolUsd,
          })
          .from(tournaments)
          .where(isNull(tournaments.archivedAt))
          .orderBy(desc(tournaments.startsAt))
        const filtered = allRows.filter((t) => {
          const isEwcNamed = /\besports world cup\b|\bewc\b/i.test(t.name) || (t.seriesSlug ?? '').toLowerCase() === 'ewc'
          const matchesQ = qStr
            ? t.name.toLowerCase().includes(qStr) || t.slug.toLowerCase().includes(qStr)
            : isEwcNamed
          if (!matchesQ) return false
          if (onlyUntagged && (t.seriesSlug ?? '').toLowerCase() === 'ewc') return false
          return true
        })
        result = {
          count: Math.min(filtered.length, safeLimit),
          totalMatched: filtered.length,
          items: filtered.slice(0, safeLimit),
        }
        break
      }
      case 'set_ewc_club_points': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const tournamentId = await resolveTournamentId({
          tournamentId: args.tournamentId as string | undefined,
          tournamentSlug: args.tournamentId as string | undefined,
        })
        if (!tournamentId) throw new Error('Tournament not found. Pass a valid tournament UUID or slug.')
        const [tRow] = await db
          .select({ id: tournaments.id, gameId: tournaments.gameId, name: tournaments.name })
          .from(tournaments)
          .where(eq(tournaments.id, tournamentId))
          .limit(1)
        if (!tRow) throw new Error('Tournament not found')
        assertPermission(actor, 'manage_tournaments', tRow.gameId)

        let orgId: string | null = null
        if (args.orgId) {
          orgId = await resolveOrgId({
            orgId: String(args.orgId),
            orgSlug: String(args.orgId),
            orgName: String(args.orgId),
          })
        }
        const teamId =
          typeof args.teamId === 'string' && UUID_REGEX.test(args.teamId.trim())
            ? args.teamId.trim()
            : null
        if (!orgId && !teamId) {
          throw new Error('Provide orgId (UUID/slug/name) or teamId (UUID) to update club points.')
        }

        const pRows = await db
          .select()
          .from(tournamentParticipants)
          .where(eq(tournamentParticipants.tournamentId, tournamentId))

        const target = pRows.find(
          (p) => (teamId && p.teamId === teamId) || (orgId && p.orgId === orgId)
        )
        if (!target) {
          throw new Error('No matching participant found in that tournament for the given org/team. Add the team via add_tournament_teams first.')
        }

        const patch: Record<string, unknown> = {}
        if (args.clubPointsOverride !== undefined) {
          patch.clubPointsOverride =
            args.clubPointsOverride === null ? null : Math.max(0, Math.round(Number(args.clubPointsOverride) || 0))
        }
        if (args.finalPlacement !== undefined && args.finalPlacement !== null) {
          patch.finalPlacement = Math.max(1, Math.round(Number(args.finalPlacement)))
        }
        if (args.prizeWonUsd !== undefined && args.prizeWonUsd !== null) {
          patch.prizeWonUsd = Math.max(0, Math.round(Number(args.prizeWonUsd)))
        }
        if (args.prizeWonInr !== undefined && args.prizeWonInr !== null) {
          patch.prizeWonInr = Math.max(0, Math.round(Number(args.prizeWonInr)))
        }
        if (args.qualificationPath !== undefined) {
          patch.qualificationPath =
            args.qualificationPath === null || String(args.qualificationPath).trim() === ''
              ? null
              : String(args.qualificationPath).trim().slice(0, 120)
        }
        const [updated] = await db
          .update(tournamentParticipants)
          .set(patch)
          .where(eq(tournamentParticipants.id, target.id))
          .returning()

        await db.insert(auditLogs).values({
          actorEmail: actor.email.toLowerCase(),
          action: 'set_ewc_club_points',
          entityType: 'tournament',
          entityId: tournamentId,
          afterData: { participantId: target.id, ...patch },
          details: { source: 'mcp', tournamentName: tRow.name },
        })
        result = updated
        break
      }

      case 'add_lineup_achievement': {
        result = await addLineupAchievement(actor, {
          teamId: String(args.teamId ?? ''),
          gameSlug: args.gameSlug ? String(args.gameSlug) : null,
          title: String(args.title ?? ''),
          category: args.category ? String(args.category) : null,
          placement: typeof args.placement === 'number' ? args.placement : null,
          year: args.year ? String(args.year) : null,
          tournamentId: args.tournamentId ? String(args.tournamentId) : null,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : null,
          tournamentName: args.tournamentName ? String(args.tournamentName) : null,
          prizeWonUsd: typeof args.prizeWonUsd === 'number' ? args.prizeWonUsd : null,
          prizeWonInr: typeof args.prizeWonInr === 'number' ? args.prizeWonInr : null,
          sourceUrl: args.sourceUrl ? String(args.sourceUrl) : null,
          playerIds: Array.isArray(args.playerIds)
            ? args.playerIds.map((v) => String(v))
            : null,
        })
        break
      }
      case 'bulk_tag_ewc_tournaments': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const rawIds = Array.isArray(args.tournamentIds) ? args.tournamentIds.slice(0, 30) : []
        if (rawIds.length === 0) throw new Error('tournamentIds array is required')
        const seriesSlug = args.seriesSlug ? String(args.seriesSlug).trim().toLowerCase() : 'ewc'
        const seasonYear = Number(args.seasonYear)
        const db = getDb()
        const results: Array<{ input: string; ok: boolean; id?: string; name?: string; error?: string }> = []
        for (const item of rawIds) {
          const raw = String(item ?? '').trim()
          if (!raw) continue
          try {
            const isUuid = UUID_REGEX.test(raw)
            const [tRow] = await db
              .select({ id: tournaments.id, name: tournaments.name, gameId: tournaments.gameId })
              .from(tournaments)
              .where(isUuid ? eq(tournaments.id, raw) : eq(tournaments.slug, raw))
              .limit(1)
            if (!tRow) {
              results.push({ input: raw, ok: false, error: 'Tournament not found' })
              continue
            }
            assertPermission(actor, 'manage_tournaments', tRow.gameId)
            await db
              .update(tournaments)
              .set({ seriesSlug, seasonYear: Number.isFinite(seasonYear) ? seasonYear : null })
              .where(eq(tournaments.id, tRow.id))
            await db.insert(auditLogs).values({
              actorEmail: actor.email.toLowerCase(),
              action: 'tag_ewc_tournament',
              entityType: 'tournament',
              entityId: tRow.id,
              afterData: { seriesSlug, seasonYear },
              details: { source: 'mcp_bulk', name: tRow.name },
            })
            results.push({ input: raw, ok: true, id: tRow.id, name: tRow.name })
          } catch (err) {
            results.push({ input: raw, ok: false, error: err instanceof Error ? err.message : 'Failed' })
          }
        }
        result = {
          tagged: results.filter((r) => r.ok).length,
          failed: results.filter((r) => !r.ok).length,
          results,
        }
        break
      }
      case 'list_ewc_participants': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const tournamentId = await resolveTournamentId({
          tournamentId: args.tournamentId as string | undefined,
          tournamentSlug: args.tournamentId as string | undefined,
        })
        if (!tournamentId) throw new Error('Tournament not found')
        const [tRow] = await db
          .select({ id: tournaments.id, name: tournaments.name, slug: tournaments.slug, seriesSlug: tournaments.seriesSlug, seasonYear: tournaments.seasonYear })
          .from(tournaments)
          .where(eq(tournaments.id, tournamentId))
          .limit(1)
        const [pRows, orgRows, teamRows] = await Promise.all([
          db.select().from(tournamentParticipants).where(eq(tournamentParticipants.tournamentId, tournamentId)),
          db.select({ id: orgs.id, name: orgs.name, slug: orgs.slug, shortCode: orgs.shortCode }).from(orgs),
          db.select({ id: teams.id, name: teams.name, tag: teams.tag, orgId: teams.orgId }).from(teams),
        ])
        const orgMap = new Map(orgRows.map((o) => [o.id, o]))
        const teamMap = new Map(teamRows.map((t) => [t.id, t]))
        const participants = pRows
          .map((p) => {
            const tm = teamMap.get(p.teamId)
            const orgId = p.orgId || tm?.orgId || null
            const org = orgId ? orgMap.get(orgId) : null
            const autoPoints = defaultEwcClubPoints(p.finalPlacement)
            return {
              participantId: p.id,
              teamId: p.teamId,
              teamName: tm?.name ?? null,
              orgId,
              orgName: org?.name ?? null,
              orgSlug: org?.slug ?? null,
              finalPlacement: p.finalPlacement,
              clubPointsOverride: p.clubPointsOverride,
              autoClubPoints: autoPoints,
              effectiveClubPoints: p.clubPointsOverride ?? autoPoints,
              prizeWonUsd: p.prizeWonUsd,
              prizeWonInr: p.prizeWonInr,
            }
          })
          .sort((a, b) => (a.finalPlacement ?? 999) - (b.finalPlacement ?? 999))
        result = {
          tournament: tRow,
          pointsFormula: EWC_CLUB_POINTS_BY_PLACEMENT,
          count: participants.length,
          participants,
        }
        break
      }
      case 'set_ewc_partner_club': {
        assertPermission(actor, 'manage_orgs')
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const rawOrg = String(args.orgId ?? '').trim()
        if (!rawOrg) throw new Error('orgId (UUID, slug, or name) is required')
        const orgId = await resolveOrgId({ orgId: rawOrg, orgSlug: rawOrg, orgName: rawOrg })
        if (!orgId) throw new Error(`Organization not found: ${rawOrg}`)
        const isPartner = Boolean(args.isPartner)
        const partnerYear =
          args.partnerYear !== undefined && args.partnerYear !== null
            ? Number(args.partnerYear)
            : isPartner
              ? new Date().getUTCFullYear()
              : null
        const [updated] = await db
          .update(orgs)
          .set({ isEwcPartner: isPartner, ewcPartnerYear: Number.isFinite(partnerYear as number) ? partnerYear : null })
          .where(eq(orgs.id, orgId))
          .returning({ id: orgs.id, name: orgs.name, slug: orgs.slug, isEwcPartner: orgs.isEwcPartner, ewcPartnerYear: orgs.ewcPartnerYear })
        await db.insert(auditLogs).values({
          actorEmail: actor.email.toLowerCase(),
          action: 'set_ewc_partner_club',
          entityType: 'org',
          entityId: orgId,
          afterData: { isEwcPartner: isPartner, ewcPartnerYear: partnerYear },
          details: { source: 'mcp', name: updated?.name },
        })
        result = updated
        break
      }

      case 'add_lineup_achievement': {
        result = await addLineupAchievement(actor, {
          teamId: String(args.teamId ?? ''),
          gameSlug: args.gameSlug ? String(args.gameSlug) : null,
          title: String(args.title ?? ''),
          category: args.category ? String(args.category) : null,
          placement: typeof args.placement === 'number' ? args.placement : null,
          year: args.year ? String(args.year) : null,
          tournamentId: args.tournamentId ? String(args.tournamentId) : null,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : null,
          tournamentName: args.tournamentName ? String(args.tournamentName) : null,
          prizeWonUsd: typeof args.prizeWonUsd === 'number' ? args.prizeWonUsd : null,
          prizeWonInr: typeof args.prizeWonInr === 'number' ? args.prizeWonInr : null,
          sourceUrl: args.sourceUrl ? String(args.sourceUrl) : null,
          playerIds: Array.isArray(args.playerIds)
            ? args.playerIds.map((v) => String(v))
            : null,
        })
        break
      }
      case 'bulk_set_ewc_partner_clubs': {
        assertPermission(actor, 'manage_orgs')
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const rawList = Array.isArray(args.orgs) ? args.orgs.slice(0, 40) : []
        if (rawList.length === 0) throw new Error('orgs array is required')
        const isPartner = args.isPartner !== undefined ? Boolean(args.isPartner) : true
        const partnerYear =
          args.partnerYear !== undefined && args.partnerYear !== null
            ? Number(args.partnerYear)
            : isPartner
              ? new Date().getUTCFullYear()
              : null
        const results: Array<{ input: string; ok: boolean; id?: string; name?: string; error?: string }> = []
        for (const item of rawList) {
          const rawOrg = String(item ?? '').trim()
          if (!rawOrg) continue
          try {
            const orgId = await resolveOrgId({ orgId: rawOrg, orgSlug: rawOrg, orgName: rawOrg })
            if (!orgId) {
              results.push({ input: rawOrg, ok: false, error: 'Org not found' })
              continue
            }
            const [updated] = await db
              .update(orgs)
              .set({ isEwcPartner: isPartner, ewcPartnerYear: Number.isFinite(partnerYear as number) ? partnerYear : null })
              .where(eq(orgs.id, orgId))
              .returning({ id: orgs.id, name: orgs.name })
            results.push({ input: rawOrg, ok: true, id: updated?.id, name: updated?.name })
          } catch (err) {
            results.push({ input: rawOrg, ok: false, error: err instanceof Error ? err.message : 'Failed' })
          }
        }
        result = {
          updated: results.filter((r) => r.ok).length,
          failed: results.filter((r) => !r.ok).length,
          results,
        }
        break
      }
      case 'set_ewc_season_settings': {
        assertPermission(actor, 'manage_tournaments')
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const seasonYear = Number(args.seasonYear)
        if (!Number.isInteger(seasonYear) || seasonYear < 2020 || seasonYear > 2100) {
          throw new Error('Valid seasonYear (2020-2100) is required')
        }
        const clubChampionshipPrizeUsd = Math.max(0, Math.round(Number(args.clubChampionshipPrizeUsd ?? 0) || 0))
        const clubChampionshipPrizeInr = Math.max(0, Math.round(Number(args.clubChampionshipPrizeInr ?? 0) || 0))
        const note = args.note === null ? null : typeof args.note === 'string' ? args.note.trim() || null : null
        const now = new Date()
        const nowIso = now.toISOString()

        await db
          .insert(ewcSeasonSettings)
          .values({
            seasonYear,
            clubChampionshipPrizeUsd,
            clubChampionshipPrizeInr,
            note,
            updatedByEmail: actor.email,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: ewcSeasonSettings.seasonYear,
            set: {
              clubChampionshipPrizeUsd,
              clubChampionshipPrizeInr,
              note,
              updatedByEmail: actor.email,
              updatedAt: now,
            },
          })

        await db.insert(auditLogs).values({
          actorEmail: actor.email,
          action: 'set_ewc_season_settings',
          entityType: 'ewc_season_settings',
          entityId: String(seasonYear),
          afterData: {
            seasonYear,
            clubChampionshipPrizeUsd,
            clubChampionshipPrizeInr,
            note,
          },
        })

        result = {
          ok: true,
          seasonYear,
          clubChampionshipPrizeUsd,
          clubChampionshipPrizeInr,
          note,
          updatedAt: nowIso,
        }
        break
      }
      case 'validate_tournament':
        result = await validateTournamentData({
          tournamentId: args.tournamentId ? String(args.tournamentId) : undefined,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : undefined,
        })
        break
      case 'get_tournament_full': {
        const rawId = typeof args.tournamentId === 'string' ? args.tournamentId.trim() : ''
        const rawSlug = typeof args.tournamentSlug === 'string' ? args.tournamentSlug.trim() : ''
        let resolvedGameSlug = typeof args.gameSlug === 'string' ? args.gameSlug.trim() : ''
        let resolvedTourneySlug = rawSlug
        if (isDatabaseConfigured() && (rawId || rawSlug)) {
          const db = getDb()
          const [tRow] = await db
            .select({ slug: tournaments.slug, gameId: tournaments.gameId })
            .from(tournaments)
            .where(rawId ? eq(tournaments.id, rawId) : eq(tournaments.slug, rawSlug))
            .limit(1)
          if (!tRow) throw new Error('Tournament not found')
          resolvedTourneySlug = tRow.slug
          if (!resolvedGameSlug) {
            const [gRow] = await db
              .select({ slug: games.slug })
              .from(games)
              .where(eq(games.id, tRow.gameId))
              .limit(1)
            resolvedGameSlug = gRow?.slug ?? ''
          }
        }
        if (!resolvedGameSlug || !resolvedTourneySlug) {
          throw new Error('Pass tournamentId or tournamentSlug (with optional gameSlug).')
        }
        const detail = await getPublicTournamentDetail(resolvedGameSlug, resolvedTourneySlug)
        if (!detail) throw new Error('Tournament not found')
        result = detail
        break
      }
      case 'add_tournament_teams':
        result = await addTournamentTeamsForAi(actor, args)
        break
      case 'record_transfer':
        result = await recordTransferForAi(actor, args)
        break
      case 'list_articles':
        result = await listArticlesForAi({
          status: args.status ? String(args.status) : undefined,
          category: args.category ? String(args.category) : undefined,
          gameSlug: args.gameSlug ? String(args.gameSlug) : undefined,
          limit: args.limit !== undefined ? Number(args.limit) : undefined,
        })
        break
      case 'get_article':
        result = await getArticleForAi(String(args.id ?? ''))
        break
      case 'upsert_article':
        result = await upsertArticleForAi(actor, args)
        break
      case 'record_br_match':
        result = await recordBrMatchForAi(actor, args)
        break
      case 'record_series_match':
        result = await recordSeriesMatchForAi(actor, args)
        break
      case 'recalculate_standings':
        result = await recalculateStandingsForAi(actor, args)
        break
      case 'save_overall_standings':
        result = await saveOverallStandingsForAi(actor, args)
        break
      case 'conclude_tournament':
        result = await concludeTournamentForAi(actor, args)
        break
      case 'update_player_achievements': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const rawPlayer = String(args.playerId ?? '').trim()
        if (!rawPlayer) throw new Error('playerId (UUID or slug) is required')
        const db = getDb()
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawPlayer)
        const [playerRow] = await db
          .select()
          .from(players)
          .where(isUuid ? eq(players.id, rawPlayer) : eq(players.slug, rawPlayer))
          .limit(1)
        if (!playerRow) throw new Error('Player not found')
        assertPermission(actor, 'manage_players', playerRow.gameId)
        const incoming = Array.isArray(args.achievements) ? args.achievements : []
        const cleaned = incoming
          .map((item) => {
            const a = (item ?? {}) as Record<string, unknown>
            const title = String(a.title ?? '').trim()
            if (!title) return null
            return {
              title,
              ...(a.category ? { category: String(a.category).trim() } : {}),
              ...(a.gameSlug ? { gameSlug: String(a.gameSlug).trim() } : {}),
              ...(a.tournamentName ? { tournamentName: String(a.tournamentName).trim() } : {}),
              ...(a.year ? { year: String(a.year).trim() } : {}),
              ...(a.sourceUrl ? { sourceUrl: String(a.sourceUrl).trim() } : {}),
            }
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
        const nextAchievements =
          args.mode === 'append'
            ? [...(playerRow.achievements ?? []), ...cleaned]
            : cleaned
        const [updated] = await db
          .update(players)
          .set({ achievements: nextAchievements })
          .where(eq(players.id, playerRow.id))
          .returning({ id: players.id, ign: players.ign, achievements: players.achievements })
        await db.insert(auditLogs).values({
          actorEmail: actor.email.toLowerCase(),
          action: 'update_player_achievements',
          entityType: 'player',
          entityId: playerRow.id,
          afterData: { count: nextAchievements.length },
          details: { source: 'mcp', ign: playerRow.ign },
        })
        result = updated
        break
      }
      case 'add_lineup_achievement': {
        result = await addLineupAchievement(actor, {
          teamId: String(args.teamId ?? ''),
          gameSlug: args.gameSlug ? String(args.gameSlug) : null,
          title: String(args.title ?? ''),
          category: args.category ? String(args.category) : null,
          placement: typeof args.placement === 'number' ? args.placement : null,
          year: args.year ? String(args.year) : null,
          tournamentId: args.tournamentId ? String(args.tournamentId) : null,
          tournamentSlug: args.tournamentSlug ? String(args.tournamentSlug) : null,
          tournamentName: args.tournamentName ? String(args.tournamentName) : null,
          prizeWonUsd: typeof args.prizeWonUsd === 'number' ? args.prizeWonUsd : null,
          prizeWonInr: typeof args.prizeWonInr === 'number' ? args.prizeWonInr : null,
          sourceUrl: args.sourceUrl ? String(args.sourceUrl) : null,
          playerIds: Array.isArray(args.playerIds)
            ? args.playerIds.map((v) => String(v))
            : null,
        })
        break
      }
      case 'list_matches': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const limit = Math.max(1, Math.min(300, Number(args.limit ?? 100)))
        const tIdArg = typeof args.tournamentId === 'string' ? args.tournamentId.trim() : ''
        const tSlugArg = typeof args.tournamentSlug === 'string' ? args.tournamentSlug.trim() : ''
        const gSlugArg = typeof args.gameSlug === 'string' ? args.gameSlug.trim().toLowerCase() : ''
        const statusArg = typeof args.status === 'string' ? args.status.trim() : ''

        let targetTourneyIds: Set<string> | null = null
        const allT = await db
          .select({ id: tournaments.id, slug: tournaments.slug, name: tournaments.name, gameId: tournaments.gameId })
          .from(tournaments)
        const allG = await db.select({ id: games.id, slug: games.slug }).from(games)
        const tMap = new Map(allT.map((x) => [x.id, x]))
        const gMap = new Map(allG.map((x) => [x.id, x.slug]))

        if (tIdArg) {
          targetTourneyIds = new Set([tIdArg])
        } else if (tSlugArg) {
          targetTourneyIds = new Set(allT.filter((x) => x.slug === tSlugArg).map((x) => x.id))
        } else if (gSlugArg) {
          targetTourneyIds = new Set(allT.filter((x) => gMap.get(x.gameId) === gSlugArg).map((x) => x.id))
        }

        const rawMatches = await db.select().from(matches)
        const filtered = rawMatches
          .filter((m) => {
            if (targetTourneyIds && !targetTourneyIds.has(m.tournamentId)) return false
            if (statusArg && m.status !== statusArg) return false
            return true
          })
          .slice(0, limit)

        const allTeams = await db
          .select({ id: teams.id, name: teams.name, tag: teams.tag })
          .from(teams)
        const tmMap = new Map(allTeams.map((x) => [x.id, x]))

        result = {
          total: filtered.length,
          matches: filtered.map((m) => {
            const tInfo = tMap.get(m.tournamentId)
            const sd = (m.seriesDetails ?? {}) as Record<string, unknown>
            const mapsArr = Array.isArray(sd.maps) ? sd.maps : []
            const hasDraft = mapsArr.some(
              (mp) => mp && typeof mp === 'object' && Boolean((mp as Record<string, unknown>).draft)
            )
            return {
              id: m.id,
              tournamentId: m.tournamentId,
              tournamentSlug: tInfo?.slug ?? null,
              tournamentName: tInfo?.name ?? null,
              gameSlug: tInfo ? gMap.get(tInfo.gameId) ?? null : null,
              title: m.title,
              matchNumber: m.matchNumber,
              mapName: m.mapName,
              status: m.status,
              scheduledAt: m.scheduledAt,
              teamAId: m.teamAId,
              teamAName: m.teamAId ? tmMap.get(m.teamAId)?.name ?? null : null,
              teamBId: m.teamBId,
              teamBName: m.teamBId ? tmMap.get(m.teamBId)?.name ?? null : null,
              teamAScore: m.teamAScore,
              teamBScore: m.teamBScore,
              mapCount: mapsArr.length,
              hasDraft,
              maps: mapsArr,
            }
          }),
        }
        break
      }
      case 'get_tournament_player_stats': {
        const rawId = typeof args.tournamentId === 'string' ? args.tournamentId.trim() : ''
        const rawSlug = typeof args.tournamentSlug === 'string' ? args.tournamentSlug.trim() : ''
        let resolvedGameSlug = typeof args.gameSlug === 'string' ? args.gameSlug.trim() : ''
        let resolvedTourneySlug = rawSlug
        if (isDatabaseConfigured() && (rawId || rawSlug)) {
          const db = getDb()
          const [tRow] = await db
            .select({ slug: tournaments.slug, gameId: tournaments.gameId })
            .from(tournaments)
            .where(rawId ? eq(tournaments.id, rawId) : eq(tournaments.slug, rawSlug))
            .limit(1)
          if (!tRow) throw new Error('Tournament not found')
          resolvedTourneySlug = tRow.slug
          if (!resolvedGameSlug) {
            const [gRow] = await db
              .select({ slug: games.slug })
              .from(games)
              .where(eq(games.id, tRow.gameId))
              .limit(1)
            resolvedGameSlug = gRow?.slug ?? ''
          }
        }
        if (!resolvedGameSlug || !resolvedTourneySlug) {
          throw new Error('Pass tournamentId or tournamentSlug (with optional gameSlug).')
        }
        const detail = await getPublicTournamentDetail(resolvedGameSlug, resolvedTourneySlug)
        if (!detail) throw new Error('Tournament not found')
        result = {
          tournamentId: detail.id,
          tournamentSlug: detail.slug,
          gameSlug: resolvedGameSlug,
          playerCount: detail.playerStats.length,
          playerStats: detail.playerStats,
        }
        break
      }
      case 'list_review_queue': {
      assertPermission(actor, 'review_queue')
      const rows = await listReviewQueue(actor)
      const status = typeof args.status === 'string' ? args.status.toLowerCase() : 'pending'
      const actionFilter = typeof args.action === 'string' ? args.action.toLowerCase() : 'all'
      const entityFilter = typeof args.entityType === 'string' ? args.entityType.toLowerCase() : ''
      const max = Math.min(200, Math.max(1, Number(args.limit) || 50))
      const filtered = rows
        .filter((r) => (status === 'all' ? true : r.status === status))
        .filter((r) => (actionFilter === 'all' ? true : r.action === actionFilter))
        .filter((r) => (entityFilter ? r.entityType.toLowerCase() === entityFilter : true))
        .slice(0, max)
      return { total: filtered.length, items: filtered }
    }
    case 'process_review_item': {
      return processReviewQueueItem(actor, {
        id: String(args.id ?? ''),
        decision: String(args.decision ?? ''),
        ...(args.reviewNote ? { reviewNote: String(args.reviewNote) } : {}),
      })
    }
    case 'list_team_members': {
      assertPermission(actor, 'manage_users')
      const all = await listAdminUsers(actor)
      const allowedSet = new Set(actor.assignedGameIds ?? [])
      const isScopedLead = actor.role === 'game_lead' && !actor.allGamesAccess
      const roleFilter = typeof args.role === 'string' ? args.role.toLowerCase() : ''
      const activeOnly = Boolean(args.activeOnly)
      const items = all
        .filter((m) =>
          isScopedLead
            ? m.id === actor.id ||
              (!m.allGamesAccess && (m.assignedGameIds ?? []).some((gid) => allowedSet.has(gid)))
            : true
        )
        .filter((m) => (roleFilter ? m.role.toLowerCase() === roleFilter : true))
        .filter((m) => (activeOnly ? m.isActive : true))
      return { total: items.length, members: items }
    }
    case 'upsert_team_member': {
      return upsertAdminUser(actor, args)
    }
    case 'get_audit_report': {
      assertPermission(actor, 'view_audit')
      const db = getDb()
      const max = Math.min(200, Math.max(1, Number(args.limit) || 50))
      const actorFilter = typeof args.actorEmail === 'string' ? args.actorEmail.trim().toLowerCase() : ''
      const entityFilter = typeof args.entityType === 'string' ? args.entityType.trim().toLowerCase() : ''
      const actionFilter = typeof args.action === 'string' ? args.action.trim().toLowerCase() : ''
      const conditions = []
      if (actorFilter) conditions.push(eq(auditLogs.actorEmail, actorFilter))
      if (entityFilter) conditions.push(eq(auditLogs.entityType, entityFilter))
      if (actionFilter) conditions.push(eq(auditLogs.action, actionFilter))
      const rows = await db
        .select()
        .from(auditLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(auditLogs.createdAt))
        .limit(max)
      return { total: rows.length, logs: rows }
    }
    case 'send_team_alert': {
      assertPermission(actor, 'send_alerts')
      return sendCmsAlertCampaign(actor, {
        audienceType: String(args.audienceType ?? 'users'),
        targetEmails: Array.isArray(args.targetEmails) ? args.targetEmails.map(String) : [],
        targetRole: typeof args.targetRole === 'string' ? args.targetRole : null,
        severity: typeof args.severity === 'string' ? args.severity : 'info',
        title: String(args.title ?? ''),
        message: String(args.message ?? ''),
        actionUrl: typeof args.actionUrl === 'string' ? args.actionUrl : null,
        actionLabel: typeof args.actionLabel === 'string' ? args.actionLabel : null,
      })
    }
    case 'list_contributors': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const rows = await db
          .select({
            id: adminUsers.id,
            email: adminUsers.email,
            username: adminUsers.displayName,
            publicName: adminUsers.publicName,
            role: adminUsers.role,
            avatarUrl: adminUsers.avatarUrl,
            bannerUrl: adminUsers.bannerUrl,
            bio: adminUsers.bio,
            socials: adminUsers.socials,
            isActive: adminUsers.isActive,
          })
          .from(adminUsers)
        result = { total: rows.length, contributors: rows }
        break
      }
      case 'update_contributor_profile': {
        if (!isDatabaseConfigured()) throw new Error('Database not configured')
        const db = getDb()
        const idArg = typeof args.id === 'string' ? args.id.trim() : ''
        const emailArg = typeof args.email === 'string' ? args.email.trim().toLowerCase() : ''
        const userArg = typeof args.username === 'string' ? args.username.trim().toLowerCase() : ''
        const allUsers = await db.select().from(adminUsers)
        const target = allUsers.find(
          (u) =>
            (idArg && u.id === idArg) ||
            (emailArg && u.email.toLowerCase() === emailArg) ||
            (userArg && u.displayName.toLowerCase() === userArg)
        )
        if (!target) throw new Error('Contributor not found. Pass id, email, or username.')
        const patch: Partial<typeof adminUsers.$inferInsert> = {}
        if (args.publicName !== undefined) {
          patch.publicName =
            typeof args.publicName === 'string' ? args.publicName.trim().slice(0, 80) || null : null
        }
        if (args.bio !== undefined) {
          patch.bio = typeof args.bio === 'string' ? args.bio.trim().slice(0, 400) || null : null
        }
        if (args.avatarUrl !== undefined) {
          patch.avatarUrl = typeof args.avatarUrl === 'string' && args.avatarUrl.trim() ? args.avatarUrl.trim() : null
        }
        if (args.bannerUrl !== undefined) {
          patch.bannerUrl = typeof args.bannerUrl === 'string' && args.bannerUrl.trim() ? args.bannerUrl.trim() : null
        }
        if (args.socials && typeof args.socials === 'object') {
          patch.socials = {
            ...(target.socials ?? {}),
            ...(args.socials as Record<string, string>),
          }
        }
        await db.update(adminUsers).set(patch).where(eq(adminUsers.id, target.id))
        result = {
          ok: true,
          id: target.id,
          username: target.displayName,
          publicName: patch.publicName !== undefined ? patch.publicName : target.publicName,
          avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : target.avatarUrl,
          bannerUrl: patch.bannerUrl !== undefined ? patch.bannerUrl : target.bannerUrl,
          bio: patch.bio !== undefined ? patch.bio : target.bio,
          socials: patch.socials ?? target.socials ?? {},
        }
        break
      }
      case 'list_rankings':
        result = await listRankingsAdmin()
        break
      case 'save_ranking_snapshot':
        result = await saveRankingSnapshotForAi(actor, args)
        break
      case 'upsert_live_stream':
        result = await upsertLiveStreamForAi(actor, args)
        break
      case 'record_creator_viewership': {
        const db = getDb()
        let creatorId = typeof args.creatorId === 'string' && UUID_REGEX.test(args.creatorId.trim())
          ? args.creatorId.trim()
          : null
        if (!creatorId) {
          const hint = String(args.creatorId ?? args.creatorSlug ?? args.creatorName ?? '').trim()
          if (hint) {
            const [cRow] = await db
              .select({ id: orgCreators.id })
              .from(orgCreators)
              .where(
                and(
                  isNull(orgCreators.archivedAt),
                  or(eq(orgCreators.slug, hint.toLowerCase()), ciLike(orgCreators.name, hint))
                )
              )
              .limit(1)
            creatorId = cRow?.id ?? null
          }
        }
        if (!creatorId) {
          throw new Error('Could not resolve creatorId. Pass a valid creator UUID, slug, or name.')
        }
        result = await recordCreatorViewership(actor, { ...args, creatorId })
        break
      }
      case 'record_tournament_earnings': {
        const tournamentId = await resolveTournamentId({
          tournamentId: args.tournamentId as string | undefined,
          tournamentSlug: args.tournamentSlug as string | undefined,
        })
        if (!tournamentId) {
          throw new Error('Could not resolve tournamentId. Pass a valid tournament UUID or tournamentSlug.')
        }
        const resolvedOrgId =
          args.orgId || args.orgSlug || args.orgName
            ? await resolveOrgId({
                orgId: args.orgId as string | undefined,
                orgSlug: args.orgSlug as string | undefined,
                orgName: args.orgName as string | undefined,
              })
            : null
        result = await recordEarningsEntry(actor, {
          ...args,
          tournamentId,
          orgId: resolvedOrgId ?? (typeof args.orgId === 'string' && UUID_REGEX.test(args.orgId) ? args.orgId : null),
        })
        break
      }
      case 'get_homepage_telemetry': {
        const lim = Math.min(20, Math.max(1, Number(args.limit ?? 6) || 6))
        const [topOrgs, liveMatches] = await Promise.all([
          getTopOrgsByEarnings(lim),
          getLiveMatchesGlobal(lim),
        ])
        result = { topOrgsByEarnings: topOrgs, liveMatches }
        break
      }
      case 'sync_creator_stream_telemetry': {
        assertPermission(actor, 'manage_creators')
        result = await syncCreatorStreamTelemetry()
        break
      }
      case 'list_codex':
        result = await listCodexForAi({
          gameSlug: args.gameSlug ? String(args.gameSlug) : undefined,
          gameId: args.gameId ? String(args.gameId) : undefined,
          categoryId: args.categoryId ? String(args.categoryId) : undefined,
          categorySlug: args.categorySlug ? String(args.categorySlug) : undefined,
          query: args.query ? String(args.query) : undefined,
          limit: args.limit !== undefined ? Number(args.limit) : undefined,
          offset: args.offset !== undefined ? Number(args.offset) : undefined,
          includeFull: typeof args.includeFull === 'boolean' ? args.includeFull : undefined,
        })
        break
      case 'get_codex_entry':
        result = await getCodexEntryForAi({
          id: args.id ? String(args.id) : undefined,
          slug: args.slug ? String(args.slug) : undefined,
          gameSlug: args.gameSlug ? String(args.gameSlug) : undefined,
          gameId: args.gameId ? String(args.gameId) : undefined,
        })
        break
      case 'upsert_codex_category':
        result = await upsertCodexCategoryForAi(actor, args)
        break
      case 'upsert_codex_entry':
        result = await upsertCodexEntryForAi(actor, args)
        break
      case 'upsert_game':
        result = await upsertGameForAi(actor, args)
        break
      case 'upsert_tier':
        result = await upsertTierForAi(actor, args)
        break
      case 'upload_image_from_url':
        result = await uploadImageFromUrlForAi(actor, {
          url: String(args.url ?? ''),
          filename: args.filename ? String(args.filename) : undefined,
          folder: args.folder ? String(args.folder) : undefined,
        })
        break
      case 'upload_image_base64':
        result = await uploadImageBase64ForAi(actor, {
          base64: String(args.base64 ?? ''),
          filename: String(args.filename ?? 'upload.webp'),
          folder: args.folder ? String(args.folder) : undefined,
          mimeType: args.mimeType ? String(args.mimeType) : undefined,
        })
        break
      case 'inspect_table_schema':
        result = await inspectTableSchemaForAi({
          tableName: args.tableName ? String(args.tableName) : undefined,
          includeCounts: Boolean(args.includeCounts),
        })
        break
      case 'list_batch_progress':
        result = await listBatchProgressForAi({
          status: args.status ? String(args.status) : undefined,
          entityType: args.entityType ? String(args.entityType) : undefined,
          limit: args.limit !== undefined ? Number(args.limit) : undefined,
        })
        break
      case 'get_batch_progress':
        result = await getBatchProgressForAi(String(args.jobKey ?? ''))
        break
      case 'upsert_batch_progress':
        result = await upsertBatchProgressForAi(actor, args)
        break
      default: {
        const extra = await executeAiExtraMcpTool(actor, name, args)
        if (!extra.handled) {
          throw new Error(`Unknown or disallowed AI tool: ${name}`)
        }
        result = extra.result
      }
    }

    if (isWrite) {
      const resObj =
        result && typeof result === 'object' ? (result as Record<string, unknown>) : null
      const logicalOk = resObj?.ok !== false
      logAiToolCall(actor, name, meta, {
        ok: logicalOk,
        error: !logicalOk && typeof resObj?.error === 'string' ? resObj.error : undefined,
        summary: buildToolSummary(name, args, result),
        entityId:
          typeof resObj?.id === 'string'
            ? resObj.id
            : typeof resObj?.reviewQueueId === 'string'
              ? resObj.reviewQueueId
              : typeof args.id === 'string'
                ? args.id
                : null,
      })
    }

    return result
  } catch (err) {
    if (isWrite) {
      const msg = err instanceof Error ? err.message : 'Tool execution failed'
      logAiToolCall(actor, name, meta, {
        ok: false,
        error: msg,
        summary: buildToolSummary(name, args, null),
        entityId: typeof args.id === 'string' ? args.id : null,
      })
    }
    throw err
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
      '/api/ai/tools/missing-data': {
        get: {
          operationId: 'listMissingData',
          summary: 'List entities missing key fields (realName, bio, photoUrl, logoUrl, bannerUrl, statsSourceUrls, prizePool, viewership, primaryPlatform, peakViewersWeek)',
          parameters: [
            {
              name: 'entityType',
              in: 'query',
              required: true,
              schema: { type: 'string', enum: ['player', 'org', 'creator', 'tournament'] },
            },
            { name: 'gameSlug', in: 'query', schema: { type: 'string' } },
            {
              name: 'missingField',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['realName', 'bio', 'photoUrl', 'logoUrl', 'bannerUrl', 'statsSourceUrls', 'prizePool', 'viewership', 'primaryPlatform', 'peakViewersWeek', 'any'],
              },
            },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0 } },
          ],
          responses: { '200': { description: 'Entities missing requested fields' } },
        },
      },
      '/api/ai/tools/bulk-players': {
        post: {
          operationId: 'bulkUpsertPlayers',
          summary: 'Batch create or update up to 25 players safely',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['players'],
                  properties: {
                    dryRun: { type: 'boolean', description: 'Preview validation results without writing to DB.' },
        players: { type: 'array', items: { type: 'object' }, maxItems: 25 },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Batch upsert results' } },
        },
      },
      '/api/ai/tools/tournament-stages': {
        post: {
          operationId: 'upsertTournamentStage',
          summary: 'Create or update a tournament stage (uses MCP tool upsert_tournament_stage)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: {
                    tournamentId: { type: 'string' },
                    tournamentSlug: { type: 'string' },
                    name: { type: 'string' },
                    stageType: { type: 'string' },
                    sortOrder: { type: 'number' },
                    qualifyCount: { type: 'number' },
                    isActive: { type: 'boolean' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Saved stage or queued for review' } },
        },
      },
      '/api/ai/tools/tournament-teams': {
        post: {
          operationId: 'addTournamentTeams',
          summary: 'Add participating orgs/teams to a tournament (uses MCP tool add_tournament_teams)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    tournamentId: { type: 'string' },
                    tournamentSlug: { type: 'string' },
                    orgNames: { type: 'array', items: { type: 'string' } },
                    orgIds: { type: 'array', items: { type: 'string' } },
                    stageId: { type: 'string' },
                    stageName: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Teams added or queued for review' } },
        },
      },
      '/api/ai/tools/transfers': {
        post: {
          operationId: 'recordTransfer',
          summary: 'Record a player transfer between orgs or to Free Agent (uses MCP tool record_transfer)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    playerId: { type: 'string' },
                    playerIgn: { type: 'string' },
                    gameSlug: { type: 'string' },
                    fromOrgName: { type: 'string' },
                    toOrgName: { type: 'string' },
                    transferType: { type: 'string' },
                    credibility: { type: 'string', enum: ['official', 'confirmed', 'rumor'] },
                    sourceUrl: { type: 'string' },
        sourceUrls: {
          type: 'array',
          description:
            'Multiple concurrent verification sources (e.g. HLTV + Liquipedia + Official + Esports Charts): [{ label, url, kind?: official|liquipedia|hltv|vlr|escharts|other }].',
          items: {
            type: 'object',
            required: ['label', 'url'],
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
              kind: { type: 'string', enum: ['official', 'liquipedia', 'hltv', 'vlr', 'escharts', 'other'] },
            },
          },
        },
                    announcedAt: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Transfer recorded or queued for review' } },
        },
      },
    },
  }
}
