import { eq, ne, asc, desc, isNull, isNotNull, and, inArray, gte, or, sql } from 'drizzle-orm'
import { ciLike, getDb, insertInChunks, isDatabaseConfigured, queryInChunks } from '../db/client'
import { mediaAssets, tournamentTiers, navigationItems, pages } from '../db/schema/cms'
import { defaultUuid } from '../db/schema/helpers'
import {
  games,
  orgs,
  orgAliases,
  teams,
  players,
  rosterTenures,
  transfers,
  orgCreators,
  creatorViewershipSnapshots,
  creatorAudienceMetrics,
  creatorPlatformConnections,
  creatorPlatformOAuthStates,
  type SocialProfiles,
} from '../db/schema/esports'
import {
  tournaments,
  tournamentStages,
  tournamentStandingsOverrides,
  matches,
  matchResultsBr,
  tournamentParticipants,
  playerTournamentStats,
  playerMatchStats,
  earningsLedger,
} from '../db/schema/tournaments'
import { predictionOptions } from '../db/schema/pickem'
import {
  adminUsers,
  auditLogs,
  articles,
  reviewQueue,
  rankingsSnapshots,
  rankingEntries,
  liveStreams,
  pickemPicks,
  contributorApplications,
  communitySubmissions,
} from '../db/schema/editorial'
import { gameCodexEntries } from '../db/schema/codex'
import { dispatchReviewQueueLifecycleNotifications } from './activity-alerts'
import { upsertCodexCategory, upsertCodexEntry } from './codex-ops'
import { normalizeBracketMetadata } from './bracket-metadata'
import {
  assertPermission,
  canAccessGame,
  COORDINATOR_FORBIDDEN_PERMISSIONS,
  COORDINATOR_MANAGED_ROLES,
  GAME_LEAD_FORBIDDEN_PERMISSIONS,
  GAME_LEAD_MANAGED_ROLES,
  hasPermission,
  isGameScopedRole,
  requiresApprovalQueue,
  type AdminActor,
  type AdminRole,
  type CmsPermission,
} from './rbac'
import { scoreBrEntry, computeBrStandings } from './points'
import { isHeadToHeadEngine } from './game-engines'
import { hashAdminPassword, verifyAdminPasswordHash } from './password'
import {
  assertSocialIdentitiesAvailable,
  assertSuperAdmin,
  getSharedSocialIdentities,
  mergeSocialIdentityClaims,
  mergeSocialProfiles,
  reserveSocialIdentityClaims,
  setSocialIdentityClaimsActive,
} from './social-identity'
import {
  createGameSchema,
  createTierSchema,
  createOrgSchema,
  createTeamSchema,
  createPlayerSchema,
  switchPlayerOrgSchema,
  manualTenureSchema,
  endTenureSchema,
  playerTournamentStatSchema,
  createTournamentSchema,
  tournamentPlacementSchema,
  bulkAddTournamentTeamsSchema,
  massSaveTournamentDeskSchema,
  adminUserUpsertSchema,
  createCreatorSchema,
  recordCreatorViewershipSchema,
  recordEarningsEntrySchema,
  archiveEntitySchema,
  removeCreatorFromOrgSchema,
  saveRankingSnapshotSchema,
  upsertLiveStreamSchema,
  upsertNavItemSchema,
  tournamentStageUpsertSchema,
  brMatchSaveSchema,
  seriesMatchSaveSchema,
  saveTournamentFixtureSchema,
  saveOverallStandingsSchema,
  concludeTournamentSchema,
  reviewActionSchema,
  verifyEntitySchema,
  changeOwnPasswordSchema,
  bulkImportOrgsSchema,
  bulkImportPlayersSchema,
  bulkImportCreatorsSchema,
  submitContributorApplicationSchema,
  processContributorApplicationSchema,
  publishArticleDraftSchema,
  publishTournamentDraftSchema,
  isUuid,
  slugify,
} from './validators'

async function writeAudit(params: {
  actor: AdminActor
  action: string
  entityType: string
  entityId?: string | null
  beforeData?: Record<string, unknown> | null
  afterData?: Record<string, unknown> | null
}) {
  const db = getDb()
  await db.insert(auditLogs).values({
    actorId: params.actor.id,
    actorEmail: params.actor.email,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    beforeData: params.beforeData ?? null,
    afterData: params.afterData ?? null,
  })
}

async function queueReviewSubmission(params: {
  actor: AdminActor
  entityType: string
  entityId?: string | null
  action: 'create' | 'update' | 'delete'
  payload: Record<string, unknown>
  sourceUrl?: string | null
  verifiedLockedReason?: boolean
}) {
  const db = getDb()
  const [reviewItem] = await db
    .insert(reviewQueue)
    .values({
      submittedById: params.actor.id,
      submittedByEmail: params.actor.email,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      action: params.action,
      payload: params.payload,
      sourceUrl: params.sourceUrl ?? null,
      status: 'pending',
    })
    .returning()

  await writeAudit({
    actor: params.actor,
    action: `submit_${params.entityType}_review`,
    entityType: 'review_queue',
    entityId: reviewItem.id,
    afterData: {
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      action: params.action,
      sourceUrl: params.sourceUrl ?? null,
      payload: params.payload,
    },
  })

  await dispatchReviewQueueLifecycleNotifications({
    event: 'submitted',
    reviewItem,
    actorEmail: params.actor.email,
  }).catch(() => {})

  const message = params.verifiedLockedReason
    ? `Verified ${params.entityType} — requires lock_verified permission, so it was sent to the Review Queue for Lead Approval.`
    : `${params.entityType} submitted to Review Queue for Lead Approval.`

  return {
    queued: true as const,
    reviewItem,
    ...(params.verifiedLockedReason ? { reason: 'verified_requires_lock_permission' as const } : {}),
    message,
  }
}

const actorCache = new Map<string, { actor: AdminActor; expiresAt: number }>()
const ACTOR_CACHE_TTL_MS = 30_000

export async function resolveAdminActorByEmail(
  email: string
): Promise<AdminActor> {
  const cleanEmail = email.trim().toLowerCase()
  const cached = actorCache.get(cleanEmail)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.actor
  }
  const ownerEmail = (
    process.env.CMS_SUPER_ADMIN_EMAIL ?? 'admin@esportstalks.in'
  )
    .trim()
    .toLowerCase()

  if (!isDatabaseConfigured()) {
    return {
      id: null,
      email: cleanEmail,
      displayName: cleanEmail.split('@')[0] || 'Super Admin',
      role: 'super_admin',
      assignedGameIds: [],
      allGamesAccess: true,
      customPermissions: [],
      revokedPermissions: [],
      canPublishDirectly: true,
    }
  }

  const db = getDb()
  const [found] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, cleanEmail))
    .limit(1)

  if (found) {
    if (!found.isActive) {
      throw new Error('This admin account has been deactivated.')
    }
    const actor: AdminActor = {
      id: found.id,
      email: found.email,
      displayName: found.displayName,
      role: found.role as AdminRole,
      assignedGameIds: found.assignedGameIds ?? [],
      allGamesAccess: found.allGamesAccess ?? false,
      customPermissions: (found.customPermissions ?? []) as CmsPermission[],
      revokedPermissions: (found.revokedPermissions ?? []) as CmsPermission[],
      canPublishDirectly: found.canPublishDirectly,
      requireApproval:
        Boolean(found.requireApproval) || found.role === 'contributor',
    }
    actorCache.set(cleanEmail, {
      actor,
      expiresAt: Date.now() + ACTOR_CACHE_TTL_MS,
    })
    return actor
  }

  // Bootstrap owner super_admin on first login if table has no super_admin yet
  if (cleanEmail === ownerEmail) {
    const [inserted] = await db
      .insert(adminUsers)
      .values({
        email: cleanEmail,
        displayName: 'Founder (Super Admin)',
        role: 'super_admin',
        assignedGameIds: [],
        allGamesAccess: true,
        customPermissions: [],
        revokedPermissions: [],
        canPublishDirectly: true,
        isActive: true,
      })
      .onConflictDoNothing()
      .returning()

    if (inserted) {
      return {
        id: inserted.id,
        email: inserted.email,
        displayName: inserted.displayName,
        role: 'super_admin',
        assignedGameIds: [],
        allGamesAccess: true,
        customPermissions: [],
        revokedPermissions: [],
        canPublishDirectly: true,
      }
    }
  }

  throw new Error(
    `No active CMS team account found for ${cleanEmail}. Ask Super Admin to invite you in Team & Roles.`
  )
}

export async function authenticateAdminUser(
  email: string,
  password: string,
  verifyFallbackEnvPassword: (pw: string) => boolean
): Promise<AdminActor> {
  const cleanEmail = email.trim().toLowerCase()
  const ownerEmail = (
    process.env.CMS_SUPER_ADMIN_EMAIL ?? 'admin@esportstalks.in'
  )
    .trim()
    .toLowerCase()

  if (!isDatabaseConfigured()) {
    if (!verifyFallbackEnvPassword(password)) {
      throw new Error('Invalid admin password')
    }
    return resolveAdminActorByEmail(cleanEmail)
  }

  const db = getDb()
  const [found] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, cleanEmail))
    .limit(1)

  if (found) {
    if (!found.isActive) {
      throw new Error('This admin account has been deactivated.')
    }
    const valid = found.passwordHash
      ? verifyAdminPasswordHash(password, found.passwordHash)
      : verifyFallbackEnvPassword(password)
    if (!valid) {
      throw new Error('Invalid email or password')
    }
    await db
      .update(adminUsers)
      .set({ lastLoginAt: new Date() })
      .where(eq(adminUsers.id, found.id))
    actorCache.delete(cleanEmail)
    return resolveAdminActorByEmail(cleanEmail)
  }

  if (cleanEmail === ownerEmail) {
    if (!verifyFallbackEnvPassword(password)) {
      throw new Error('Invalid admin password')
    }
    return resolveAdminActorByEmail(cleanEmail)
  }

  throw new Error(
    `No active CMS team account found for ${cleanEmail}. Ask Super Admin to create your account in Team & Roles.`
  )
}

export async function listGamesAll() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [gRows, tCounts, pCounts, trCounts] = await Promise.all([
    db.select().from(games).orderBy(asc(games.sortOrder), asc(games.name)),
    db
      .select({ gameId: teams.gameId, n: sql<number>`count(*)` })
      .from(teams)
      .where(isNull(teams.archivedAt))
      .groupBy(teams.gameId),
    db
      .select({ gameId: players.gameId, n: sql<number>`count(*)` })
      .from(players)
      .where(isNull(players.archivedAt))
      .groupBy(players.gameId),
    db
      .select({ gameId: tournaments.gameId, n: sql<number>`count(*)` })
      .from(tournaments)
      .where(isNull(tournaments.archivedAt))
      .groupBy(tournaments.gameId),
  ])
  const teamCountMap = new Map(tCounts.map((r) => [r.gameId, Number(r.n ?? 0)]))
  const playerCountMap = new Map(pCounts.map((r) => [r.gameId, Number(r.n ?? 0)]))
  const tourneyCountMap = new Map(trCounts.map((r) => [r.gameId, Number(r.n ?? 0)]))
  return gRows.map((g) => ({
    ...g,
    teamCount: teamCountMap.get(g.id) ?? 0,
    playerCount: playerCountMap.get(g.id) ?? 0,
    tournamentCount: tourneyCountMap.get(g.id) ?? 0,
  }))
}

export async function upsertGame(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_games')
  const input = createGameSchema.parse(rawInput)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.shortName || input.name)

  let existingVerified = false
  if (input.id) {
    const [existingRow] = await db
      .select({ isVerified: games.isVerified })
      .from(games)
      .where(eq(games.id, input.id))
      .limit(1)
    existingVerified = Boolean(existingRow?.isVerified)
  }

  if (
    requiresApprovalQueue(actor) ||
    (existingVerified && !hasPermission(actor, 'lock_verified'))
  ) {
    return queueReviewSubmission({
      actor,
      entityType: 'game',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      verifiedLockedReason: !requiresApprovalQueue(actor) && existingVerified,
    })
  }

  const values = {
    slug: cleanSlug,
    name: input.name,
    shortName: input.shortName,
    description: input.description ?? null,
    engineType: input.engineType,
    platformType: input.platformType,
    regionFocus: input.regionFocus,
    accentColor: input.accentColor,
    logoUrl: input.logoUrl ?? null,
    bannerUrl: input.bannerUrl ?? null,
    galleryUrls: input.galleryUrls,
    transitionAnimation: input.transitionAnimation,
    transitionVideoUrl: input.transitionVideoUrl ?? null,
    transitionDurationMs: input.transitionDurationMs,
    videoUrls: input.videoUrls,
    rolesSchema: input.rolesSchema,
    mapPool: input.mapPool,
    defaultScoringRules: {
      elimPoints: input.elimPoints,
      placementPoints: input.placementPoints,
    },
    isActive: input.isActive,
    updatedByEmail: actor.email,
  }

  let saved
  if (input.id) {
    const [updated] = await db
      .update(games)
      .set(values)
      .where(eq(games.id, input.id))
      .returning()
    saved = updated
  } else {
    const [inserted] = await db
      .insert(games)
      .values({ ...values, createdByEmail: actor.email })
      .onConflictDoUpdate({
        target: games.slug,
        set: values,
      })
      .returning()
    saved = inserted
  }

  await writeAudit({
    actor,
    action: input.id ? 'update_game' : 'create_game',
    entityType: 'game',
    entityId: saved?.id,
    afterData: values,
  })
  return saved
}

export async function listTournamentTiers() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  return db
    .select()
    .from(tournamentTiers)
    .orderBy(asc(tournamentTiers.sortOrder), asc(tournamentTiers.name))
}

export async function upsertTournamentTier(
  actor: AdminActor,
  rawInput: unknown
) {
  assertPermission(actor, 'manage_tiers')
  const input = createTierSchema.parse(rawInput)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name)
  const values = {
    slug: cleanSlug,
    name: input.name,
    shortLabel: input.shortLabel,
    description: input.description ?? null,
    badgeColor: input.badgeColor,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
  }

  const [saved] = input.id
    ? await db
        .update(tournamentTiers)
        .set(values)
        .where(eq(tournamentTiers.id, input.id))
        .returning()
    : await db
        .insert(tournamentTiers)
        .values(values)
        .onConflictDoUpdate({ target: tournamentTiers.slug, set: values })
        .returning()

  await writeAudit({
    actor,
    action: input.id ? 'update_tier' : 'create_tier',
    entityType: 'tournament_tier',
    entityId: saved?.id,
    afterData: values,
  })
  return saved
}

export async function listOrgsWithDetails() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [orgRows, aliasRows, teamRows, playerRows, creatorRows, gameRows] =
    await Promise.all([
      db
        .select()
        .from(orgs)
        .where(isNull(orgs.archivedAt))
        .orderBy(asc(orgs.name)),
      db.select().from(orgAliases),
      db.select().from(teams).where(isNull(teams.archivedAt)),
      db
        .select({
          id: players.id,
          currentOrgId: players.currentOrgId,
          currentTeamId: players.currentTeamId,
        })
        .from(players)
        .where(isNull(players.archivedAt)),
      db
        .select({
          id: orgCreators.id,
          orgId: orgCreators.orgId,
        })
        .from(orgCreators)
        .where(isNull(orgCreators.archivedAt)),
      db
        .select({
          id: games.id,
          shortName: games.shortName,
          slug: games.slug,
        })
        .from(games),
    ])

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const aliasesByOrg = new Map<string, (typeof aliasRows)[number][]>()
  for (const a of aliasRows) {
    const arr = aliasesByOrg.get(a.orgId)
    if (arr) arr.push(a)
    else aliasesByOrg.set(a.orgId, [a])
  }

  const teamsByOrg = new Map<
    string,
    Array<(typeof teamRows)[number] & { gameName: string; gameSlug: string }>
  >()
  const teamToOrg = new Map<string, string>()
  for (const t of teamRows) {
    if (!t.orgId) continue
    teamToOrg.set(t.id, t.orgId)
    const mapped = {
      ...t,
      gameName: gameMap.get(t.gameId)?.shortName ?? 'Game',
      gameSlug: gameMap.get(t.gameId)?.slug ?? '',
    }
    const arr = teamsByOrg.get(t.orgId)
    if (arr) arr.push(mapped)
    else teamsByOrg.set(t.orgId, [mapped])
  }

  const playerCountByOrg = new Map<string, Set<string>>()
  for (const p of playerRows) {
    const orgId = p.currentOrgId || (p.currentTeamId ? teamToOrg.get(p.currentTeamId) : undefined)
    if (p.currentOrgId) {
      let s = playerCountByOrg.get(p.currentOrgId)
      if (!s) {
        s = new Set()
        playerCountByOrg.set(p.currentOrgId, s)
      }
      s.add(p.id)
    }
    if (orgId && orgId !== p.currentOrgId) {
      let s = playerCountByOrg.get(orgId)
      if (!s) {
        s = new Set()
        playerCountByOrg.set(orgId, s)
      }
      s.add(p.id)
    }
  }

  const creatorCountByOrg = new Map<string, number>()
  for (const c of creatorRows) {
    if (!c.orgId) continue
    creatorCountByOrg.set(c.orgId, (creatorCountByOrg.get(c.orgId) ?? 0) + 1)
  }

  return orgRows.map((o) => ({
    ...o,
    aliases: aliasesByOrg.get(o.id) ?? [],
    teams: teamsByOrg.get(o.id) ?? [],
    playerCount: playerCountByOrg.get(o.id)?.size ?? 0,
    creatorCount: creatorCountByOrg.get(o.id) ?? 0,
  }))
}

export async function getOrgById(orgIdOrSlug: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const key = orgIdOrSlug.trim()
  if (!key) return null

  const [org] = isUuid(key)
    ? await db.select().from(orgs).where(eq(orgs.id, key)).limit(1)
    : await db
        .select()
        .from(orgs)
        .where(
          or(
            eq(orgs.slug, key.toLowerCase()),
            ciLike(orgs.shortCode, key)
          )
        )
        .limit(1)
  if (!org) return null

  const [aliases, orgTeams, directOrgPlayers, openTenures, allOrgs, creatorRows, gameRows] =
    await Promise.all([
      db.select().from(orgAliases).where(eq(orgAliases.orgId, org.id)),
      db
        .select()
        .from(teams)
        .where(and(eq(teams.orgId, org.id), isNull(teams.archivedAt)))
        .orderBy(asc(teams.name)),
      db
        .select()
        .from(players)
        .where(and(eq(players.currentOrgId, org.id), isNull(players.archivedAt)))
        .orderBy(asc(players.ign)),
      db
        .select()
        .from(rosterTenures)
        .where(and(eq(rosterTenures.isCurrent, true), isNull(rosterTenures.leftAt))),
      db.select().from(orgs),
      db
        .select()
        .from(orgCreators)
        .where(and(eq(orgCreators.orgId, org.id), isNull(orgCreators.archivedAt)))
        .orderBy(asc(orgCreators.name)),
      db.select().from(games),
    ])

  const orgTeamIds = new Set(orgTeams.map((t) => t.id))
  const openTenuresForThisOrg = openTenures.filter(
    (tn) => tn.orgId === org.id || (tn.teamId && orgTeamIds.has(tn.teamId))
  )
  const extraTenurePlayerIds = Array.from(
    new Set(
      openTenuresForThisOrg
        .map((tn) => tn.playerId)
        .filter((pid) => !directOrgPlayers.some((p) => p.id === pid))
    )
  )
  const extraTenurePlayers = await queryInChunks(extraTenurePlayerIds, (chunk) =>
    db
      .select()
      .from(players)
      .where(and(inArray(players.id, chunk), isNull(players.archivedAt)))
  )

  const combinedPlayers = [...directOrgPlayers, ...extraTenurePlayers].sort((a, b) =>
    a.ign.localeCompare(b.ign)
  )
  const allOrgMap = new Map(allOrgs.map((o) => [o.id, o]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  return {
    ...org,
    aliases,
    teams: orgTeams.map((t) => ({
      ...t,
      gameName: gameMap.get(t.gameId)?.shortName ?? 'Game',
      gameSlug: gameMap.get(t.gameId)?.slug ?? '',
    })),
    players: combinedPlayers.map((p) => {
      const tenureHere = openTenuresForThisOrg.find((tn) => tn.playerId === p.id)
      const activeOtherOrg =
        p.currentOrgId && p.currentOrgId !== org.id
          ? allOrgMap.get(p.currentOrgId) ?? null
          : null
      return {
        ...p,
        gameName: gameMap.get(p.gameId)?.shortName ?? 'Game',
        gameSlug: gameMap.get(p.gameId)?.slug ?? '',
        tenureType: tenureHere?.tenureType ?? 'permanent',
        rosterStatus: tenureHere?.rosterStatus ?? (p.status === 'benched' ? 'benched' : 'active'),
        playingAtOrgShortCode: activeOtherOrg?.shortCode ?? null,
        playingAtOrgName: activeOtherOrg?.name ?? null,
      }
    }),
    creators: creatorRows.map((c) => ({
      ...c,
      gameName: c.primaryGameId
        ? (gameMap.get(c.primaryGameId)?.shortName ?? 'General')
        : 'All / IRL',
    })),
  }
}

async function ensureOrgDivisionForGame(
  db: ReturnType<typeof getDb>,
  org: { id: string; slug: string; name: string; shortCode: string; region: string },
  gameId: string,
  regionOverride?: string | null
) {
  const cleanRegion = (regionOverride || org.region || 'IN').trim().toUpperCase()
  const existingOrgGameTeams = await db
    .select()
    .from(teams)
    .where(
      and(
        eq(teams.orgId, org.id),
        eq(teams.gameId, gameId),
        isNull(teams.archivedAt)
      )
    )

  const exactRegionMatch = existingOrgGameTeams.find(
    (t) => t.region.trim().toUpperCase() === cleanRegion
  )
  if (exactRegionMatch) {
    return { team: exactRegionMatch, created: false }
  }

  const [gameRow] = await db
    .select({ shortName: games.shortName })
    .from(games)
    .where(eq(games.id, gameId))
    .limit(1)

  const gameLabel = gameRow?.shortName ?? 'team'
  const isAdditionalRegion = existingOrgGameTeams.length > 0
  const baseSlug = slugify(
    isAdditionalRegion
      ? `${org.slug}-${gameLabel}-${cleanRegion}`
      : `${org.slug}-${gameLabel}`
  )
  const [slugCollision] = await db
    .select({ id: teams.id })
    .from(teams)
    .where(eq(teams.slug, baseSlug))
    .limit(1)
  const finalSlug = slugCollision
    ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
    : baseSlug

  const [created] = await db
    .insert(teams)
    .values({
      orgId: org.id,
      gameId,
      slug: finalSlug,
      name: isAdditionalRegion ? `${org.name} ${cleanRegion}` : org.name,
      tag: org.shortCode.toUpperCase(),
      region: cleanRegion,
      status: 'active',
    })
    .returning()

  return { team: created, created: true }
}

export async function syncOrgDivisions(
  actor: AdminActor,
  rawInput: { orgId: string; gameIds?: string[]; region?: string | null }
) {
  assertPermission(actor, 'manage_teams')
  const db = getDb()
  const [org] = await db
    .select()
    .from(orgs)
    .where(eq(orgs.id, rawInput.orgId))
    .limit(1)
  if (!org) throw new Error('Organization not found')

  let targetGameIds = (rawInput.gameIds ?? []).filter(Boolean)
  if (targetGameIds.length === 0) {
    const orgPlayers = await db
      .select({ id: players.id, gameId: players.gameId, currentTeamId: players.currentTeamId })
      .from(players)
      .where(and(eq(players.currentOrgId, org.id), isNull(players.archivedAt)))
    targetGameIds = Array.from(new Set(orgPlayers.map((p) => p.gameId)))
  }

  let createdCount = 0
  const syncedTeams: (typeof teams.$inferSelect)[] = []
  for (const gId of targetGameIds) {
    const res = await ensureOrgDivisionForGame(db, org, gId, rawInput.region)
    if (res.created) createdCount++
    if (res.team) {
      syncedTeams.push(res.team)
      await db
        .update(players)
        .set({ currentTeamId: res.team.id })
        .where(
          and(
            eq(players.currentOrgId, org.id),
            eq(players.gameId, gId),
            isNull(players.currentTeamId)
          )
        )
    }
  }

  await writeAudit({
    actor,
    action: 'sync_org_divisions',
    entityType: 'org',
    entityId: org.id,
    afterData: { gameIds: targetGameIds, createdCount, region: rawInput.region ?? org.region },
  })

  return { ok: true, createdCount, teams: syncedTeams }
}

export async function upsertOrg(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_orgs')
  const input = createOrgSchema.parse(rawInput)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name)
  if (!cleanSlug) {
    throw new Error('Organization slug is invalid')
  }

  const [slugOwner] = await db
    .select({ id: orgs.id, isVerified: orgs.isVerified })
    .from(orgs)
    .where(eq(orgs.slug, cleanSlug))
    .limit(1)
  const targetId = input.id ?? slugOwner?.id ?? null
  let existingVerified = false
  if (targetId) {
    const [existingRow] = await db
      .select({ isVerified: orgs.isVerified })
      .from(orgs)
      .where(eq(orgs.id, targetId))
      .limit(1)
    existingVerified = Boolean(existingRow?.isVerified)

    if (slugOwner && slugOwner.id !== targetId) {
      throw new Error(`Slug "${cleanSlug}" is already used by another organization.`)
    }
  }

  const socialWarnings = await assertSocialIdentitiesAvailable(
    'org',
    targetId,
    input.socials
  )
  if (
    requiresApprovalQueue(actor) ||
    (existingVerified && !hasPermission(actor, 'lock_verified'))
  ) {
    return queueReviewSubmission({
      actor,
      entityType: 'org',
      entityId: targetId,
      action: targetId ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.websiteUrl ?? null,
      verifiedLockedReason: !requiresApprovalQueue(actor) && existingVerified,
    })
  }

  const values = {
    slug: cleanSlug,
    name: input.name,
    shortCode: input.shortCode.toUpperCase(),
    region: input.region.trim().toUpperCase(),
    country: input.country,
    foundedYear: input.foundedYear ?? null,
    disbandedYear: input.disbandedYear ?? null,
    headquarters: input.headquarters ?? null,
    ceo: input.ceo ?? null,
    founders: input.founders,
    sponsors: input.sponsors,
    logoUrl: input.logoUrl ?? null,
    bannerUrl: input.bannerUrl ?? null,
    galleryUrls: input.galleryUrls,
    websiteUrl: input.websiteUrl ?? null,
    bio: input.bio ?? null,
    socials: input.socials,
    status: input.status,
    updatedByEmail: actor.email,
  }

  const savedId = targetId ?? defaultUuid()
  const claimReservation = await reserveSocialIdentityClaims(
    'org',
    savedId,
    input.socials
  )
  let saved: typeof orgs.$inferSelect | undefined
  try {
    const [row] = targetId
      ? await db
          .update(orgs)
          .set(values)
          .where(eq(orgs.id, targetId))
          .returning()
      : await db
          .insert(orgs)
          .values({ ...values, id: savedId, createdByEmail: actor.email })
          .returning()
    saved = row
  } catch (error) {
    await claimReservation.rollback()
    throw error
  }
  await claimReservation.commit()

  if (saved && input.aliases.length > 0) {
    await db.delete(orgAliases).where(eq(orgAliases.orgId, saved.id))
    await insertInChunks(
      input.aliases.map((aliasName) => ({
        orgId: saved.id,
        aliasName,
      })),
      (chunk) => db.insert(orgAliases).values(chunk),
      3
    )
  }

  if (saved && input.gameIds.length > 0) {
    for (const gId of input.gameIds) {
      await ensureOrgDivisionForGame(db, saved, gId, values.region)
    }
  }

  await writeAudit({
    actor,
    action: input.id ? 'update_org' : 'create_org',
    entityType: 'org',
    entityId: saved?.id,
    afterData: { ...values, aliases: input.aliases },
  })
  return saved
    ? { ...saved, socialIdentityWarnings: socialWarnings }
    : saved
}

export async function deleteTeam(actor: AdminActor, teamId: string) {
  const db = getDb()
  const [existing] = await db
    .select()
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1)
  if (!existing) throw new Error('Team not found')

  if (!hasPermission(actor, 'hard_delete')) {
    if (!hasPermission(actor, 'archive_entity')) {
      assertPermission(actor, 'hard_delete')
    }
    assertPermission(actor, 'manage_teams', existing.gameId)
    const archivedAt = new Date()
    await db
      .update(teams)
      .set({ archivedAt })
      .where(eq(teams.id, teamId))
    await writeAudit({
      actor,
      action: 'archive_team',
      entityType: 'team',
      entityId: teamId,
      beforeData: { name: existing.name, tag: existing.tag, gameId: existing.gameId },
      afterData: { archivedAt: archivedAt.toISOString(), softDeleted: true },
    })
    return {
      ok: true,
      id: teamId,
      softDeleted: true,
      archivedAt,
      message: 'Team soft-deleted (archived). Super Admin can restore or permanently delete it.',
    }
  }
  assertPermission(actor, 'manage_teams', existing.gameId)
  await db.delete(teams).where(eq(teams.id, teamId))

  await writeAudit({
    actor,
    action: 'delete_team',
    entityType: 'team',
    entityId: teamId,
    beforeData: { name: existing.name, tag: existing.tag, gameId: existing.gameId },
  })
  return { ok: true, id: teamId }
}

export async function upsertTeam(actor: AdminActor, rawInput: unknown) {
  const input = createTeamSchema.parse(rawInput)
  assertPermission(actor, 'manage_teams', input.gameId)
  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'team',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
    })
  }
  const db = getDb()
  const cleanRegion = input.region.trim().toUpperCase()
  const baseSlug = slugify(input.slug || `${input.name}-${input.tag}`)

  if (!input.id && input.orgId) {
    const existingOrgGameTeams = await db
      .select()
      .from(teams)
      .where(
        and(
          eq(teams.orgId, input.orgId),
          eq(teams.gameId, input.gameId),
          isNull(teams.archivedAt)
        )
      )
    const sameRegion = existingOrgGameTeams.find(
      (t) => t.region.trim().toUpperCase() === cleanRegion
    )
    if (sameRegion) {
      throw new Error(
        `A roster for this game in region "${cleanRegion}" already exists under this organization.`
      )
    }
  }

  const regionalSlug =
    input.id || !input.orgId
      ? baseSlug
      : slugify(input.slug || `${input.name}-${input.tag}-${cleanRegion}`)
  const [slugExists] = !input.id
    ? await db.select({ id: teams.id }).from(teams).where(eq(teams.slug, regionalSlug)).limit(1)
    : [undefined]
  const cleanSlug =
    slugExists && !input.id
      ? `${regionalSlug}-${Math.random().toString(36).slice(2, 6)}`
      : regionalSlug

  const values = {
    orgId: input.orgId ?? null,
    gameId: input.gameId,
    slug: cleanSlug,
    name: input.name,
    tag: input.tag.toUpperCase(),
    region: cleanRegion,
    logoUrl: input.logoUrl ?? null,
    galleryUrls: input.galleryUrls,
    status: input.status,
    powerRating: input.powerRating,
    totalEarningsInr: input.totalEarningsInr,
    bio: input.bio ?? null,
  }

  const [saved] = input.id
    ? await db
        .update(teams)
        .set(values)
        .where(eq(teams.id, input.id))
        .returning()
    : await db.insert(teams).values(values).returning()

  await writeAudit({
    actor,
    action: input.id ? 'update_team' : 'create_team',
    entityType: 'team',
    entityId: saved?.id,
    afterData: values,
  })
  return saved
}

export async function recalculatePlayerStats(playerId: string) {
  const db = getDb()
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1)
  if (!player) return null

  const [tStats, mStats] = await Promise.all([
    db
      .select({
        tournamentId: playerTournamentStats.tournamentId,
        elims: playerTournamentStats.elims,
        matchesPlayed: playerTournamentStats.matchesPlayed,
      })
      .from(playerTournamentStats)
      .innerJoin(tournaments, eq(playerTournamentStats.tournamentId, tournaments.id))
      .where(
        and(
          eq(playerTournamentStats.playerId, playerId),
          isNull(tournaments.archivedAt),
          ne(tournaments.status, 'draft')
        )
      ),
    db
      .select({
        matchId: playerMatchStats.matchId,
        elims: playerMatchStats.elims,
      })
      .from(playerMatchStats)
      .innerJoin(matches, eq(playerMatchStats.matchId, matches.id))
      .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
      .where(
        and(
          eq(playerMatchStats.playerId, playerId),
          isNull(tournaments.archivedAt),
          ne(tournaments.status, 'draft')
        )
      ),
  ])

  const matchIds = Array.from(new Set(mStats.map((m) => m.matchId)))
  const matchRows = await queryInChunks(matchIds, (chunk) =>
    db
      .select({ id: matches.id, tournamentId: matches.tournamentId })
      .from(matches)
      .where(inArray(matches.id, chunk))
  )
  const matchToTournament = new Map(matchRows.map((m) => [m.id, m.tournamentId]))

  const tournamentsWithManualSummary = new Set(tStats.map((s) => s.tournamentId))

  const trackedTournamentElims = tStats.reduce((s, r) => s + r.elims, 0)
  const trackedTournamentMatches = tStats.reduce(
    (s, r) => s + r.matchesPlayed,
    0
  )

  let unrolledMatchElims = 0
  let unrolledMatchCount = 0
  for (const ms of mStats) {
    const tid = matchToTournament.get(ms.matchId)
    if (tid && tournamentsWithManualSummary.has(tid)) {
      continue
    }
    unrolledMatchElims += ms.elims
    unrolledMatchCount += 1
  }

  const trackedElims = trackedTournamentElims + unrolledMatchElims
  const trackedMatches = trackedTournamentMatches + unrolledMatchCount

  const totalElims =
    player.statsMode === 'tracked_only'
      ? trackedElims
      : player.statsMode === 'manual_override'
        ? player.baselineElims
        : player.baselineElims + trackedElims

  const matchesPlayed =
    player.statsMode === 'tracked_only'
      ? trackedMatches
      : player.statsMode === 'manual_override'
        ? player.baselineMatches
        : player.baselineMatches + trackedMatches

  const [updated] = await db
    .update(players)
    .set({ totalElims, matchesPlayed })
    .where(eq(players.id, playerId))
    .returning()

  return updated
}

export async function listPlayersFull() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [pRows, gRows, oRows, tRows, openTenures] = await Promise.all([
    db
      .select()
      .from(players)
      .where(isNull(players.archivedAt))
      .orderBy(desc(players.totalElims), asc(players.ign)),
    db
      .select({
        id: games.id,
        shortName: games.shortName,
        slug: games.slug,
      })
      .from(games),
    db
      .select({
        id: orgs.id,
        name: orgs.name,
        shortCode: orgs.shortCode,
        logoUrl: orgs.logoUrl,
        slug: orgs.slug,
      })
      .from(orgs),
    db
      .select({
        id: teams.id,
        orgId: teams.orgId,
        name: teams.name,
        tag: teams.tag,
        logoUrl: teams.logoUrl,
      })
      .from(teams),
    db
      .select()
      .from(rosterTenures)
      .where(and(eq(rosterTenures.isCurrent, true), isNull(rosterTenures.leftAt))),
  ])

  const gameMap = new Map(gRows.map((g) => [g.id, g]))
  const orgMap = new Map(oRows.map((o) => [o.id, o]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))
  const openTenuresByPlayer = new Map<string, (typeof openTenures)[number][]>()
  for (const tn of openTenures) {
    const arr = openTenuresByPlayer.get(tn.playerId) ?? []
    arr.push(tn)
    openTenuresByPlayer.set(tn.playerId, arr)
  }

  return pRows.map((p) => {
    const g = gameMap.get(p.gameId)
    const t = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const o = p.currentOrgId
      ? orgMap.get(p.currentOrgId)
      : t?.orgId
        ? orgMap.get(t.orgId)
        : undefined
    const playerOpen = openTenuresByPlayer.get(p.id) ?? []
    const activeTenures = playerOpen
      .map((tn) => {
        const tnTeam = tn.teamId ? teamMap.get(tn.teamId) : undefined
        const tnOrg = tn.orgId
          ? orgMap.get(tn.orgId)
          : tnTeam?.orgId
            ? orgMap.get(tnTeam.orgId)
            : undefined
        return {
          id: tn.id,
          orgId: tnOrg?.id ?? tn.orgId ?? null,
          orgName: tnOrg?.name ?? tn.orgNameSnapshot,
          orgShortCode: tnOrg?.shortCode ?? tnTeam?.tag ?? null,
          orgLogoUrl: tnOrg?.logoUrl ?? tnTeam?.logoUrl ?? null,
          orgSlug: tnOrg?.slug ?? null,
          tenureType: tn.tenureType,
          rosterStatus: tn.rosterStatus,
        }
      })
      .sort((a, b) => (a.rosterStatus === 'active' ? -1 : b.rosterStatus === 'active' ? 1 : 0))

    return {
      ...p,
      gameName: g?.shortName ?? 'Game',
      gameSlug: g?.slug ?? '',
      orgName: o?.name ?? null,
      orgShortCode: o?.shortCode ?? null,
      orgLogoUrl: o?.logoUrl ?? null,
      orgSlug: o?.slug ?? null,
      teamName: t?.name ?? null,
      teamTag: t?.tag ?? null,
      activeTenures,
    }
  })
}

export async function getPlayerFullById(playerId: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1)
  if (!player) return null

  const [gameRows, orgRows, teamRows, tenures, tStats, tournamentRows] =
    await Promise.all([
      db.select().from(games),
      db.select().from(orgs),
      db.select().from(teams),
      db
        .select()
        .from(rosterTenures)
        .where(eq(rosterTenures.playerId, player.id))
        .orderBy(desc(rosterTenures.isCurrent), desc(rosterTenures.joinedAt)),
      db
        .select()
        .from(playerTournamentStats)
        .where(eq(playerTournamentStats.playerId, player.id))
        .orderBy(desc(playerTournamentStats.createdAt)),
      db.select().from(tournaments),
    ])

  const game = gameRows.find((g) => g.id === player.gameId) ?? null
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const tourneyMap = new Map(tournamentRows.map((tr) => [tr.id, tr]))

  const mappedTenures = tenures.map((tn) => {
    const tnTeam = tn.teamId ? teamMap.get(tn.teamId) : undefined
    const tnOrg = tn.orgId
      ? orgMap.get(tn.orgId)
      : tnTeam?.orgId
        ? orgMap.get(tnTeam.orgId)
        : undefined
    return {
      ...tn,
      orgName:
        tn.orgNameSnapshot ||
        tnOrg?.name ||
        tnTeam?.name ||
        'Unknown Org',
      orgShortCode: tnOrg?.shortCode ?? tnTeam?.tag ?? null,
      orgLogoUrl: tnOrg?.logoUrl ?? tnTeam?.logoUrl ?? null,
      orgSlug: tnOrg?.slug ?? null,
      teamName: tnTeam?.name ?? null,
      teamTag: tnTeam?.tag ?? null,
      teamRegion: tnTeam?.region ?? null,
    }
  })

  return {
    ...player,
    game,
    currentOrg: player.currentOrgId
      ? (orgMap.get(player.currentOrgId) ?? null)
      : null,
    currentTeam: player.currentTeamId
      ? (teamMap.get(player.currentTeamId) ?? null)
      : null,
    activeTenures: mappedTenures.filter((tn) => tn.isCurrent && !tn.leftAt),
    tenures: mappedTenures,
    tournamentStats: tStats.map((st) => ({
      ...st,
      tournamentName: tourneyMap.get(st.tournamentId)?.name ?? 'Tournament',
      tournamentShortName:
        tourneyMap.get(st.tournamentId)?.shortName ?? 'Event',
      tournamentTier: tourneyMap.get(st.tournamentId)?.tier ?? '',
      teamName: st.teamId ? (teamMap.get(st.teamId)?.name ?? null) : null,
    })),
  }
}

export async function upsertPlayer(actor: AdminActor, rawInput: unknown) {
  const input = createPlayerSchema.parse(rawInput)
  assertPermission(actor, 'manage_players', input.gameId)
  if (
    input.statsMode !== 'tracked_only' &&
    input.baselineElims > 0 &&
    !input.statsSourceNote?.trim() &&
    input.statsSourceUrls.length === 0
  ) {
    throw new Error(
      'Provide a source justification note or proof URL for manual / baseline eliminations.'
    )
  }

  const db = getDb()
  const cleanSlug = slugify(input.slug || input.ign)
  const socialWarnings = await assertSocialIdentitiesAvailable(
    'player',
    input.id ?? null,
    input.socials
  )

  let existingVerified = false
  if (input.id) {
    const [existingRow] = await db
      .select({ isVerified: players.isVerified })
      .from(players)
      .where(eq(players.id, input.id))
      .limit(1)
    existingVerified = Boolean(existingRow?.isVerified)
  }

  if (
    requiresApprovalQueue(actor) ||
    (existingVerified && !hasPermission(actor, 'lock_verified'))
  ) {
    return queueReviewSubmission({
      actor,
      entityType: 'player',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.statsSourceUrls[0] ?? null,
      verifiedLockedReason: !requiresApprovalQueue(actor) && existingVerified,
    })
  }

  const savedId = input.id ?? defaultUuid()
  let resolvedOrgId = input.currentOrgId ?? null
  let resolvedTeamId = input.currentTeamId ?? null

  if (resolvedTeamId) {
    const [teamRow] = await db
      .select()
      .from(teams)
      .where(eq(teams.id, resolvedTeamId))
      .limit(1)
    if (!teamRow) throw new Error('Selected team does not exist.')
    if (teamRow.gameId !== input.gameId) {
      throw new Error('Selected team belongs to a different game.')
    }
    if (!resolvedOrgId && teamRow.orgId) {
      resolvedOrgId = teamRow.orgId
    }
  } else if (resolvedOrgId) {
    // Auto-link or create Org division for this Game so Org pages always stay in sync
    const [orgRow] = await db
      .select()
      .from(orgs)
      .where(eq(orgs.id, resolvedOrgId))
      .limit(1)
    if (orgRow) {
      const ensured = await ensureOrgDivisionForGame(db, orgRow, input.gameId)
      resolvedTeamId = ensured.team?.id ?? null
    }
  }

  const values = {
    gameId: input.gameId,
    currentOrgId: resolvedOrgId,
    currentTeamId: resolvedTeamId,
    slug: cleanSlug,
    ign: input.ign,
    realName: input.realName ?? null,
    nationality: input.nationality,
    dateOfBirth: input.dateOfBirth ?? null,
    role: input.role,
    status: input.status,
    photoUrl: input.photoUrl ?? null,
    galleryUrls: input.galleryUrls,
    videoUrls: input.videoUrls,
    bio: input.bio ?? null,
    socials: input.socials,
    statsMode: input.statsMode,
    baselineElims: input.baselineElims,
    baselineMatches: input.baselineMatches,
    baselineCutoffDate: input.baselineCutoffDate ?? null,
    statsSourceNote: input.statsSourceNote ?? null,
    statsSourceUrls: input.statsSourceUrls,
    gearConfig: input.gearConfig,
    updatedByEmail: actor.email,
  }

  const claimReservation = await reserveSocialIdentityClaims(
    'player',
    savedId,
    input.socials
  )
  let saved
  try {
    const [row] = input.id
      ? await db
          .update(players)
          .set(values)
          .where(eq(players.id, input.id))
          .returning()
      : await db
          .insert(players)
          .values({ ...values, id: savedId, createdByEmail: actor.email })
          .returning()
    saved = row
  } catch (error) {
    await claimReservation.rollback()
    throw error
  }
  await claimReservation.commit()

  // Create initial tenure if created directly under an Org/Team
  if (!input.id && saved && (resolvedOrgId || resolvedTeamId)) {
    let orgSnapshot = 'Assigned Roster'
    if (resolvedOrgId) {
      const [o] = await db
        .select()
        .from(orgs)
        .where(eq(orgs.id, resolvedOrgId))
        .limit(1)
      if (o) orgSnapshot = o.name
    } else if (resolvedTeamId) {
      const [t] = await db
        .select()
        .from(teams)
        .where(eq(teams.id, resolvedTeamId))
        .limit(1)
      if (t) orgSnapshot = t.name
    }
    await db.insert(rosterTenures).values({
      playerId: saved.id,
      orgId: resolvedOrgId,
      teamId: resolvedTeamId,
      orgNameSnapshot: orgSnapshot,
      role: input.role,
      tenureType: 'permanent',
      joinedAt: new Date(),
      isCurrent: true,
    })
  }

  if (saved) {
    saved = (await recalculatePlayerStats(saved.id)) ?? saved
  }

  await writeAudit({
    actor,
    action: input.id ? 'update_player' : 'create_player',
    entityType: 'player',
    entityId: saved?.id,
    afterData: values,
  })
  return saved
    ? { ...saved, socialIdentityWarnings: socialWarnings }
    : saved
}

/**
 * Switches a player's Organization/Team, automatically closing the active tenure,
 * opening a new tenure in career history, and optionally posting to Rostermania.
 */
/**
 * Enforces EsportsTalks' strict Dual-Org contract rule:
 * - A player may have at most 2 concurrent open org tenures.
 * - If belonging to 2 orgs simultaneously, at most ONE may be an Active starter,
 *   and at least one must be Loan/Stand-In OR Benched/Loaned Out (never 2 Active Permanent orgs).
 */
function assertValidConcurrentTenures(
  openTenures: {
    orgId: string | null
    teamId: string | null
    orgNameSnapshot: string
    tenureType: string
    rosterStatus: string
  }[]
) {
  if (openTenures.length <= 1) return

  if (openTenures.length > 2) {
    throw new Error(
      'A player cannot belong to more than 2 active organizations simultaneously. End an existing loan or stint first.'
    )
  }

  const [first, second] = openTenures
  const sameOrg =
    (first.orgId && second.orgId && first.orgId === second.orgId) ||
    (!first.orgId &&
      !second.orgId &&
      first.orgNameSnapshot.trim().toLowerCase() ===
        second.orgNameSnapshot.trim().toLowerCase())
  if (sameOrg) {
    throw new Error(
      `Player already has an active open tenure with ${first.orgNameSnapshot}. Use Standard Replace or update that tenure instead of duplicating it.`
    )
  }

  const activeStarters = openTenures.filter((t) => t.rosterStatus === 'active')
  if (activeStarters.length > 1) {
    throw new Error(
      'Cannot hold two Active organizations simultaneously. One team must be set to Loaned Out or Benched (e.g. parent org Bench/Loaned Out + loan team Active).'
    )
  }

  const hasLoanOrBenchContext = openTenures.some(
    (t) =>
      t.tenureType === 'loan' ||
      t.tenureType === 'stand_in' ||
      t.rosterStatus === 'benched' ||
      t.rosterStatus === 'loaned_out'
  )
  if (!hasLoanOrBenchContext) {
    throw new Error(
      'A player can only be in 2 organizations simultaneously when one tenure is a Loan / Stand-In or Benched.'
    )
  }

  const bothPermanentActive =
    first.tenureType === 'permanent' &&
    second.tenureType === 'permanent' &&
    first.rosterStatus === 'active' &&
    second.rosterStatus === 'active'
  if (bothPermanentActive) {
    throw new Error(
      'Cannot have two active permanent teams simultaneously.'
    )
  }
}

/**
 * Switches a player's Organization/Team, automatically closing or preserving
 * parent tenures (supporting Loan Out and MLBB Bench Dual-Org rules), and logging Rostermania.
 */
export async function switchPlayerOrg(actor: AdminActor, rawInput: unknown) {
  const input = switchPlayerOrgSchema.parse(rawInput)
  const db = getDb()

  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, input.playerId))
    .limit(1)
  if (!player) throw new Error('Player not found')

  assertPermission(actor, 'manage_players', player.gameId)

  if (
    requiresApprovalQueue(actor) ||
    (player.isVerified && !hasPermission(actor, 'lock_verified'))
  ) {
    return queueReviewSubmission({
      actor,
      entityType: 'transfer',
      entityId: player.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
      verifiedLockedReason: !requiresApprovalQueue(actor) && player.isVerified,
    })
  }

  let nextOrgId = input.toOrgId ?? null
  let nextTeamId = input.toTeamId ?? null
  let nextOrgName = 'Free Agent'

  if (nextTeamId) {
    const [t] = await db
      .select()
      .from(teams)
      .where(eq(teams.id, nextTeamId))
      .limit(1)
    if (!t || t.gameId !== player.gameId) {
      throw new Error('Selected team must belong to the same game as player.')
    }
    nextOrgName = t.name
    if (!nextOrgId && t.orgId) nextOrgId = t.orgId
  }
  if (nextOrgId) {
    const [o] = await db
      .select()
      .from(orgs)
      .where(eq(orgs.id, nextOrgId))
      .limit(1)
    if (o) {
      nextOrgName = o.name
      if (!nextTeamId) {
        const ensured = await ensureOrgDivisionForGame(db, o, player.gameId)
        nextTeamId = ensured.team?.id ?? null
      }
    }
  }

  const effectiveAt = input.effectiveDate
    ? new Date(input.effectiveDate)
    : new Date()

  let computedTransferType: string =
    input.tenureType === 'loan'
      ? 'loan'
      : nextOrgId || nextTeamId
        ? 'signed'
        : 'released'

  if (input.credibility !== 'rumor') {
    const existingOpen = await db
      .select()
      .from(rosterTenures)
      .where(
        and(
          eq(rosterTenures.playerId, player.id),
          eq(rosterTenures.isCurrent, true),
          isNull(rosterTenures.leftAt)
        )
      )

    if (input.moveMode === 'return_to_parent') {
      const parentTenure =
        existingOpen.find(
          (tn) =>
            tn.rosterStatus === 'loaned_out' ||
            tn.rosterStatus === 'benched' ||
            (nextOrgId ? tn.orgId === nextOrgId : tn.tenureType === 'permanent')
        ) ?? null

      if (!parentTenure) {
        throw new Error(
          'No parent loaned-out or benched organization tenure found to return to.'
        )
      }

      // Close temporary/secondary tenures (everything except the parent org)
      for (const tn of existingOpen) {
        if (tn.id !== parentTenure.id) {
          await db
            .update(rosterTenures)
            .set({ isCurrent: false, leftAt: effectiveAt })
            .where(eq(rosterTenures.id, tn.id))
        }
      }

      await db
        .update(rosterTenures)
        .set({ rosterStatus: 'active' })
        .where(eq(rosterTenures.id, parentTenure.id))

      nextOrgId = parentTenure.orgId
      nextTeamId = parentTenure.teamId
      nextOrgName = parentTenure.orgNameSnapshot
      computedTransferType = 'signed'

      await db
        .update(players)
        .set({
          currentOrgId: parentTenure.orgId,
          currentTeamId: parentTenure.teamId,
          role: input.role || parentTenure.role,
          status: 'active',
        })
        .where(eq(players.id, player.id))
    } else if (
      input.moveMode === 'loan_out' ||
      input.moveMode === 'benched_secondary'
    ) {
      if (existingOpen.length === 0) {
        throw new Error(
          'Player has no active current organization to keep as parent contract. Use Standard Replace to assign their primary team first.'
        )
      }

      const parentNextStatus =
        input.moveMode === 'loan_out' ? 'loaned_out' : 'benched'

      const matchingDest = existingOpen.find(
        (tn) => nextOrgId && tn.orgId === nextOrgId
      )
      const parentCandidates = existingOpen.filter(
        (tn) => tn.id !== matchingDest?.id
      )

      if (parentCandidates.length === 0) {
        throw new Error(
          'Destination organization is already the player’s active org. Choose a different destination org for a dual-org loan/bench move.'
        )
      }

      const simulatedOpen = [
        ...parentCandidates.map((tn) => ({
          orgId: tn.orgId,
          teamId: tn.teamId,
          orgNameSnapshot: tn.orgNameSnapshot,
          tenureType: tn.tenureType,
          rosterStatus: parentNextStatus,
        })),
        {
          orgId: nextOrgId,
          teamId: nextTeamId,
          orgNameSnapshot: nextOrgName,
          tenureType: input.tenureType,
          rosterStatus: 'active',
        },
      ]

      assertValidConcurrentTenures(simulatedOpen)

      for (const ptn of parentCandidates) {
        await db
          .update(rosterTenures)
          .set({ rosterStatus: parentNextStatus })
          .where(eq(rosterTenures.id, ptn.id))
      }

      if (matchingDest) {
        await db
          .update(rosterTenures)
          .set({
            teamId: nextTeamId,
            role: input.role,
            tenureType: input.tenureType,
            rosterStatus: 'active',
            sourceUrl: input.sourceUrl ?? matchingDest.sourceUrl,
            notes: input.summary,
          })
          .where(eq(rosterTenures.id, matchingDest.id))
      } else {
        await db.insert(rosterTenures).values({
          playerId: player.id,
          orgId: nextOrgId,
          teamId: nextTeamId,
          orgNameSnapshot: nextOrgName,
          role: input.role,
          tenureType: input.tenureType,
          rosterStatus: 'active',
          joinedAt: effectiveAt,
          isCurrent: true,
          sourceUrl: input.sourceUrl ?? null,
          notes: input.summary,
        })
      }

      await db
        .update(players)
        .set({
          currentOrgId: nextOrgId,
          currentTeamId: nextTeamId,
          role: input.role,
          status:
            input.tenureType === 'loan' || input.tenureType === 'stand_in'
              ? 'loaned'
              : 'active',
        })
        .where(eq(players.id, player.id))
    } else {
      // Standard Replace: close all current tenures
      await db
        .update(rosterTenures)
        .set({ isCurrent: false, leftAt: effectiveAt })
        .where(
          and(eq(rosterTenures.playerId, player.id), eq(rosterTenures.isCurrent, true))
        )

      const nextRosterStatus = input.rosterStatus ?? 'active'
      if (nextOrgId || nextTeamId) {
        await db.insert(rosterTenures).values({
          playerId: player.id,
          orgId: nextOrgId,
          teamId: nextTeamId,
          orgNameSnapshot: nextOrgName,
          role: input.role,
          tenureType: input.tenureType,
          rosterStatus: nextRosterStatus,
          joinedAt: effectiveAt,
          isCurrent: true,
          sourceUrl: input.sourceUrl ?? null,
          notes: input.summary,
        })
      }

      await db
        .update(players)
        .set({
          currentOrgId: nextOrgId,
          currentTeamId: nextTeamId,
          role: input.role,
          status:
            nextOrgId || nextTeamId
              ? nextRosterStatus === 'benched'
                ? 'benched'
                : input.tenureType === 'loan'
                  ? 'loaned'
                  : 'active'
              : 'free_agent',
        })
        .where(eq(players.id, player.id))
    }
  }

  if (input.postToTransfers) {
    await db.insert(transfers).values({
      gameId: player.gameId,
      playerId: player.id,
      fromOrgId: player.currentOrgId,
      fromTeamId: player.currentTeamId,
      toOrgId: nextOrgId,
      toTeamId: nextTeamId,
      transferType: computedTransferType,
      credibility: input.credibility,
      summary: input.summary,
      sourceUrl: input.sourceUrl ?? null,
      announcedAt: effectiveAt,
    })
  }

  await writeAudit({
    actor,
    action: 'switch_player_org',
    entityType: 'player',
    entityId: player.id,
    beforeData: {
      currentOrgId: player.currentOrgId,
      currentTeamId: player.currentTeamId,
    },
    afterData: {
      currentOrgId: nextOrgId,
      currentTeamId: nextTeamId,
      moveMode: input.moveMode,
      tenureType: input.tenureType,
      credibility: input.credibility,
      sourceUrl: input.sourceUrl,
    },
  })

  return { ok: true }
}

/**
 * Ends a single open roster tenure (e.g. finishing a loan or removing from 1 of 2 dual-orgs),
 * automatically promoting any remaining parent contract back to Active.
 */
export async function endPlayerTenure(actor: AdminActor, rawInput: unknown) {
  const input = endTenureSchema.parse(rawInput)
  const db = getDb()

  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, input.playerId))
    .limit(1)
  if (!player) throw new Error('Player not found')
  assertPermission(actor, 'manage_players', player.gameId)
  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'roster_tenure',
      entityId: input.tenureId ?? player.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
    })
  }

  const openTenures = await db
    .select()
    .from(rosterTenures)
    .where(
      and(
        eq(rosterTenures.playerId, player.id),
        eq(rosterTenures.isCurrent, true),
        isNull(rosterTenures.leftAt)
      )
    )

  const target =
    (input.tenureId
      ? openTenures.find((t) => t.id === input.tenureId)
      : input.orgId
        ? openTenures.find((t) => t.orgId === input.orgId)
        : undefined) ?? null

  if (!target) {
    return switchPlayerOrg(actor, {
      playerId: player.id,
      toOrgId: null,
      toTeamId: null,
      role: player.role,
      moveMode: 'replace',
      credibility: 'official',
      summary: input.summary || 'Released from roster',
      sourceUrl: input.sourceUrl,
      postToTransfers: input.postToTransfers,
    })
  }

  const endAt = input.leftAt ? new Date(input.leftAt) : new Date()
  await db
    .update(rosterTenures)
    .set({ isCurrent: false, leftAt: endAt })
    .where(eq(rosterTenures.id, target.id))

  const remaining = openTenures.filter((t) => t.id !== target.id)
  if (remaining.length > 0) {
    const primaryNext =
      remaining.find((t) => t.tenureType === 'permanent') ?? remaining[0]
    await db
      .update(rosterTenures)
      .set({ rosterStatus: 'active' })
      .where(eq(rosterTenures.id, primaryNext.id))

    await db
      .update(players)
      .set({
        currentOrgId: primaryNext.orgId,
        currentTeamId: primaryNext.teamId,
        role: primaryNext.role,
        status: primaryNext.tenureType === 'loan' ? 'loaned' : 'active',
      })
      .where(eq(players.id, player.id))
  } else {
    await db
      .update(players)
      .set({
        currentOrgId: null,
        currentTeamId: null,
        status: 'free_agent',
      })
      .where(eq(players.id, player.id))
  }

  if (input.postToTransfers && input.summary) {
    await db.insert(transfers).values({
      gameId: player.gameId,
      playerId: player.id,
      fromOrgId: target.orgId,
      fromTeamId: target.teamId,
      toOrgId: remaining[0]?.orgId ?? null,
      toTeamId: remaining[0]?.teamId ?? null,
      transferType: 'released',
      credibility: 'official',
      summary: input.summary,
      sourceUrl: input.sourceUrl ?? null,
      announcedAt: endAt,
    })
  }

  await writeAudit({
    actor,
    action: 'end_player_tenure',
    entityType: 'roster_tenure',
    entityId: target.id,
    afterData: {
      playerId: player.id,
      endedOrg: target.orgNameSnapshot,
      promotedOrgId: remaining[0]?.orgId ?? null,
    },
  })

  return { ok: true, returnedToOrgId: remaining[0]?.orgId ?? null }
}

export async function deletePlayerTenure(
  actor: AdminActor,
  params: { tenureId: string; playerId?: string }
) {
  const db = getDb()
  const [target] = await db
    .select()
    .from(rosterTenures)
    .where(eq(rosterTenures.id, params.tenureId))
    .limit(1)
  if (!target) throw new Error('Career history entry not found')
  if (params.playerId && target.playerId !== params.playerId) {
    throw new Error('Tenure entry does not belong to this player')
  }

  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, target.playerId))
    .limit(1)
  if (!player) throw new Error('Player not found')

  assertPermission(actor, 'manage_players', player.gameId)

  // Only users with hard_delete (Super Admin) delete immediately.
  // Game Editors & Contributors submit a Delete Request into the dedicated Delete Requests queue.
  if (!hasPermission(actor, 'hard_delete')) {
    return queueReviewSubmission({
      actor,
      entityType: 'roster_tenure',
      entityId: target.id,
      action: 'delete',
      payload: {
        title: `Delete ${player.ign}'s stint at ${target.orgNameSnapshot || 'Org'}`,
        tenureId: target.id,
        playerId: player.id,
        playerIgn: player.ign,
        gameId: player.gameId,
        orgId: target.orgId,
        orgName: target.orgNameSnapshot ?? null,
        teamId: target.teamId,
        role: target.role,
        joinedAt: target.joinedAt,
        leftAt: target.leftAt,
        isCurrent: target.isCurrent,
      },
      sourceUrl: target.sourceUrl ?? null,
    })
  }

  await db.delete(rosterTenures).where(eq(rosterTenures.id, target.id))

  // If the deleted stint was current, re-point the player to the next open tenure (or free agent)
  if (target.isCurrent) {
    const remainingOpen = await db
      .select()
      .from(rosterTenures)
      .where(
        and(
          eq(rosterTenures.playerId, player.id),
          eq(rosterTenures.isCurrent, true),
          isNull(rosterTenures.leftAt)
        )
      )
    if (remainingOpen.length > 0) {
      const primaryNext =
        remainingOpen.find((t) => t.tenureType === 'permanent') ?? remainingOpen[0]
      await db
        .update(players)
        .set({
          currentOrgId: primaryNext.orgId,
          currentTeamId: primaryNext.teamId,
          role: primaryNext.role,
          status: primaryNext.tenureType === 'loan' ? 'loaned' : 'active',
        })
        .where(eq(players.id, player.id))
    } else if (
      player.currentOrgId === target.orgId ||
      player.currentTeamId === target.teamId
    ) {
      await db
        .update(players)
        .set({
          currentOrgId: null,
          currentTeamId: null,
          status: 'free_agent',
        })
        .where(eq(players.id, player.id))
    }
  }

  await writeAudit({
    actor,
    action: 'delete_roster_tenure',
    entityType: 'roster_tenure',
    entityId: target.id,
    beforeData: {
      playerId: player.id,
      playerIgn: player.ign,
      orgId: target.orgId,
      teamId: target.teamId,
      role: target.role,
      joinedAt: target.joinedAt,
      leftAt: target.leftAt,
      isCurrent: target.isCurrent,
    },
    afterData: null,
  })

  return { ok: true, deletedId: target.id }
}

export async function addManualTenure(actor: AdminActor, rawInput: unknown) {
  const input = manualTenureSchema.parse(rawInput)
  const db = getDb()
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, input.playerId))
    .limit(1)
  if (!player) throw new Error('Player not found')
  assertPermission(actor, 'manage_players', player.gameId)

  if (
    requiresApprovalQueue(actor) ||
    (player.isVerified && !hasPermission(actor, 'lock_verified'))
  ) {
    return queueReviewSubmission({
      actor,
      entityType: 'transfer',
      entityId: player.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
      verifiedLockedReason: !requiresApprovalQueue(actor) && player.isVerified,
    })
  }

  const isOpen = !input.leftAt
  if (isOpen) {
    const existingOpen = await db
      .select()
      .from(rosterTenures)
      .where(
        and(
          eq(rosterTenures.playerId, player.id),
          eq(rosterTenures.isCurrent, true),
          isNull(rosterTenures.leftAt)
        )
      )

    assertValidConcurrentTenures([
      ...existingOpen,
      {
        orgId: input.orgId ?? null,
        teamId: input.teamId ?? null,
        orgNameSnapshot: input.orgNameSnapshot,
        tenureType: input.tenureType,
        rosterStatus: input.rosterStatus,
      },
    ])
  }

  const [created] = await db
    .insert(rosterTenures)
    .values({
      playerId: player.id,
      orgId: input.orgId ?? null,
      teamId: input.teamId ?? null,
      orgNameSnapshot: input.orgNameSnapshot,
      role: input.role,
      tenureType: input.tenureType,
      rosterStatus: input.rosterStatus,
      joinedAt: new Date(input.joinedAt),
      leftAt: input.leftAt ? new Date(input.leftAt) : null,
      isCurrent: isOpen,
      sourceUrl: input.sourceUrl,
      notes: input.notes ?? null,
    })
    .returning()

  if (isOpen && input.orgId && input.rosterStatus === 'active') {
    await db
      .update(players)
      .set({
        currentOrgId: input.orgId,
        currentTeamId: input.teamId ?? player.currentTeamId,
        status: input.tenureType === 'loan' ? 'loaned' : 'active',
      })
      .where(eq(players.id, player.id))
  }

  await writeAudit({
    actor,
    action: 'add_manual_tenure',
    entityType: 'roster_tenure',
    entityId: created.id,
    afterData: input,
  })
  return created
}

export async function addPlayerTournamentStat(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = playerTournamentStatSchema.parse(rawInput)
  const db = getDb()
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, input.playerId))
    .limit(1)
  if (!player) throw new Error('Player not found')
  assertPermission(actor, 'manage_player_stats', player.gameId)

  const [t] = await db
    .select({ id: tournaments.id, gameId: tournaments.gameId, verifiedLocked: tournaments.verifiedLocked })
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'player_tournament_stats',
      entityId: input.tournamentId,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
    })
  }

  const [existingStat] = await db
    .select({ id: playerTournamentStats.id })
    .from(playerTournamentStats)
    .where(
      and(
        eq(playerTournamentStats.playerId, player.id),
        eq(playerTournamentStats.tournamentId, input.tournamentId)
      )
    )
    .limit(1)

  const statValues = {
    playerId: player.id,
    tournamentId: input.tournamentId,
    teamId: input.teamId ?? player.currentTeamId,
    orgId: input.orgId ?? player.currentOrgId,
    matchesPlayed: input.matchesPlayed,
    elims: input.elims,
    assists: input.assists,
    damage: input.damage,
    mvps: input.mvps,
    teamPlacement: input.teamPlacement ?? null,
    prizeShareInr: input.prizeShareInr,
    sourceUrl: input.sourceUrl,
    notes: input.notes ?? null,
  }

  const [saved] = existingStat
    ? await db
        .update(playerTournamentStats)
        .set(statValues)
        .where(eq(playerTournamentStats.id, existingStat.id))
        .returning()
    : await db.insert(playerTournamentStats).values(statValues).returning()

  await recalculatePlayerStats(player.id)
  await writeAudit({
    actor,
    action: existingStat ? 'update_player_tournament_stat' : 'add_player_tournament_stat',
    entityType: 'player_tournament_stats',
    entityId: saved.id,
    afterData: input,
  })
  return saved
}

export async function listTournamentsFull() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [tRows, gRows, pCounts] = await Promise.all([
    db
      .select()
      .from(tournaments)
      .where(isNull(tournaments.archivedAt))
      .orderBy(desc(tournaments.startsAt)),
    db
      .select({
        id: games.id,
        shortName: games.shortName,
        slug: games.slug,
      })
      .from(games),
    db
      .select({
        tournamentId: tournamentParticipants.tournamentId,
        count: sql<number>`count(*)`,
      })
      .from(tournamentParticipants)
      .groupBy(tournamentParticipants.tournamentId),
  ])
  const gameMap = new Map(gRows.map((g) => [g.id, g]))
  const countMap = new Map(pCounts.map((r) => [r.tournamentId, Number(r.count ?? 0)]))
  return tRows.map((t) => ({
    ...t,
    gameName: gameMap.get(t.gameId)?.shortName ?? 'Game',
    gameSlug: gameMap.get(t.gameId)?.slug ?? '',
    participantCount: countMap.get(t.id) ?? 0,
  }))
}

export async function getCmsDashboardSummary() {
  if (!isDatabaseConfigured()) {
    return {
      articles: [] as Awaited<ReturnType<typeof listArticlesAll>>,
      games: [] as { id: string; slug: string; name: string; shortName: string }[],
      tournaments: [] as {
        id: string
        name: string
        status: string
        gameName: string
        participantCount: number
        startsAt: string | null
      }[],
      transfers: [] as Awaited<ReturnType<typeof listTransfersFull>>,
      liveStreams: [] as Awaited<ReturnType<typeof listLiveStreamsAdmin>>,
      counts: {
        games: 0,
        orgs: 0,
        players: 0,
        creators: 0,
        tournaments: 0,
        articles: 0,
        media: 0,
        pendingReviews: 0,
      },
      activity: {
        pendingReviews: 0,
        contributors: [] as { email: string; actions: number; lastActionAt: Date | string }[],
      },
    }
  }
  const db = getDb()
  const [
    articlesList,
    gameRows,
    orgCountRow,
    playerCountRow,
    creatorCountRow,
    tourneyCountRow,
    mediaCountRow,
    topTourneys,
    transfersList,
    liveList,
    activity,
  ] = await Promise.all([
    listArticlesAll(),
    db
      .select({
        id: games.id,
        slug: games.slug,
        name: games.name,
        shortName: games.shortName,
      })
      .from(games)
      .orderBy(asc(games.sortOrder), asc(games.name)),
    db.select({ n: sql<number>`count(*)` }).from(orgs).where(isNull(orgs.archivedAt)),
    db.select({ n: sql<number>`count(*)` }).from(players).where(isNull(players.archivedAt)),
    db.select({ n: sql<number>`count(*)` }).from(orgCreators).where(isNull(orgCreators.archivedAt)),
    db.select({ n: sql<number>`count(*)` }).from(tournaments).where(isNull(tournaments.archivedAt)),
    db.select({ n: sql<number>`count(*)` }).from(mediaAssets),
    db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        status: tournaments.status,
        gameId: tournaments.gameId,
        startsAt: tournaments.startsAt,
      })
      .from(tournaments)
      .where(isNull(tournaments.archivedAt))
      .orderBy(
        sql`case ${tournaments.status} when 'live' then 0 when 'upcoming' then 1 when 'draft' then 2 else 3 end`,
        desc(tournaments.startsAt)
      )
      .limit(5),
    listTransfersFull(6),
    listLiveStreamsAdmin(),
    getTeamActivitySummary(7),
  ])

  const topIds = topTourneys.map((t) => t.id)
  const pCounts =
    topIds.length > 0
      ? await db
          .select({
            tournamentId: tournamentParticipants.tournamentId,
            n: sql<number>`count(*)`,
          })
          .from(tournamentParticipants)
          .where(inArray(tournamentParticipants.tournamentId, topIds))
          .groupBy(tournamentParticipants.tournamentId)
      : []

  const gameMap = new Map(gameRows.map((g) => [g.id, g.shortName]))
  const pCountMap = new Map(pCounts.map((r) => [r.tournamentId, Number(r.n ?? 0)]))

  return {
    articles: articlesList,
    games: gameRows,
    tournaments: topTourneys.map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
      gameName: gameMap.get(t.gameId) ?? 'Game',
      participantCount: pCountMap.get(t.id) ?? 0,
      startsAt: t.startsAt ? new Date(t.startsAt).toISOString() : null,
    })),
    transfers: transfersList,
    liveStreams: liveList,
    counts: {
      games: gameRows.length,
      orgs: Number(orgCountRow[0]?.n ?? 0),
      players: Number(playerCountRow[0]?.n ?? 0),
      creators: Number(creatorCountRow[0]?.n ?? 0),
      tournaments: Number(tourneyCountRow[0]?.n ?? 0),
      articles: articlesList.length,
      media: Number(mediaCountRow[0]?.n ?? 0),
      pendingReviews: activity.pendingReviews,
    },
    activity,
  }
}

export async function upsertTournament(actor: AdminActor, rawInput: unknown) {
  const input = createTournamentSchema.parse(rawInput)
  assertPermission(actor, 'manage_tournaments', input.gameId)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name)

  if (input.id) {
    const [existing] = await db
      .select({ id: tournaments.id, gameId: tournaments.gameId, verifiedLocked: tournaments.verifiedLocked })
      .from(tournaments)
      .where(eq(tournaments.id, input.id))
      .limit(1)
    if (!existing) throw new Error('Tournament not found')
    if (!canAccessGame(actor, existing.gameId)) {
      throw new Error('Permission denied: tournament belongs to a game outside your scope.')
    }
    if (existing.verifiedLocked && actor.role !== 'super_admin') {
      throw new Error('Tournament is verified & locked by Super Admin.')
    }
  }

  if (requiresApprovalQueue(actor) && input.status !== 'draft') {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
    })
  }

  let resolvedScoringRules = input.scoringRules
  if (!resolvedScoringRules && !input.id) {
    const [gRow] = await db
      .select()
      .from(games)
      .where(eq(games.id, input.gameId))
      .limit(1)
    if (gRow?.defaultScoringRules) {
      resolvedScoringRules = gRow.defaultScoringRules
    }
  }

  const values = {
    gameId: input.gameId,
    slug: cleanSlug,
    seriesSlug: input.seriesSlug ? slugify(input.seriesSlug) : null,
    editionYear: input.editionYear ?? null,
    name: input.name,
    shortName: input.shortName,
    tier: input.tier,
    status: input.status,
    region: input.region,
    organizer: input.organizer,
    venue: input.venue,
    isLan: input.isLan,
    isOfficialCircuit: input.isOfficialCircuit,
    prizePoolInr: input.prizePoolInr,
    prizePoolUsd: input.prizePoolUsd,
    peakViewers: input.peakViewers ?? 0,
    avgViewers: input.avgViewers ?? 0,
    hoursWatched: input.hoursWatched ?? 0,
    airtimeMinutes: input.airtimeMinutes ?? 0,
    viewershipSource: input.viewershipSource ?? null,
    ...((input.peakViewers || input.avgViewers || input.hoursWatched)
      ? { viewershipUpdatedAt: new Date() }
      : {}),
    logoUrl: input.logoUrl ?? null,
    bannerUrl: input.bannerUrl ?? null,
    galleryUrls: input.galleryUrls,
    formatSummary: input.formatSummary ?? null,
    sourceUrl: input.sourceUrl ?? null,
    ...(input.sourceUrls !== undefined ? { sourceUrls: input.sourceUrls } : {}),
    liveStreamUrl: input.liveStreamUrl ?? null,
    ...(resolvedScoringRules ? { scoringRules: resolvedScoringRules } : {}),
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    isFeatured: input.isFeatured,
    ...(input.standingsMode ? { standingsMode: input.standingsMode } : {}),
    ...(input.pointsTableLayout ? { pointsTableLayout: input.pointsTableLayout } : {}),
    ...(input.pointsTableStageLabel !== undefined
      ? { pointsTableStageLabel: input.pointsTableStageLabel || null }
      : {}),
    ...(input.pointsTableLastMatchLabel !== undefined
      ? { pointsTableLastMatchLabel: input.pointsTableLastMatchLabel || null }
      : {}),
  }

  const [saved] = input.id
    ? await db
        .update(tournaments)
        .set(values)
        .where(eq(tournaments.id, input.id))
        .returning()
    : await db.insert(tournaments).values(values).returning()

  await writeAudit({
    actor,
    action: input.id ? 'update_tournament' : 'create_tournament',
    entityType: 'tournament',
    entityId: saved?.id,
    afterData: values,
  })
  return saved
}

export async function publishTournamentDraft(actor: AdminActor, rawInput: unknown) {
  const input = publishTournamentDraftSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(and(eq(tournaments.id, input.id), isNull(tournaments.archivedAt)))
    .limit(1)
  if (!t) throw new Error('Tournament draft not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  if (input.status === 'completed' && !t.sourceUrl) {
    throw new Error(
      'A verification / source URL is required before publishing as Past (Completed). Add one in Edit Details or publish as Upcoming/Live first.'
    )
  }

  if (requiresApprovalQueue(actor)) {
    const queuePayload: Record<string, unknown> = {
      id: t.id,
      gameId: t.gameId,
      slug: t.slug,
      seriesSlug: t.seriesSlug ?? null,
      editionYear: t.editionYear ?? null,
      name: t.name,
      shortName: t.shortName,
      tier: t.tier,
      status: input.status,
      region: t.region,
      organizer: t.organizer ?? 'EsportsTalks',
      venue: t.venue ?? 'Online',
      isLan: t.isLan,
      isOfficialCircuit: t.isOfficialCircuit,
      prizePoolInr: t.prizePoolInr,
      prizePoolUsd: t.prizePoolUsd,
      logoUrl: t.logoUrl ?? null,
      bannerUrl: t.bannerUrl ?? null,
      galleryUrls: t.galleryUrls ?? [],
      formatSummary: t.formatSummary ?? null,
      sourceUrl: t.sourceUrl ?? null,
      scoringRules: t.scoringRules,
      startsAt: t.startsAt ? t.startsAt.toISOString() : null,
      endsAt: t.endsAt ? t.endsAt.toISOString() : null,
      isFeatured: t.isFeatured,
      standingsMode: t.standingsMode,
      pointsTableLayout: t.pointsTableLayout,
      pointsTableStageLabel: t.pointsTableStageLabel ?? null,
      pointsTableLastMatchLabel: t.pointsTableLastMatchLabel ?? null,
    }
    return queueReviewSubmission({
      actor,
      entityType: 'tournament',
      entityId: t.id,
      action: 'update',
      payload: queuePayload,
      sourceUrl: t.sourceUrl ?? null,
    })
  }

  const [updated] = await db
    .update(tournaments)
    .set({ status: input.status })
    .where(eq(tournaments.id, t.id))
    .returning()

  await writeAudit({
    actor,
    action: 'publish_tournament_draft',
    entityType: 'tournament',
    entityId: t.id,
    beforeData: { status: t.status },
    afterData: { status: input.status },
  })
  return updated
}

export async function upsertTournamentParticipantPlacement(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = tournamentPlacementSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  const [team] = await db
    .select()
    .from(teams)
    .where(eq(teams.id, input.teamId))
    .limit(1)
  if (!team || team.gameId !== t.gameId) {
    throw new Error('Selected team must belong to the same game as this tournament.')
  }

  const [existing] = await db
    .select()
    .from(tournamentParticipants)
    .where(
      and(
        eq(tournamentParticipants.tournamentId, t.id),
        eq(tournamentParticipants.teamId, input.teamId)
      )
    )
    .limit(1)

  const payload = {
    tournamentId: t.id,
    teamId: input.teamId,
    orgId: team.orgId ?? null,
    seedType: input.seedType,
    finalPlacement: input.finalPlacement,
    prizeWonInr: input.prizeWonInr,
    prizeWonUsd: input.prizeWonUsd,
    circuitPointsEarned: input.circuitPointsEarned,
    sourceUrl: input.sourceUrl,
  }

  const [saved] = existing
    ? await db
        .update(tournamentParticipants)
        .set(payload)
        .where(eq(tournamentParticipants.id, existing.id))
        .returning()
    : await db.insert(tournamentParticipants).values(payload).returning()

  await writeAudit({
    actor,
    action: 'add_tournament_placement',
    entityType: 'tournament_participant',
    entityId: saved.id,
    afterData: input,
  })
  return saved
}

/**
 * Loads the complete Tournament Desk: tournament metadata, game details,
 * participating teams with all players from that org/team in that game,
 * existing player tournament stats, and eligible orgs/teams/players to add.
 */
export async function getTournamentDeskById(tournamentId: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()

  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!t) return null

  const [
    gameRows,
    orgRows,
    teamRows,
    playerRows,
    participantRows,
    statRows,
    stageRows,
    matchRows,
    openTenureRows,
    overrideRows,
    codexHeroRows,
  ] = await Promise.all([
    db.select().from(games).where(eq(games.id, t.gameId)).limit(1),
    db
      .select()
      .from(orgs)
      .where(isNull(orgs.archivedAt))
      .orderBy(asc(orgs.name)),
    db
      .select()
      .from(teams)
      .where(and(eq(teams.gameId, t.gameId), isNull(teams.archivedAt)))
      .orderBy(asc(teams.name)),
    db
      .select()
      .from(players)
      .where(and(eq(players.gameId, t.gameId), isNull(players.archivedAt)))
      .orderBy(asc(players.ign)),
    db
      .select()
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.tournamentId, t.id))
      .orderBy(asc(tournamentParticipants.finalPlacement)),
    db
      .select()
      .from(playerTournamentStats)
      .where(eq(playerTournamentStats.tournamentId, t.id)),
    db
      .select()
      .from(tournamentStages)
      .where(eq(tournamentStages.tournamentId, t.id))
      .orderBy(asc(tournamentStages.sortOrder)),
    db
      .select()
      .from(matches)
      .where(eq(matches.tournamentId, t.id))
      .orderBy(asc(matches.matchNumber)),
    db
      .select()
      .from(rosterTenures)
      .where(and(eq(rosterTenures.isCurrent, true), isNull(rosterTenures.leftAt))),
    db
      .select()
      .from(tournamentStandingsOverrides)
      .where(eq(tournamentStandingsOverrides.tournamentId, t.id))
      .orderBy(asc(tournamentStandingsOverrides.rank)),
    db
      .select({
        id: gameCodexEntries.id,
        name: gameCodexEntries.name,
        slug: gameCodexEntries.slug,
        imageUrl: gameCodexEntries.imageUrl,
        subCategory: gameCodexEntries.subCategory,
      })
      .from(gameCodexEntries)
      .where(
        and(
          eq(gameCodexEntries.gameId, t.gameId),
          isNull(gameCodexEntries.archivedAt),
          eq(gameCodexEntries.isActive, true)
        )
      )
      .orderBy(asc(gameCodexEntries.name)),
  ])

  const matchIds = matchRows.map((m) => m.id)
  const [brRows, pMatchRows] = await Promise.all([
    queryInChunks(matchIds, (chunk) =>
      db.select().from(matchResultsBr).where(inArray(matchResultsBr.matchId, chunk))
    ),
    queryInChunks(matchIds, (chunk) =>
      db.select().from(playerMatchStats).where(inArray(playerMatchStats.matchId, chunk))
    ),
  ])

  const game = gameRows[0] ?? null
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))
  const statByPlayer = new Map(statRows.map((s) => [s.playerId, s]))

  const participatingTeams = participantRows
    .map((part) => {
      const team = teamMap.get(part.teamId)
      if (!team) return null
      const org = team.orgId ? orgMap.get(team.orgId) : null

      // Automatically surface every player in this game belonging to this team OR org
      // (plus active loan/stand-in tenures here and any player with logged stats for this team).
      const teamPlayers = playerRows
        .filter((p) => {
          const existingStat = statByPlayer.get(p.id)
          if (existingStat && existingStat.teamId === team.id) return true
          if (p.currentTeamId === team.id) return true
          if (team.orgId && p.currentOrgId === team.orgId) return true
          return openTenureRows.some(
            (tn) =>
              tn.playerId === p.id &&
              tn.rosterStatus !== 'loaned_out' &&
              (tn.teamId === team.id || (team.orgId && tn.orgId === team.orgId))
          )
        })
        .map((p) => {
          const st = statByPlayer.get(p.id)
          return {
            playerId: p.id,
            ign: p.ign,
            realName: p.realName,
            role: p.role,
            status: p.status,
            matchesPlayed: st?.matchesPlayed ?? 0,
            elims: st?.elims ?? 0,
            assists: st?.assists ?? 0,
            damage: st?.damage ?? 0,
            mvps: st?.mvps ?? 0,
            notes: st?.notes ?? '',
          }
        })

      return {
        participantId: part.id,
        teamId: team.id,
        orgId: team.orgId,
        orgSlug: org?.slug ?? null,
        teamName: team.name,
        teamTag: team.tag,
        orgName: org?.name ?? null,
        stageId: part.stageId ?? null,
        seedType: part.seedType,
        finalPlacement: part.finalPlacement,
        prizeWonInr: part.prizeWonInr,
        prizeWonUsd: part.prizeWonUsd,
        circuitPointsEarned: part.circuitPointsEarned,
        sourceUrl: part.sourceUrl,
        players: teamPlayers,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)

  return {
    tournament: t,
    game,
    stages: stageRows,
    standingsOverrides: overrideRows,
    matches: matchRows.map((m) => ({
      ...m,
      brResults: brRows.filter((b) => b.matchId === m.id),
      playerStats: pMatchRows.filter((pm) => pm.matchId === m.id),
    })),
    participatingTeams,
    allGameTeams: teamRows,
    allOrgs: orgRows,
    allGamePlayers: playerRows,
    codexHeroes: codexHeroRows,
  }
}

/**
 * Adds participating Teams or Organizations to a tournament in bulk.
 * If an Organization doesn't have a Team roster in this tournament's game yet,
 * it automatically creates and links that game Team row.
 */
export async function bulkAddTournamentTeams(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = bulkAddTournamentTeamsSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_participants',
      entityId: t.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: t.sourceUrl ?? null,
    })
  }

  const resolvedTeamIds = new Set<string>(input.teamIds)

  for (const orgId of input.orgIds) {
    const [existingTeam] = await db
      .select()
      .from(teams)
      .where(and(eq(teams.orgId, orgId), eq(teams.gameId, t.gameId)))
      .limit(1)

    if (existingTeam) {
      resolvedTeamIds.add(existingTeam.id)
    } else {
      const [org] = await db
        .select()
        .from(orgs)
        .where(eq(orgs.id, orgId))
        .limit(1)
      if (org) {
        const [createdTeam] = await db
          .insert(teams)
          .values({
            orgId: org.id,
            gameId: t.gameId,
            slug: slugify(`${org.slug}-${t.gameId.slice(0, 4)}`),
            name: org.name,
            tag: org.shortCode,
            region: org.region,
            logoUrl: org.logoUrl,
            status: 'active',
          })
          .returning()
        if (createdTeam) resolvedTeamIds.add(createdTeam.id)
      }
    }
  }

  const existingParticipants = await db
    .select()
    .from(tournamentParticipants)
    .where(eq(tournamentParticipants.tournamentId, t.id))
  const existingTeamSet = new Set(existingParticipants.map((p) => p.teamId))

  let addedCount = 0
  for (const teamId of resolvedTeamIds) {
    if (existingTeamSet.has(teamId)) continue
    const [team] = await db
      .select()
      .from(teams)
      .where(eq(teams.id, teamId))
      .limit(1)
    if (!team || team.gameId !== t.gameId) continue

    await db.insert(tournamentParticipants).values({
      tournamentId: t.id,
      teamId: team.id,
      orgId: team.orgId ?? null,
      stageId: input.stageId ?? null,
      seedType: input.seedType,
      sourceUrl: t.sourceUrl ?? null,
    })
    addedCount += 1
  }

  await writeAudit({
    actor,
    action: 'bulk_add_tournament_teams',
    entityType: 'tournament',
    entityId: t.id,
    afterData: { addedCount, teamIds: Array.from(resolvedTeamIds) },
  })
  return { ok: true, addedCount }
}

/**
 * Mass-updates all team positions/prizes AND all player kills/stats for a tournament
 * in a single verified batch, then recalculates every affected player's career finishes.
 */
export async function massSaveTournamentDesk(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = massSaveTournamentDeskSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_desk',
      entityId: t.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
    })
  }

  const teamPlacementById = new Map<string, number | null>()

  // 1. Upsert all participating team placements, prizes & circuit points
  for (const tm of input.teams) {
    teamPlacementById.set(tm.teamId, tm.finalPlacement)
    const [existing] = await db
      .select()
      .from(tournamentParticipants)
      .where(
        and(
          eq(tournamentParticipants.tournamentId, t.id),
          eq(tournamentParticipants.teamId, tm.teamId)
        )
      )
      .limit(1)

    if (existing) {
      await db
        .update(tournamentParticipants)
        .set({
          seedType: tm.seedType,
          finalPlacement: tm.finalPlacement,
          prizeWonInr: tm.prizeWonInr,
          prizeWonUsd: tm.prizeWonUsd,
          circuitPointsEarned: tm.circuitPointsEarned,
          sourceUrl: input.sourceUrl,
        })
        .where(eq(tournamentParticipants.id, existing.id))
    } else {
      const [teamRow] = await db
        .select()
        .from(teams)
        .where(eq(teams.id, tm.teamId))
        .limit(1)
      await db.insert(tournamentParticipants).values({
        tournamentId: t.id,
        teamId: tm.teamId,
        orgId: teamRow?.orgId ?? null,
        seedType: tm.seedType,
        finalPlacement: tm.finalPlacement,
        prizeWonInr: tm.prizeWonInr,
        prizeWonUsd: tm.prizeWonUsd,
        circuitPointsEarned: tm.circuitPointsEarned,
        sourceUrl: input.sourceUrl,
      })
    }
  }

  // 2. Upsert all player kills & stats for this tournament and recalculate career totals
  const affectedPlayers = new Set<string>()
  for (const ps of input.playerStats) {
    const [existingStat] = await db
      .select()
      .from(playerTournamentStats)
      .where(
        and(
          eq(playerTournamentStats.tournamentId, t.id),
          eq(playerTournamentStats.playerId, ps.playerId)
        )
      )
      .limit(1)

    const isAllZero =
      ps.matchesPlayed === 0 &&
      ps.elims === 0 &&
      ps.assists === 0 &&
      ps.damage === 0
    if (isAllZero && !existingStat) {
      continue
    }
    const [teamRow] = ps.teamId
      ? await db.select().from(teams).where(eq(teams.id, ps.teamId)).limit(1)
      : []

    const derivedPlacement =
      ps.teamPlacement ??
      (ps.teamId ? (teamPlacementById.get(ps.teamId) ?? null) : null)

    if (existingStat) {
      await db
        .update(playerTournamentStats)
        .set({
          teamId: ps.teamId,
          orgId: teamRow?.orgId ?? null,
          matchesPlayed: ps.matchesPlayed,
          elims: ps.elims,
          assists: ps.assists,
          damage: ps.damage,
          mvps: ps.mvps,
          teamPlacement: derivedPlacement,
          sourceUrl: input.sourceUrl,
          notes: ps.notes ?? null,
        })
        .where(eq(playerTournamentStats.id, existingStat.id))
    } else {
      await db.insert(playerTournamentStats).values({
        playerId: ps.playerId,
        tournamentId: t.id,
        teamId: ps.teamId,
        orgId: teamRow?.orgId ?? null,
        matchesPlayed: ps.matchesPlayed,
        elims: ps.elims,
        assists: ps.assists,
        damage: ps.damage,
        mvps: ps.mvps,
        teamPlacement: derivedPlacement,
        sourceUrl: input.sourceUrl,
        notes: ps.notes ?? null,
      })
    }
    affectedPlayers.add(ps.playerId)
  }

  for (const pid of affectedPlayers) {
    await recalculatePlayerStats(pid)
  }

  await writeAudit({
    actor,
    action: 'mass_save_tournament_desk',
    entityType: 'tournament',
    entityId: t.id,
    afterData: {
      teamsUpdated: input.teams.length,
      playersUpdated: affectedPlayers.size,
      sourceUrl: input.sourceUrl,
    },
  })

  return {
    ok: true,
    teamsUpdated: input.teams.length,
    playersUpdated: affectedPlayers.size,
  }
}

export async function updateTournamentParticipantStage(
  actor: AdminActor,
  tournamentId: string,
  teamId: string,
  stageId: string | null
) {
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_participant_stage',
      entityId: tournamentId,
      action: 'update',
      payload: { tournamentId, teamId, stageId },
      sourceUrl: t.sourceUrl ?? null,
    })
  }

  await db
    .update(tournamentParticipants)
    .set({ stageId: stageId || null })
    .where(
      and(
        eq(tournamentParticipants.tournamentId, tournamentId),
        eq(tournamentParticipants.teamId, teamId)
      )
    )
  return { ok: true }
}

export async function removeTournamentParticipant(
  actor: AdminActor,
  tournamentId: string,
  teamId: string
) {
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_participant',
      entityId: `${tournamentId}:${teamId}`,
      action: 'update',
      payload: { tournamentId, teamId, operation: 'remove' },
      sourceUrl: t.sourceUrl ?? null,
    })
  }

  await db
    .delete(tournamentParticipants)
    .where(
      and(
        eq(tournamentParticipants.tournamentId, tournamentId),
        eq(tournamentParticipants.teamId, teamId)
      )
    )

  await writeAudit({
    actor,
    action: 'remove_tournament_participant',
    entityType: 'tournament_participant',
    entityId: `${tournamentId}:${teamId}`,
  })
  return { ok: true }
}

export async function toggleTournamentLock(
  actor: AdminActor,
  tournamentId: string,
  locked: boolean
) {
  const db = getDb()
  const [existing] = await db
    .select({ id: tournaments.id, gameId: tournaments.gameId })
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!existing) throw new Error('Tournament not found')
  assertPermission(actor, 'lock_verified', existing.gameId)

  const [updated] = await db
    .update(tournaments)
    .set({ verifiedLocked: locked })
    .where(eq(tournaments.id, tournamentId))
    .returning()

  await writeAudit({
    actor,
    action: locked ? 'lock_tournament' : 'unlock_tournament',
    entityType: 'tournament',
    entityId: tournamentId,
  })
  return updated
}

export async function listAdminUsers(actor: AdminActor) {
  assertPermission(actor, 'manage_users')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const rows = await db
    .select()
    .from(adminUsers)
    .orderBy(asc(adminUsers.createdAt))
  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    displayName: r.displayName,
    publicName: r.publicName ?? null,
    role: r.role,
    assignedGameIds: r.assignedGameIds ?? [],
    allGamesAccess: r.allGamesAccess ?? false,
    customPermissions: (r.customPermissions ?? []) as CmsPermission[],
    revokedPermissions: (r.revokedPermissions ?? []) as CmsPermission[],
    canPublishDirectly: r.canPublishDirectly,
    requireApproval: Boolean(r.requireApproval) || r.role === 'contributor',
    isActive: r.isActive,
    hasPassword: Boolean(r.passwordHash),
    lastLoginAt: r.lastLoginAt,
    createdAt: r.createdAt,
  }))
}

export async function upsertAdminUser(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_users')
  const input = adminUserUpsertSchema.parse(rawInput)
  const db = getDb()
  const cleanEmail = input.email.trim().toLowerCase()
  actorCache.delete(cleanEmail)

  if (actor.role !== 'super_admin') {
    const { canManageRole, getEffectivePermissions } = await import('./rbac')
    if (!canManageRole(actor.role, input.role)) {
      throw new Error(
        `Hierarchy denied: ${actor.role} cannot assign role ${input.role}.`
      )
    }
    const actorPerms = new Set(getEffectivePermissions(actor))
    const escalating = input.customPermissions.filter((p) => !actorPerms.has(p))
    if (escalating.length > 0) {
      throw new Error(
        `Privilege escalation blocked: you cannot grant permissions you do not hold (${escalating.join(', ')}).`
      )
    }
  }
  if (actor.role === 'team_coordinator') {
    if (!COORDINATOR_MANAGED_ROLES.includes(input.role as AdminRole)) {
      throw new Error(
        'Team Coordinators can only create or manage Contributors, Scorers, Roster Editors, Media Curators, and Writers.'
      )
    }
    const forbidden = input.customPermissions.filter((p) =>
      COORDINATOR_FORBIDDEN_PERMISSIONS.includes(p)
    )
    if (forbidden.length > 0) {
      throw new Error(
        `Team Coordinators cannot grant privileged permissions: ${forbidden.join(', ')}`
      )
    }
  }
  if (actor.role === 'game_lead') {
    if (!GAME_LEAD_MANAGED_ROLES.includes(input.role as AdminRole)) {
      throw new Error(
        'Game Leads can only create or manage roles below them (Reviewers, Editors, Scorers, Roster Editors, Codex Editors, Media Curators, Contributors, and Writers).'
      )
    }
    if (input.allGamesAccess) {
      throw new Error(
        'Game Leads cannot grant All Games access. Assign only your own game(s).'
      )
    }
    const forbidden = input.customPermissions.filter((p) =>
      GAME_LEAD_FORBIDDEN_PERMISSIONS.includes(p)
    )
    if (forbidden.length > 0) {
      throw new Error(
        `Game Leads cannot grant restricted permissions: ${forbidden.join(', ')}`
      )
    }
    const allowedGames = new Set(actor.assignedGameIds ?? [])
    if (!actor.allGamesAccess && input.assignedGameIds.length === 0) {
      throw new Error(
        'Game Leads must assign at least one of their allocated games to team members.'
      )
    }
    if (!actor.allGamesAccess) {
      const outside = input.assignedGameIds.filter((gid) => !allowedGames.has(gid))
      if (outside.length > 0) {
        throw new Error(
          'Game Leads can only assign team members to their own allocated game(s).'
        )
      }
    }
  }
  if (
    input.role === 'game_lead' &&
    !input.allGamesAccess &&
    input.assignedGameIds.length === 0
  ) {
    throw new Error(
      'Please assign at least one specific game when creating or updating a Game Lead.'
    )
  }

  const newHash = input.password ? hashAdminPassword(input.password) : undefined

  const existingRows = input.id
    ? await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.id, input.id))
        .limit(1)
    : await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, cleanEmail))
        .limit(1)
  const existing = existingRows[0]
  if (
    existing &&
    actor.role === 'team_coordinator' &&
    !COORDINATOR_MANAGED_ROLES.includes(existing.role as AdminRole)
  ) {
    throw new Error(
      'Team Coordinators cannot modify Lead, Reviewer, Coordinator, or Super Admin accounts.'
    )
  }
  if (existing && actor.role === 'game_lead') {
    if (!GAME_LEAD_MANAGED_ROLES.includes(existing.role as AdminRole)) {
      throw new Error(
        'Game Leads cannot modify Game Lead, Coordinator, Managing Editor, Stats Lead, or Super Admin accounts.'
      )
    }
    if (!actor.allGamesAccess) {
      const allowedGames = new Set(actor.assignedGameIds ?? [])
      const sharesGame =
        !existing.allGamesAccess &&
        (existing.assignedGameIds ?? []).some((gid) => allowedGames.has(gid))
      if (!sharesGame) {
        throw new Error(
          'Game Leads can only manage team members assigned to their own game(s).'
        )
      }
    }
  }
  if (existing && existing.email !== cleanEmail) {
    actorCache.delete(existing.email)
  }

  const baseFields = {
    email: cleanEmail,
    displayName: input.displayName,
    ...(input.publicName !== undefined ? { publicName: input.publicName } : {}),
    role: input.role,
    assignedGameIds: !input.allGamesAccess ? input.assignedGameIds : [],
    allGamesAccess: Boolean(input.allGamesAccess),
    customPermissions: input.customPermissions,
    revokedPermissions: input.revokedPermissions,
    canPublishDirectly: input.role === 'contributor' ? false : input.canPublishDirectly,
    requireApproval: input.role === 'contributor' ? true : input.requireApproval,
    isActive: input.isActive,
  }

  const [saved] = existing
    ? await db
        .update(adminUsers)
        .set({
          ...baseFields,
          ...(newHash ? { passwordHash: newHash } : {}),
        })
        .where(eq(adminUsers.id, existing.id))
        .returning()
    : await db
        .insert(adminUsers)
        .values({
          ...baseFields,
          passwordHash: newHash ?? null,
        })
        .returning()

  await writeAudit({
    actor,
    action: existing ? 'update_admin_user' : 'create_admin_user',
    entityType: 'admin_user',
    entityId: saved.id,
    afterData: {
      ...baseFields,
      passwordUpdated: Boolean(input.password),
    },
  })

  return {
    id: saved.id,
    email: saved.email,
    displayName: saved.displayName,
    role: saved.role,
    assignedGameIds: saved.assignedGameIds ?? [],
    allGamesAccess: saved.allGamesAccess ?? false,
    customPermissions: (saved.customPermissions ?? []) as CmsPermission[],
    revokedPermissions: (saved.revokedPermissions ?? []) as CmsPermission[],
    canPublishDirectly: saved.canPublishDirectly,
    requireApproval:
      Boolean(saved.requireApproval) || saved.role === 'contributor',
    isActive: saved.isActive,
    hasPassword: Boolean(saved.passwordHash),
    lastLoginAt: saved.lastLoginAt,
    createdAt: saved.createdAt,
  }
}

export async function deleteAdminUser(actor: AdminActor, id: string) {
  assertPermission(actor, 'manage_users')
  const db = getDb()
  const [target] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, id))
    .limit(1)
  if (!target) throw new Error('Admin account not found')
  if (actor.id && target.id === actor.id) {
    throw new Error('You cannot delete your own active admin account.')
  }
  if (
    actor.role === 'team_coordinator' &&
    !COORDINATOR_MANAGED_ROLES.includes(target.role as AdminRole)
  ) {
    throw new Error(
      'Team Coordinators cannot delete Lead, Reviewer, Coordinator, or Super Admin accounts.'
    )
  }
  if (actor.role === 'game_lead') {
    if (!GAME_LEAD_MANAGED_ROLES.includes(target.role as AdminRole)) {
      throw new Error(
        'Game Leads cannot delete Game Lead, Coordinator, Managing Editor, Stats Lead, or Super Admin accounts.'
      )
    }
    if (!actor.allGamesAccess) {
      const allowedGames = new Set(actor.assignedGameIds ?? [])
      const sharesGame =
        !target.allGamesAccess &&
        (target.assignedGameIds ?? []).some((gid) => allowedGames.has(gid))
      if (!sharesGame) {
        throw new Error(
          'Game Leads can only remove team members assigned to their own game(s).'
        )
      }
    }
  }
  await db.delete(adminUsers).where(eq(adminUsers.id, id))
  actorCache.delete(target.email)
  await writeAudit({
    actor,
    action: 'delete_admin_user',
    entityType: 'admin_user',
    entityId: id,
    beforeData: { email: target.email, role: target.role },
  })
  return { ok: true }
}

export async function listCreatorsAll(orgId?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [creatorRows, orgRows, gameRows] = await Promise.all([
    orgId
      ? db
          .select()
          .from(orgCreators)
          .where(and(eq(orgCreators.orgId, orgId), isNull(orgCreators.archivedAt)))
          .orderBy(asc(orgCreators.name))
      : db
          .select()
          .from(orgCreators)
          .where(isNull(orgCreators.archivedAt))
          .orderBy(asc(orgCreators.name)),
    db.select().from(orgs),
    db.select().from(games),
  ])
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  return creatorRows.map((c) => ({
    ...c,
    orgName: c.orgId ? (orgMap.get(c.orgId)?.name ?? null) : null,
    orgShortCode: c.orgId ? (orgMap.get(c.orgId)?.shortCode ?? null) : null,
    gameName: c.primaryGameId
      ? (gameMap.get(c.primaryGameId)?.shortName ?? 'General')
      : 'All / IRL',
  }))
}

export async function upsertCreator(actor: AdminActor, rawInput: unknown) {
  const input = createCreatorSchema.parse(rawInput)
  assertPermission(actor, 'manage_creators', input.primaryGameId ?? null)
  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'creator',
      entityId: input.id ?? null,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? null,
    })
  }
  const db = getDb()
  const savedId = input.id ?? defaultUuid()
  const cleanSlug = slugify(input.slug || input.name)
  const linkedPlayer = input.linkedPlayerId
    ? (
        await db
          .select()
          .from(players)
          .where(and(eq(players.id, input.linkedPlayerId), isNull(players.archivedAt)))
          .limit(1)
      )[0] ?? null
    : null

  const values = {
    orgId: input.orgId ?? null,
    primaryGameId: input.primaryGameId ?? linkedPlayer?.gameId ?? null,
    linkedPlayerId: input.linkedPlayerId ?? null,
    slug: cleanSlug,
    name: input.name,
    realName: input.realName ?? linkedPlayer?.realName ?? null,
    category: input.category,
    nationality: input.nationality || linkedPlayer?.nationality || 'India',
    photoUrl: input.photoUrl ?? linkedPlayer?.photoUrl ?? null,
    galleryUrls: input.galleryUrls,
    bio: input.bio ?? linkedPlayer?.bio ?? null,
    socials:
      Object.keys(input.socials ?? {}).length > 0
        ? input.socials
        : (linkedPlayer?.socials ?? {}),
    primaryPlatform: input.primaryPlatform ?? null,
    peakViewersWeek: input.peakViewersWeek ?? 0,
    peakViewersMonth: input.peakViewersMonth ?? 0,
    avgViewersWeek: input.avgViewersWeek ?? 0,
    avgViewersMonth: input.avgViewersMonth ?? 0,
    hoursWatchedWeek: input.hoursWatchedWeek ?? 0,
    hoursWatchedMonth: input.hoursWatchedMonth ?? 0,
    isFeaturedTrending: input.isFeaturedTrending ?? false,
    status: input.status,
    sourceUrl: input.sourceUrl ?? null,
  }

  const claimReservation = await reserveSocialIdentityClaims(
    'creator',
    savedId,
    values.socials
  )
  const socialWarnings = claimReservation.crossTypeMatches
  let saved: typeof orgCreators.$inferSelect | undefined
  try {
    const [row] = input.id
      ? await db
          .update(orgCreators)
          .set(values)
          .where(eq(orgCreators.id, input.id))
          .returning()
      : await db
          .insert(orgCreators)
          .values({ ...values, id: savedId })
          .returning()
    saved = row
  } catch (error) {
    await claimReservation.rollback()
    throw error
  }
  await claimReservation.commit()

  await writeAudit({
    actor,
    action: input.id ? 'update_creator' : 'create_creator',
    entityType: 'org_creator',
    entityId: saved.id,
    afterData: values,
  })
  return { ...saved, socialIdentityWarnings: socialWarnings }
}

export async function removeCreatorFromOrg(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = removeCreatorFromOrgSchema.parse(rawInput)
  const db = getDb()
  const [existing] = await db
    .select()
    .from(orgCreators)
    .where(and(eq(orgCreators.id, input.creatorId), isNull(orgCreators.archivedAt)))
    .limit(1)
  if (!existing) {
    throw new Error('Creator not found')
  }

  if (
    !hasPermission(actor, 'manage_creators') &&
    !hasPermission(actor, 'manage_orgs')
  ) {
    throw new Error(
      `Permission denied: ${actor.role} cannot remove creators from organizations`
    )
  }
  if (existing.primaryGameId && !canAccessGame(actor, existing.primaryGameId)) {
    throw new Error(
      'Permission denied: Game Editor is not assigned to this game (enable All Games access in Team & Roles to grant full access)'
    )
  }

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'creator',
      entityId: existing.id,
      action: 'update',
      payload: {
        id: existing.id,
        orgId: null,
        primaryGameId: existing.primaryGameId,
        slug: existing.slug,
        name: existing.name,
        realName: existing.realName,
        category: existing.category,
        nationality: existing.nationality,
        photoUrl: existing.photoUrl,
        galleryUrls: existing.galleryUrls ?? [],
        bio: existing.bio,
        socials: existing.socials ?? {},
        status: existing.status,
        sourceUrl: existing.sourceUrl,
      },
      sourceUrl: existing.sourceUrl ?? null,
    })
  }

  const [updated] = await db
    .update(orgCreators)
    .set({ orgId: null })
    .where(and(eq(orgCreators.id, existing.id), eq(orgCreators.orgId, input.orgId)))
    .returning()

  await writeAudit({
    actor,
    action: 'remove_creator_from_org',
    entityType: 'org_creator',
    entityId: existing.id,
    beforeData: { orgId: existing.orgId },
    afterData: { orgId: null, removedFromOrgId: input.orgId },
  })
  return updated ?? { ...existing, orgId: null }
}

export async function archiveEntity(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'archive_entity')
  const input = archiveEntitySchema.parse(rawInput)
  const db = getDb()
  const archivedAt = input.restore ? null : new Date()

  const tableMap = {
    org: orgs,
    team: teams,
    player: players,
    creator: orgCreators,
    tournament: tournaments,
    codex_entry: gameCodexEntries,
  } as const
  const table = tableMap[input.entityType]
  const identityType =
    input.entityType === 'org' ||
    input.entityType === 'player' ||
    input.entityType === 'creator'
      ? input.entityType
      : null
  let claimReservation:
    | Awaited<ReturnType<typeof reserveSocialIdentityClaims>>
    | null = null
  let socials: SocialProfiles | null = null

  if (identityType === 'org') {
    const [row] = await db
      .select({ socials: orgs.socials })
      .from(orgs)
      .where(eq(orgs.id, input.id))
      .limit(1)
    if (!row) throw new Error('org record not found')
    socials = row.socials
  } else if (identityType === 'player') {
    const [row] = await db
      .select({ socials: players.socials })
      .from(players)
      .where(eq(players.id, input.id))
      .limit(1)
    if (!row) throw new Error('player record not found')
    socials = row.socials
  } else if (identityType === 'creator') {
    const [row] = await db
      .select({ socials: orgCreators.socials })
      .from(orgCreators)
      .where(eq(orgCreators.id, input.id))
      .limit(1)
    if (!row) throw new Error('creator record not found')
    socials = row.socials
  }

  if (input.restore && identityType) {
    claimReservation = await reserveSocialIdentityClaims(
      identityType,
      input.id,
      socials
    )
  }

  let updated
  try {
    ;[updated] = await db
      .update(table)
      .set({ archivedAt })
      .where(eq(table.id, input.id))
      .returning()
  } catch (error) {
    if (claimReservation) await claimReservation.rollback()
    throw error
  }

  if (!updated) {
    if (claimReservation) await claimReservation.rollback()
    throw new Error(`${input.entityType} record not found`)
  }
  if (claimReservation) {
    await claimReservation.commit()
  } else if (identityType) {
    await setSocialIdentityClaimsActive(identityType, input.id, false, socials)
  }

  await writeAudit({
    actor,
    action: input.restore ? `restore_${input.entityType}` : `archive_${input.entityType}`,
    entityType: input.entityType,
    entityId: input.id,
  })
  return { ok: true, archivedAt }
}

function mergeUniqueStrings(primary: string[] | null | undefined, duplicate: string[] | null | undefined) {
  return Array.from(new Set([...(primary ?? []), ...(duplicate ?? [])].filter(Boolean)))
}

export async function mergeSocialIdentityEntities(
  actor: AdminActor,
  rawInput: {
    entityType?: unknown
    primaryId?: unknown
    duplicateId?: unknown
    confirmed?: unknown
  }
) {
  assertSuperAdmin(actor)
  const { entityType, primaryId, duplicateId, confirmed } = rawInput
  if (confirmed !== true) throw new Error('Explicit merge confirmation is required.')
  if (entityType !== 'org' && entityType !== 'player' && entityType !== 'creator') {
    throw new Error('Choose an organization, player, or creator merge.')
  }
  if (
    typeof primaryId !== 'string' ||
    typeof duplicateId !== 'string' ||
    !primaryId ||
    !duplicateId ||
    primaryId === duplicateId
  ) {
    throw new Error('Provide distinct primary and duplicate record IDs.')
  }

  const db = getDb()
  if (entityType === 'org') {
    const [primary, duplicate] = await Promise.all([
      db.select().from(orgs).where(and(eq(orgs.id, primaryId), isNull(orgs.archivedAt))).limit(1),
      db.select().from(orgs).where(and(eq(orgs.id, duplicateId), isNull(orgs.archivedAt))).limit(1),
    ])
    const keep = primary[0]
    const merge = duplicate[0]
    if (!keep || !merge) throw new Error('Both organizations must be active.')
    if (getSharedSocialIdentities(keep.socials, merge.socials).length === 0) {
      throw new Error('These organizations do not share a normalized social account.')
    }

    const mergedSocials = mergeSocialProfiles(keep.socials, merge.socials)
    const [keepTeams, duplicateTeams] = await Promise.all([
      db.select({ gameId: teams.gameId, slug: teams.slug }).from(teams)
        .where(and(eq(teams.orgId, keep.id), isNull(teams.archivedAt))),
      db.select({ gameId: teams.gameId, slug: teams.slug }).from(teams)
        .where(and(eq(teams.orgId, merge.id), isNull(teams.archivedAt))),
    ])
    const keptTeamKeys = new Set(keepTeams.map((team) => `${team.gameId}:${team.slug.toLowerCase()}`))
    if (duplicateTeams.some((team) => keptTeamKeys.has(`${team.gameId}:${team.slug.toLowerCase()}`))) {
      throw new Error('Resolve same-game duplicate team divisions before merging these organizations.')
    }

    await mergeSocialIdentityClaims('org', keep.id, merge.id)
    await db.update(orgAliases).set({ orgId: keep.id }).where(eq(orgAliases.orgId, merge.id))
    await db.update(teams).set({ orgId: keep.id }).where(eq(teams.orgId, merge.id))
    await db.update(players).set({ currentOrgId: keep.id }).where(eq(players.currentOrgId, merge.id))
    await db.update(rosterTenures).set({ orgId: keep.id }).where(eq(rosterTenures.orgId, merge.id))
    await db.update(transfers).set({ fromOrgId: keep.id }).where(eq(transfers.fromOrgId, merge.id))
    await db.update(transfers).set({ toOrgId: keep.id }).where(eq(transfers.toOrgId, merge.id))
    await db.update(orgCreators).set({ orgId: keep.id }).where(eq(orgCreators.orgId, merge.id))
    await db.update(tournamentParticipants).set({ orgId: keep.id }).where(eq(tournamentParticipants.orgId, merge.id))
    await db.update(playerTournamentStats).set({ orgId: keep.id }).where(eq(playerTournamentStats.orgId, merge.id))
    await db.update(earningsLedger).set({ orgId: keep.id }).where(eq(earningsLedger.orgId, merge.id))
    await db.update(communitySubmissions).set({ entityId: keep.id, entityName: keep.name })
      .where(and(eq(communitySubmissions.entityType, 'org'), eq(communitySubmissions.entityId, merge.id)))
    await db.update(reviewQueue).set({ entityId: keep.id })
      .where(and(eq(reviewQueue.entityType, 'org'), eq(reviewQueue.entityId, merge.id)))

    const aliasExists = await db.select({ id: orgAliases.id }).from(orgAliases)
      .where(and(eq(orgAliases.orgId, keep.id), eq(orgAliases.aliasName, merge.name))).limit(1)
    if (!aliasExists[0] && keep.name.toLowerCase() !== merge.name.toLowerCase()) {
      await db.insert(orgAliases).values({ orgId: keep.id, aliasName: merge.name })
    }
    await db.update(orgs).set({
      country: keep.country || merge.country,
      foundedYear: keep.foundedYear ?? merge.foundedYear,
      disbandedYear: keep.disbandedYear ?? merge.disbandedYear,
      headquarters: keep.headquarters || merge.headquarters,
      ceo: keep.ceo || merge.ceo,
      founders: mergeUniqueStrings(keep.founders, merge.founders),
      sponsors: mergeUniqueStrings(keep.sponsors, merge.sponsors),
      logoUrl: keep.logoUrl || merge.logoUrl,
      bannerUrl: keep.bannerUrl || merge.bannerUrl,
      galleryUrls: [...keep.galleryUrls, ...merge.galleryUrls.filter((item) =>
        !keep.galleryUrls.some((existing) => existing.url === item.url)
      )],
      websiteUrl: keep.websiteUrl || merge.websiteUrl,
      bio: keep.bio || merge.bio,
      socials: mergedSocials,
      isVerified: keep.isVerified || merge.isVerified,
      isEwcPartner: keep.isEwcPartner || merge.isEwcPartner,
      ewcPartnerYear: keep.ewcPartnerYear ?? merge.ewcPartnerYear,
      updatedByEmail: actor.email,
    }).where(eq(orgs.id, keep.id))
    await db.update(orgs).set({ archivedAt: new Date() }).where(eq(orgs.id, merge.id))
    await setSocialIdentityClaimsActive('org', merge.id, false, merge.socials)
    await writeAudit({
      actor,
      action: 'merge_social_duplicate_org',
      entityType: 'org',
      entityId: keep.id,
      beforeData: { duplicateId: merge.id, duplicateName: merge.name },
      afterData: { primaryId: keep.id, primaryName: keep.name },
    })
    return { ok: true, entityType, primaryId: keep.id, archivedDuplicateId: merge.id }
  }

  if (entityType === 'player') {
    const [primary, duplicate] = await Promise.all([
      db.select().from(players).where(and(eq(players.id, primaryId), isNull(players.archivedAt))).limit(1),
      db.select().from(players).where(and(eq(players.id, duplicateId), isNull(players.archivedAt))).limit(1),
    ])
    const keep = primary[0]
    const merge = duplicate[0]
    if (!keep || !merge) throw new Error('Both players must be active.')
    if (keep.gameId !== merge.gameId) throw new Error('Player profiles from different games cannot be merged.')
    if (getSharedSocialIdentities(keep.socials, merge.socials).length === 0) {
      throw new Error('These players do not share a normalized social account.')
    }

    const [keepTournamentStats, duplicateTournamentStats, keepMatchStats, duplicateMatchStats] =
      await Promise.all([
        db.select({ tournamentId: playerTournamentStats.tournamentId }).from(playerTournamentStats)
          .where(eq(playerTournamentStats.playerId, keep.id)),
        db.select({ tournamentId: playerTournamentStats.tournamentId }).from(playerTournamentStats)
          .where(eq(playerTournamentStats.playerId, merge.id)),
        db.select({ matchId: playerMatchStats.matchId }).from(playerMatchStats)
          .where(eq(playerMatchStats.playerId, keep.id)),
        db.select({ matchId: playerMatchStats.matchId }).from(playerMatchStats)
          .where(eq(playerMatchStats.playerId, merge.id)),
      ])
    const keptTournaments = new Set(keepTournamentStats.map((row) => row.tournamentId))
    const keptMatches = new Set(keepMatchStats.map((row) => row.matchId))
    if (duplicateTournamentStats.some((row) => keptTournaments.has(row.tournamentId)) ||
        duplicateMatchStats.some((row) => keptMatches.has(row.matchId))) {
      throw new Error('Resolve overlapping match or tournament stats before merging these players.')
    }

    const mergedSocials = mergeSocialProfiles(keep.socials, merge.socials)
    const mergedAchievements = [
      ...keep.achievements,
      ...merge.achievements.filter((item) =>
        !keep.achievements.some((existing) =>
          existing.title.toLowerCase() === item.title.toLowerCase() &&
          existing.year === item.year
        )
      ),
    ]
    await mergeSocialIdentityClaims('player', keep.id, merge.id)
    await db.update(rosterTenures).set({ playerId: keep.id }).where(eq(rosterTenures.playerId, merge.id))
    await db.update(transfers).set({ playerId: keep.id }).where(eq(transfers.playerId, merge.id))
    await db.update(playerTournamentStats).set({ playerId: keep.id }).where(eq(playerTournamentStats.playerId, merge.id))
    await db.update(playerMatchStats).set({ playerId: keep.id }).where(eq(playerMatchStats.playerId, merge.id))
    await db.update(rankingEntries).set({ playerId: keep.id }).where(eq(rankingEntries.playerId, merge.id))
    await db.update(earningsLedger).set({ playerId: keep.id }).where(eq(earningsLedger.playerId, merge.id))
    await db.update(orgCreators).set({ linkedPlayerId: keep.id }).where(eq(orgCreators.linkedPlayerId, merge.id))
    await db.update(pickemPicks).set({ predictedMvpPlayerId: keep.id })
      .where(eq(pickemPicks.predictedMvpPlayerId, merge.id))
    await db.update(predictionOptions).set({ playerId: keep.id })
      .where(eq(predictionOptions.playerId, merge.id))
    await db.update(communitySubmissions).set({ entityId: keep.id, entityName: keep.ign })
      .where(and(eq(communitySubmissions.entityType, 'player'), eq(communitySubmissions.entityId, merge.id)))
    await db.update(reviewQueue).set({ entityId: keep.id })
      .where(and(eq(reviewQueue.entityType, 'player'), eq(reviewQueue.entityId, merge.id)))
    await db.update(players).set({
      realName: keep.realName || merge.realName,
      nationality: keep.nationality || merge.nationality,
      dateOfBirth: keep.dateOfBirth || merge.dateOfBirth,
      currentOrgId: keep.currentOrgId ?? merge.currentOrgId,
      currentTeamId: keep.currentTeamId ?? merge.currentTeamId,
      photoUrl: keep.photoUrl || merge.photoUrl,
      galleryUrls: [...keep.galleryUrls, ...merge.galleryUrls.filter((item) =>
        !keep.galleryUrls.some((existing) => existing.url === item.url)
      )],
      videoUrls: [...keep.videoUrls, ...merge.videoUrls.filter((item) =>
        !keep.videoUrls.some((existing) => existing.url === item.url)
      )],
      bio: keep.bio || merge.bio,
      socials: mergedSocials,
      achievements: mergedAchievements,
      gearConfig: { ...merge.gearConfig, ...keep.gearConfig },
      baselineElims: keep.baselineElims || merge.baselineElims,
      baselineMatches: keep.baselineMatches || merge.baselineMatches,
      statsSourceNote: keep.statsSourceNote || merge.statsSourceNote,
      statsSourceUrls: mergeUniqueStrings(keep.statsSourceUrls, merge.statsSourceUrls),
      updatedByEmail: actor.email,
    }).where(eq(players.id, keep.id))
    await db.update(players).set({ archivedAt: new Date(), status: 'retired' }).where(eq(players.id, merge.id))
    await setSocialIdentityClaimsActive('player', merge.id, false, merge.socials)
    await recalculatePlayerStats(keep.id)
    await writeAudit({
      actor,
      action: 'merge_social_duplicate_player',
      entityType: 'player',
      entityId: keep.id,
      beforeData: { duplicateId: merge.id, duplicateIgn: merge.ign },
      afterData: { primaryId: keep.id, primaryIgn: keep.ign },
    })
    return { ok: true, entityType, primaryId: keep.id, archivedDuplicateId: merge.id }
  }

  const [primary, duplicate] = await Promise.all([
    db.select().from(orgCreators).where(and(eq(orgCreators.id, primaryId), isNull(orgCreators.archivedAt))).limit(1),
    db.select().from(orgCreators).where(and(eq(orgCreators.id, duplicateId), isNull(orgCreators.archivedAt))).limit(1),
  ])
  const keep = primary[0]
  const merge = duplicate[0]
  if (!keep || !merge) throw new Error('Both creators must be active.')
  if (getSharedSocialIdentities(keep.socials, merge.socials).length === 0) {
    throw new Error('These creators do not share a normalized social account.')
  }
  if (keep.orgId && merge.orgId && keep.orgId !== merge.orgId) {
    throw new Error('Resolve the different organization links before merging these creators.')
  }
  if (keep.primaryGameId && merge.primaryGameId && keep.primaryGameId !== merge.primaryGameId) {
    throw new Error('Resolve the different primary games before merging these creators.')
  }
  if (keep.linkedPlayerId && merge.linkedPlayerId && keep.linkedPlayerId !== merge.linkedPlayerId) {
    throw new Error('Resolve the different linked players before merging these creators.')
  }

  const mergedSocials = mergeSocialProfiles(keep.socials, merge.socials)
  const [keepAudience, duplicateAudience, keepConnections, duplicateConnections] =
    await Promise.all([
      db.select().from(creatorAudienceMetrics).where(eq(creatorAudienceMetrics.creatorId, keep.id)),
      db.select().from(creatorAudienceMetrics).where(eq(creatorAudienceMetrics.creatorId, merge.id)),
      db.select().from(creatorPlatformConnections).where(eq(creatorPlatformConnections.creatorId, keep.id)),
      db.select().from(creatorPlatformConnections).where(eq(creatorPlatformConnections.creatorId, merge.id)),
    ])
  const keepAudienceByPlatform = new Map(keepAudience.map((row) => [row.platform, row]))
  const keepConnectionsByPlatform = new Map(keepConnections.map((row) => [row.platform, row]))
  for (const row of duplicateAudience) {
    const existing = keepAudienceByPlatform.get(row.platform)
    if (!existing) {
      await db.update(creatorAudienceMetrics).set({ creatorId: keep.id })
        .where(eq(creatorAudienceMetrics.id, row.id))
    } else {
      const newest = row.updatedAt > existing.updatedAt ? row : existing
      await db.update(creatorAudienceMetrics).set({
        count: newest.count,
        source: newest.source,
        updatedAt: newest.updatedAt,
      }).where(eq(creatorAudienceMetrics.id, existing.id))
      await db.delete(creatorAudienceMetrics).where(eq(creatorAudienceMetrics.id, row.id))
    }
  }
  for (const row of duplicateConnections) {
    const existing = keepConnectionsByPlatform.get(row.platform)
    if (!existing) {
      await db.update(creatorPlatformConnections).set({ creatorId: keep.id })
        .where(eq(creatorPlatformConnections.id, row.id))
    } else if (row.updatedAt > existing.updatedAt) {
      await db.update(creatorPlatformConnections).set({
        providerUserId: row.providerUserId,
        accessTokenEncrypted: row.accessTokenEncrypted,
        refreshTokenEncrypted: row.refreshTokenEncrypted,
        tokenExpiresAt: row.tokenExpiresAt,
        updatedAt: row.updatedAt,
      }).where(eq(creatorPlatformConnections.id, existing.id))
      await db.delete(creatorPlatformConnections).where(eq(creatorPlatformConnections.id, row.id))
    } else {
      await db.delete(creatorPlatformConnections).where(eq(creatorPlatformConnections.id, row.id))
    }
  }
  await mergeSocialIdentityClaims('creator', keep.id, merge.id)
  await db.update(creatorViewershipSnapshots).set({ creatorId: keep.id })
    .where(eq(creatorViewershipSnapshots.creatorId, merge.id))
  await db.update(creatorPlatformOAuthStates).set({ creatorId: keep.id })
    .where(eq(creatorPlatformOAuthStates.creatorId, merge.id))
  await db.update(reviewQueue).set({ entityId: keep.id })
    .where(and(eq(reviewQueue.entityType, 'creator'), eq(reviewQueue.entityId, merge.id)))
  await db.update(orgCreators).set({
    orgId: keep.orgId ?? merge.orgId,
    primaryGameId: keep.primaryGameId ?? merge.primaryGameId,
    linkedPlayerId: keep.linkedPlayerId ?? merge.linkedPlayerId,
    realName: keep.realName || merge.realName,
    nationality: keep.nationality || merge.nationality,
    photoUrl: keep.photoUrl || merge.photoUrl,
    galleryUrls: [...keep.galleryUrls, ...merge.galleryUrls.filter((item) =>
      !keep.galleryUrls.some((existing) => existing.url === item.url)
    )],
    bio: keep.bio || merge.bio,
    socials: mergedSocials,
    primaryPlatform: keep.primaryPlatform || merge.primaryPlatform,
    peakViewersWeek: Math.max(keep.peakViewersWeek, merge.peakViewersWeek),
    peakViewersMonth: Math.max(keep.peakViewersMonth, merge.peakViewersMonth),
    avgViewersWeek: Math.max(keep.avgViewersWeek, merge.avgViewersWeek),
    avgViewersMonth: Math.max(keep.avgViewersMonth, merge.avgViewersMonth),
    hoursWatchedWeek: Math.max(keep.hoursWatchedWeek, merge.hoursWatchedWeek),
    hoursWatchedMonth: Math.max(keep.hoursWatchedMonth, merge.hoursWatchedMonth),
    isFeaturedTrending: keep.isFeaturedTrending || merge.isFeaturedTrending,
    sourceUrl: keep.sourceUrl || merge.sourceUrl,
  }).where(eq(orgCreators.id, keep.id))
  await db.update(orgCreators).set({ archivedAt: new Date(), status: 'former' })
    .where(eq(orgCreators.id, merge.id))
  await setSocialIdentityClaimsActive('creator', merge.id, false, merge.socials)
  await writeAudit({
    actor,
    action: 'merge_social_duplicate_creator',
    entityType: 'creator',
    entityId: keep.id,
    beforeData: { duplicateId: merge.id, duplicateName: merge.name },
    afterData: { primaryId: keep.id, primaryName: keep.name },
  })
  return { ok: true, entityType, primaryId: keep.id, archivedDuplicateId: merge.id }
}

export async function listArchivedEntities(
  actor: AdminActor,
  entityType?: 'org' | 'team' | 'player' | 'creator' | 'tournament' | 'codex_entry'
) {
  assertPermission(actor, 'archive_entity')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const items: {
    id: string
    entityType: 'org' | 'team' | 'player' | 'creator' | 'tournament' | 'codex_entry'
    name: string
    subtitle: string
    archivedAt: Date
  }[] = []

  if (!entityType || entityType === 'org') {
    const rows = await db
      .select({
        id: orgs.id,
        name: orgs.name,
        shortCode: orgs.shortCode,
        archivedAt: orgs.archivedAt,
      })
      .from(orgs)
      .where(isNotNull(orgs.archivedAt))
      .orderBy(desc(orgs.archivedAt))
    for (const r of rows) {
      if (r.archivedAt) {
        items.push({
          id: r.id,
          entityType: 'org',
          name: `${r.name} [${r.shortCode}]`,
          subtitle: 'Organization',
          archivedAt: r.archivedAt,
        })
      }
    }
  }

  if (!entityType || entityType === 'team') {
    const rows = await db
      .select({
        id: teams.id,
        name: teams.name,
        tag: teams.tag,
        archivedAt: teams.archivedAt,
      })
      .from(teams)
      .where(isNotNull(teams.archivedAt))
      .orderBy(desc(teams.archivedAt))
    for (const r of rows) {
      if (r.archivedAt) {
        items.push({
          id: r.id,
          entityType: 'team',
          name: `${r.name} [${r.tag}]`,
          subtitle: 'Team',
          archivedAt: r.archivedAt,
        })
      }
    }
  }

  if (!entityType || entityType === 'player') {
    const rows = await db
      .select({
        id: players.id,
        ign: players.ign,
        realName: players.realName,
        archivedAt: players.archivedAt,
      })
      .from(players)
      .where(isNotNull(players.archivedAt))
      .orderBy(desc(players.archivedAt))
    for (const r of rows) {
      if (r.archivedAt) {
        items.push({
          id: r.id,
          entityType: 'player',
          name: r.ign,
          subtitle: r.realName ?? 'Player',
          archivedAt: r.archivedAt,
        })
      }
    }
  }

  if (!entityType || entityType === 'creator') {
    const rows = await db
      .select({
        id: orgCreators.id,
        name: orgCreators.name,
        category: orgCreators.category,
        archivedAt: orgCreators.archivedAt,
      })
      .from(orgCreators)
      .where(isNotNull(orgCreators.archivedAt))
      .orderBy(desc(orgCreators.archivedAt))
    for (const r of rows) {
      if (r.archivedAt) {
        items.push({
          id: r.id,
          entityType: 'creator',
          name: r.name,
          subtitle: r.category,
          archivedAt: r.archivedAt,
        })
      }
    }
  }

  if (!entityType || entityType === 'tournament') {
    const rows = await db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        tier: tournaments.tier,
        archivedAt: tournaments.archivedAt,
      })
      .from(tournaments)
      .where(isNotNull(tournaments.archivedAt))
      .orderBy(desc(tournaments.archivedAt))
    for (const r of rows) {
      if (r.archivedAt) {
        items.push({
          id: r.id,
          entityType: 'tournament',
          name: r.name,
          subtitle: r.tier,
          archivedAt: r.archivedAt,
        })
      }
    }
  }

  if (!entityType || entityType === 'codex_entry') {
    const rows = await db
      .select({
        id: gameCodexEntries.id,
        name: gameCodexEntries.name,
        subCategory: gameCodexEntries.subCategory,
        archivedAt: gameCodexEntries.archivedAt,
      })
      .from(gameCodexEntries)
      .where(isNotNull(gameCodexEntries.archivedAt))
      .orderBy(desc(gameCodexEntries.archivedAt))
    for (const r of rows) {
      if (r.archivedAt) {
        items.push({
          id: r.id,
          entityType: 'codex_entry',
          name: r.name,
          subtitle: r.subCategory ?? 'Game Codex Item',
          archivedAt: r.archivedAt,
        })
      }
    }
  }

  return items.sort(
    (a, b) => b.archivedAt.getTime() - a.archivedAt.getTime()
  )
}

export async function listNavigationItemsAll() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  return db
    .select()
    .from(navigationItems)
    .orderBy(asc(navigationItems.location), asc(navigationItems.sortOrder))
}

export async function upsertNavigationItem(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_site')
  const input = upsertNavItemSchema.parse(rawInput)
  const db = getDb()
  const values = {
    label: input.label,
    href: input.href,
    location: input.location,
    badgeText: input.badgeText ?? null,
    sortOrder: input.sortOrder,
    isVisible: input.isVisible,
    openInNewTab: input.openInNewTab,
  }
  const [saved] = input.id
    ? await db
        .update(navigationItems)
        .set(values)
        .where(eq(navigationItems.id, input.id))
        .returning()
    : await db.insert(navigationItems).values(values).returning()

  await writeAudit({
    actor,
    action: input.id ? 'update_nav_item' : 'create_nav_item',
    entityType: 'navigation_item',
    entityId: saved.id,
    afterData: values,
  })
  return saved
}

export async function deleteNavigationItem(actor: AdminActor, id: string) {
  assertPermission(actor, 'manage_site')
  const db = getDb()
  await db.delete(navigationItems).where(eq(navigationItems.id, id))
  await writeAudit({
    actor,
    action: 'delete_nav_item',
    entityType: 'navigation_item',
    entityId: id,
  })
  return { ok: true }
}

export async function listRankingsAdmin(gameId?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [snaps, entries, teamRows, playerRows, gameRows] = await Promise.all([
    gameId
      ? db
          .select()
          .from(rankingsSnapshots)
          .where(eq(rankingsSnapshots.gameId, gameId))
          .orderBy(desc(rankingsSnapshots.publishedAt))
      : db
          .select()
          .from(rankingsSnapshots)
          .orderBy(desc(rankingsSnapshots.publishedAt))
          .limit(30),
    db.select().from(rankingEntries).orderBy(asc(rankingEntries.rank)),
    db.select().from(teams).where(isNull(teams.archivedAt)),
    db.select().from(players).where(isNull(players.archivedAt)),
    db.select().from(games),
  ])
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const playerMap = new Map(playerRows.map((p) => [p.id, p]))
  const gameMap = new Map(gameRows.map((g) => [g.id, g]))

  return snaps.map((s) => ({
    ...s,
    gameName: gameMap.get(s.gameId)?.shortName ?? 'Game',
    entries: entries
      .filter((e) => e.snapshotId === s.id)
      .map((e) => ({
        ...e,
        teamName: e.teamId ? (teamMap.get(e.teamId)?.name ?? null) : null,
        playerIgn: e.playerId ? (playerMap.get(e.playerId)?.ign ?? null) : null,
      })),
  }))
}

export async function saveRankingSnapshot(actor: AdminActor, rawInput: unknown) {
  const input = saveRankingSnapshotSchema.parse(rawInput)
  assertPermission(actor, 'manage_rankings', input.gameId)
  const db = getDb()

  await db
    .update(rankingsSnapshots)
    .set({ isLatest: false })
    .where(
      and(
        eq(rankingsSnapshots.gameId, input.gameId),
        eq(rankingsSnapshots.boardType, input.boardType),
        eq(rankingsSnapshots.circuitName, input.circuitName)
      )
    )

  const [snapshot] = await db
    .insert(rankingsSnapshots)
    .values({
      gameId: input.gameId,
      boardType: input.boardType,
      circuitName: input.circuitName,
      snapshotLabel: input.snapshotLabel,
      decayPercent: input.decayPercent,
      isLatest: true,
    })
    .returning()

  await insertInChunks(
    input.entries.map((entry) => ({
      snapshotId: snapshot.id,
      teamId: entry.teamId ?? null,
      playerId: entry.playerId ?? null,
      rank: entry.rank,
      previousRank: entry.previousRank ?? null,
      points: entry.points,
      eventsCount: entry.eventsCount,
    })),
    (chunk) => db.insert(rankingEntries).values(chunk),
    8
  )

  await writeAudit({
    actor,
    action: 'publish_ranking_snapshot',
    entityType: 'ranking_snapshot',
    entityId: snapshot.id,
    afterData: {
      gameId: input.gameId,
      circuitName: input.circuitName,
      snapshotLabel: input.snapshotLabel,
      entryCount: input.entries.length,
    },
  })
  return snapshot
}

export async function listLiveStreamsAdmin() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [streamRows, tournamentRows] = await Promise.all([
    db.select().from(liveStreams).orderBy(desc(liveStreams.updatedAt)),
    db.select().from(tournaments).where(isNull(tournaments.archivedAt)),
  ])
  const tourneyMap = new Map(tournamentRows.map((t) => [t.id, t]))
  return streamRows.map((s) => ({
    ...s,
    tournamentName: s.tournamentId
      ? (tourneyMap.get(s.tournamentId)?.name ?? null)
      : null,
  }))
}

export async function upsertLiveStream(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_streams')
  const input = upsertLiveStreamSchema.parse(rawInput)
  const db = getDb()
  const values = {
    tournamentId: input.tournamentId ?? null,
    title: input.title,
    platform: input.platform,
    channelName: input.channelName,
    embedUrl: input.embedUrl,
    streamUrl: input.streamUrl,
    isOfficial: input.isOfficial,
    isLive: input.isLive,
    currentViewers: input.currentViewers,
    peakViewers: input.peakViewers,
    updatedAt: new Date(),
  }
  const [saved] = input.id
    ? await db
        .update(liveStreams)
        .set(values)
        .where(eq(liveStreams.id, input.id))
        .returning()
    : await db.insert(liveStreams).values(values).returning()

  // Auto-sync tournament peak_viewers whenever a stream sets a new high
  if (input.tournamentId && (input.peakViewers ?? 0) > 0) {
    const [tRow] = await db
      .select({ peakViewers: tournaments.peakViewers })
      .from(tournaments)
      .where(eq(tournaments.id, input.tournamentId))
      .limit(1)
    if (tRow && input.peakViewers > (tRow.peakViewers ?? 0)) {
      await db
        .update(tournaments)
        .set({
          peakViewers: input.peakViewers,
          viewershipSource: 'live_stream',
          viewershipUpdatedAt: new Date(),
        })
        .where(eq(tournaments.id, input.tournamentId))
    }
  }

  await writeAudit({
    actor,
    action: input.id ? 'update_live_stream' : 'create_live_stream',
    entityType: 'live_stream',
    entityId: saved.id,
    afterData: values,
  })
  return saved
}

export async function deleteLiveStream(actor: AdminActor, id: string) {
  assertPermission(actor, 'manage_streams')
  const db = getDb()
  await db.delete(liveStreams).where(eq(liveStreams.id, id))
  await writeAudit({
    actor,
    action: 'delete_live_stream',
    entityType: 'live_stream',
    entityId: id,
  })
  return { ok: true }
}

export async function listTransfersFull(limitCount = 100) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [trRows, gameRows, playerRows, orgRows, teamRows] = await Promise.all([
    db
      .select()
      .from(transfers)
      .orderBy(desc(transfers.announcedAt))
      .limit(limitCount),
    db.select().from(games),
    db.select().from(players),
    db.select().from(orgs),
    db.select().from(teams),
  ])

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const playerMap = new Map(playerRows.map((p) => [p.id, p]))
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))

  return trRows.map((tr) => {
    const g = gameMap.get(tr.gameId)
    const p = playerMap.get(tr.playerId)
    const fromOrg = tr.fromOrgId ? orgMap.get(tr.fromOrgId) : null
    const toOrg = tr.toOrgId ? orgMap.get(tr.toOrgId) : null
    const fromTeam = tr.fromTeamId ? teamMap.get(tr.fromTeamId) : null
    const toTeam = tr.toTeamId ? teamMap.get(tr.toTeamId) : null

    return {
      id: tr.id,
      gameSlug: g?.slug ?? 'game',
      gameName: g?.shortName ?? 'Game',
      playerId: tr.playerId,
      playerIgn: p?.ign ?? 'Player',
      fromLabel:
        fromOrg?.name ?? fromTeam?.name ?? 'Free Agent',
      toLabel:
        toOrg?.name ?? toTeam?.name ?? 'Free Agent',
      transferType: tr.transferType,
      credibility: tr.credibility,
      summary: tr.summary,
      sourceUrl: tr.sourceUrl,
      announcedAt: tr.announcedAt.toISOString(),
    }
  })
}

export async function upsertTournamentStage(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = tournamentStageUpsertSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_stage',
      entityId: input.id ?? t.id,
      action: input.id ? 'update' : 'create',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: t.sourceUrl ?? null,
    })
  }

  const values = {
    tournamentId: t.id,
    name: input.name,
    stageType: input.stageType,
    qualifyCount: input.qualifyCount ?? null,
    advancementZones:
      input.advancementZones && input.advancementZones.length > 0
        ? input.advancementZones
        : null,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
  }

  const [saved] = input.id
    ? await db
        .update(tournamentStages)
        .set(values)
        .where(
          and(
            eq(tournamentStages.id, input.id),
            eq(tournamentStages.tournamentId, t.id)
          )
        )
        .returning()
    : await db.insert(tournamentStages).values(values).returning()
  if (!saved) throw new Error('Stage not found for this tournament')

  await writeAudit({
    actor,
    action: input.id ? 'update_tournament_stage' : 'create_tournament_stage',
    entityType: 'tournament_stage',
    entityId: saved.id,
    afterData: values,
  })
  return saved
}

export async function deleteTournamentStage(actor: AdminActor, id: string) {
  const db = getDb()
  const [st] = await db
    .select()
    .from(tournamentStages)
    .where(eq(tournamentStages.id, id))
    .limit(1)
  if (!st) throw new Error('Stage not found')
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, st.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  if (!canAccessGame(actor, t.gameId)) {
    throw new Error('Permission denied: tournament belongs to a game outside your scope.')
  }
  if (!hasPermission(actor, 'hard_delete')) {
    assertPermission(actor, 'manage_tournaments', t.gameId)
  }
  await db.delete(tournamentStages).where(eq(tournamentStages.id, id))
  await writeAudit({
    actor,
    action: 'delete_tournament_stage',
    entityType: 'tournament_stage',
    entityId: id,
  })
  return { ok: true }
}

export async function recordOrUpdateBrMatch(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = brMatchSaveSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  const existingMatches = await db
    .select()
    .from(matches)
    .where(eq(matches.tournamentId, t.id))

  const scheduledDate = input.scheduledAt ? new Date(input.scheduledAt) : null
  const validScheduledAt =
    scheduledDate && !Number.isNaN(scheduledDate.getTime()) ? scheduledDate : null

  const [savedMatch] = input.matchId
    ? await db
        .update(matches)
        .set({
          stageId: input.stageId ?? null,
          groupName: input.groupName ?? null,
          title: input.title,
          mapName: input.mapName ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          ...(validScheduledAt ? { scheduledAt: validScheduledAt } : {}),
        })
        .where(and(eq(matches.id, input.matchId), eq(matches.tournamentId, t.id)))
        .returning()
    : await db
        .insert(matches)
        .values({
          tournamentId: t.id,
          stageId: input.stageId ?? null,
          groupName: input.groupName ?? null,
          matchNumber: Math.max(0, ...existingMatches.map((m) => m.matchNumber ?? 0)) + 1,
          title: input.title,
          mapName: input.mapName ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          scheduledAt: validScheduledAt ?? new Date(),
        })
        .returning()
  if (!savedMatch) throw new Error('Match not found for this tournament')

  const rows = input.entries.map((e) => {
    const scored = scoreBrEntry(
      e.placement,
      e.elims,
      t.scoringRules,
      e.bonusPoints ?? 0
    )
    return {
      matchId: savedMatch.id,
      teamId: e.teamId,
      placement: e.placement,
      placementPoints: scored.placementPoints,
      elims: e.elims,
      bonusPoints: scored.bonusPoints,
      totalPoints: e.totalPointsOverride ?? scored.totalPoints,
      isWwcd: scored.isWwcd,
      scoreBreakdown: e.scoreBreakdown ?? null,
    }
  })

  const prevPMatch = await db
    .select()
    .from(playerMatchStats)
    .where(eq(playerMatchStats.matchId, savedMatch.id))
  const affectedPlayers = new Set<string>(prevPMatch.map((p) => p.playerId))

  const validPStats = input.playerStats.filter(
    (p) => p.elims > 0 || p.assists > 0 || p.damage > 0 || p.isMvp
  )

  try {
    await db.delete(matchResultsBr).where(eq(matchResultsBr.matchId, savedMatch.id))
    await insertInChunks(
      rows,
      (chunk) => db.insert(matchResultsBr).values(chunk),
      9
    )

    await db.delete(playerMatchStats).where(eq(playerMatchStats.matchId, savedMatch.id))
    await insertInChunks(
      validPStats.map((p) => {
        affectedPlayers.add(p.playerId)
        return {
          matchId: savedMatch.id,
          playerId: p.playerId,
          teamId: p.teamId ?? null,
          elims: p.elims,
          assists: p.assists,
          damage: p.damage,
          isMvp: p.isMvp,
        }
      }),
      (chunk) => db.insert(playerMatchStats).values(chunk),
      9
    )
  } catch (err) {
    if (!input.matchId) {
      await db.delete(matches).where(eq(matches.id, savedMatch.id)).catch(() => undefined)
    }
    throw err
  }

  for (const pid of affectedPlayers) {
    await recalculatePlayerStats(pid)
  }

  const [gameRow] = await db
    .select()
    .from(games)
    .where(eq(games.id, t.gameId))
    .limit(1)

  await writeAudit({
    actor,
    action: input.matchId ? 'update_br_match' : 'create_br_match',
    entityType: 'match',
    entityId: savedMatch.id,
    afterData: {
      tournamentId: t.id,
      title: input.title,
      teamsCount: rows.length,
    },
  })

  return { match: savedMatch, gameSlug: gameRow?.slug ?? 'bgmi' }
}

export async function recordOrUpdateSeriesMatch(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = seriesMatchSaveSchema.parse(rawInput)
  if (input.teamAId && input.teamBId && input.teamAId === input.teamBId) {
    throw new Error('Team A and Team B must be different teams.')
  }
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  const existingMatches = await db
    .select()
    .from(matches)
    .where(eq(matches.tournamentId, t.id))
  const existingMatch = input.matchId
    ? existingMatches.find((match) => match.id === input.matchId)
    : undefined
  const stageId =
    input.stageId === undefined ? (existingMatch?.stageId ?? null) : input.stageId
  let stageType: string | null = null
  if (stageId) {
    const [stage] = await db
      .select({
        id: tournamentStages.id,
        stageType: tournamentStages.stageType,
      })
      .from(tournamentStages)
      .where(and(eq(tournamentStages.id, stageId), eq(tournamentStages.tournamentId, t.id)))
      .limit(1)
    if (!stage) throw new Error('Tournament stage not found for this tournament.')
    stageType = stage.stageType
  }
  const bracketMetadata = normalizeBracketMetadata({
    title: input.title,
    stageType,
    round: input.seriesDetails.round,
    bracketSide: input.seriesDetails.bracketSide,
    roundOrder: input.seriesDetails.roundOrder,
    slotOrder: input.seriesDetails.slotOrder,
  })
  const seriesDetails = {
    ...input.seriesDetails,
    ...bracketMetadata,
  }

  const seriesScheduledDate = input.scheduledAt ? new Date(input.scheduledAt) : null
  const validSeriesScheduledAt =
    seriesScheduledDate && !Number.isNaN(seriesScheduledDate.getTime())
      ? seriesScheduledDate
      : null

  const [savedMatch] = input.matchId
    ? await db
        .update(matches)
        .set({
          stageId,
          groupName:
            input.groupName ?? seriesDetails.group ?? existingMatch?.groupName ?? null,
          title: input.title,
          mapName: seriesDetails.maps[0]?.map ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          teamAId: input.teamAId ?? null,
          teamBId: input.teamBId ?? null,
          teamAScore: input.teamAScore,
          teamBScore: input.teamBScore,
          seriesDetails,
          ...(validSeriesScheduledAt ? { scheduledAt: validSeriesScheduledAt } : {}),
        })
        .where(and(eq(matches.id, input.matchId), eq(matches.tournamentId, t.id)))
        .returning()
    : await db
        .insert(matches)
        .values({
          tournamentId: t.id,
          stageId,
          groupName: input.groupName ?? seriesDetails.group ?? null,
          matchNumber: Math.max(0, ...existingMatches.map((m) => m.matchNumber ?? 0)) + 1,
          title: input.title,
          mapName: seriesDetails.maps[0]?.map ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          teamAId: input.teamAId ?? null,
          teamBId: input.teamBId ?? null,
          teamAScore: input.teamAScore,
          teamBScore: input.teamBScore,
          seriesDetails,
          scheduledAt: validSeriesScheduledAt ?? new Date(),
        })
        .returning()
  if (!savedMatch) throw new Error('Match not found for this tournament')

  const prevPMatch = await db
    .select()
    .from(playerMatchStats)
    .where(eq(playerMatchStats.matchId, savedMatch.id))
  const affectedPlayers = new Set<string>(prevPMatch.map((p) => p.playerId))

  await db.delete(playerMatchStats).where(eq(playerMatchStats.matchId, savedMatch.id))
  const validPStats = input.playerStats.filter(
    (p) => p.elims > 0 || p.assists > 0 || p.damage > 0 || p.isMvp
  )
  await insertInChunks(
    validPStats.map((p) => {
      affectedPlayers.add(p.playerId)
      return {
        matchId: savedMatch.id,
        playerId: p.playerId,
        teamId: p.teamId ?? null,
        mapName: p.mapName ?? null,
        elims: p.elims,
        deaths: p.deaths ?? null,
        assists: p.assists,
        damage: p.damage,
        rating: p.rating ?? null,
        adr: p.adr ?? null,
        kastPct: p.kastPct ?? null,
        hsPct: p.hsPct ?? null,
        openingKills: p.openingKills ?? null,
        openingDeaths: p.openingDeaths ?? null,
        awpKills: p.awpKills ?? null,
        utilityDamage: p.utilityDamage ?? null,
        flashAssists: p.flashAssists ?? null,
        clutchesWon: p.clutchesWon ?? null,
        extraStats: p.extraStats ?? null,
        isMvp: p.isMvp,
      }
    }),
    (chunk) => db.insert(playerMatchStats).values(chunk),
    9
  )

  for (const pid of affectedPlayers) {
    await recalculatePlayerStats(pid)
  }

  const [gameRow] = await db
    .select()
    .from(games)
    .where(eq(games.id, t.gameId))
    .limit(1)

  await writeAudit({
    actor,
    action: input.matchId ? 'update_series_match' : 'create_series_match',
    entityType: 'match',
    entityId: savedMatch.id,
    afterData: {
      tournamentId: t.id,
      title: input.title,
      teamAScore: input.teamAScore,
      teamBScore: input.teamBScore,
    },
  })

  return { match: savedMatch, gameSlug: gameRow?.slug ?? 'game' }
}

export async function saveTournamentFixtureBatch(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = saveTournamentFixtureSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  const existingStages = await db
    .select()
    .from(tournamentStages)
    .where(eq(tournamentStages.tournamentId, t.id))
  const stageByName = new Map(
    existingStages.map((s) => [s.name.trim().toLowerCase(), s])
  )

  const resolveStageId = async (
    stageName?: string,
    stageType?: 'lobby_points' | 'bracket' | 'swiss' | 'group_stage'
  ): Promise<string | null> => {
    if (!stageName?.trim()) return null
    const key = stageName.trim().toLowerCase()
    const hit = stageByName.get(key)
    if (hit) return hit.id
    const inferredType =
      stageType ??
      (/swiss/i.test(stageName)
        ? 'swiss'
        : /group|regular/i.test(stageName)
          ? 'group_stage'
          : 'bracket')
    const [created] = await db
      .insert(tournamentStages)
      .values({
        tournamentId: t.id,
        name: stageName.trim(),
        stageType: inferredType,
        sortOrder: stageByName.size,
        isActive: true,
      })
      .returning()
    stageByName.set(key, created)
    return created.id
  }

  if (input.replaceExisting) {
    await db.delete(matches).where(eq(matches.tournamentId, t.id))
  }

  const existingMatches = input.replaceExisting
    ? []
    : await db.select().from(matches).where(eq(matches.tournamentId, t.id))
  const existingById = new Map(existingMatches.map((m) => [m.id, m]))
  let nextMatchNum = existingMatches.length + 1
  const saved: (typeof matches.$inferSelect)[] = []

  for (const item of input.matches) {
    if (item.teamAId && item.teamBId && item.teamAId === item.teamBId) {
      throw new Error(`Team A and Team B cannot be identical in "${item.title}".`)
    }
    const stageId = await resolveStageId(item.stageName, item.stageType)
    const sd = {
      ...item.seriesDetails,
      maps: item.seriesDetails.maps ?? [],
    }
    if (item.id && existingById.has(item.id)) {
      const [updated] = await db
        .update(matches)
        .set({
          stageId,
          groupName: item.groupName ?? sd.group ?? null,
          title: item.title,
          mapName: sd.maps[0]?.map ?? null,
          status: item.status,
          streamUrl: item.streamUrl ?? null,
          teamAId: item.teamAId ?? null,
          teamBId: item.teamBId ?? null,
          teamAScore: item.teamAScore,
          teamBScore: item.teamBScore,
          seriesDetails: sd,
        })
        .where(eq(matches.id, item.id))
        .returning()
      saved.push(updated)
    } else {
      const [created] = await db
        .insert(matches)
        .values({
          tournamentId: t.id,
          stageId,
          groupName: item.groupName ?? sd.group ?? null,
          matchNumber: nextMatchNum++,
          title: item.title,
          mapName: sd.maps[0]?.map ?? null,
          status: item.status,
          streamUrl: item.streamUrl ?? null,
          teamAId: item.teamAId ?? null,
          teamBId: item.teamBId ?? null,
          teamAScore: item.teamAScore,
          teamBScore: item.teamBScore,
          seriesDetails: sd,
          scheduledAt: t.startsAt ?? new Date(),
        })
        .returning()
      saved.push(created)
    }
  }

  const [gameRow] = await db
    .select()
    .from(games)
    .where(eq(games.id, t.gameId))
    .limit(1)
  const finalStages = await db
    .select()
    .from(tournamentStages)
    .where(eq(tournamentStages.tournamentId, t.id))
    .orderBy(asc(tournamentStages.sortOrder))

  await writeAudit({
    actor,
    action: 'save_tournament_fixture_batch',
    entityType: 'tournament',
    entityId: t.id,
    afterData: {
      replaceExisting: input.replaceExisting,
      matchesSaved: saved.length,
      stagesCount: finalStages.length,
    },
  })

  return {
    ok: true as const,
    matches: saved,
    stages: finalStages,
    gameSlug: gameRow?.slug ?? 'game',
  }
}

export async function reorderTournamentMatches(
  actor: AdminActor,
  tournamentId: string,
  orderedMatchIds: string[]
) {
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_tournaments', t.gameId)

  const existing = await db
    .select({ id: matches.id })
    .from(matches)
    .where(eq(matches.tournamentId, tournamentId))
  const validSet = new Set(existing.map((m) => m.id))

  const finalOrder: string[] = []
  const seen = new Set<string>()
  for (const id of orderedMatchIds) {
    if (validSet.has(id) && !seen.has(id)) {
      seen.add(id)
      finalOrder.push(id)
    }
  }
  for (const row of existing) {
    if (!seen.has(row.id)) {
      finalOrder.push(row.id)
    }
  }

  for (let i = 0; i < finalOrder.length; i += 1) {
    await db
      .update(matches)
      .set({ matchNumber: i + 1 })
      .where(and(eq(matches.id, finalOrder[i]), eq(matches.tournamentId, tournamentId)))
  }

  await writeAudit({
    actor,
    action: 'reorder_tournament_matches',
    entityType: 'tournament',
    entityId: tournamentId,
    afterData: { orderedMatchIds: finalOrder },
  })
  return { ok: true, updatedCount: finalOrder.length }
}

export async function deleteTournamentMatch(actor: AdminActor, matchId: string) {
  const db = getDb()
  const [m] = await db
    .select()
    .from(matches)
    .where(eq(matches.id, matchId))
    .limit(1)
  if (!m) throw new Error('Match not found')

  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, m.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  if (!canAccessGame(actor, t.gameId)) {
    throw new Error('Permission denied: tournament belongs to a game outside your scope.')
  }
  if (!hasPermission(actor, 'hard_delete')) {
    assertPermission(actor, 'manage_player_stats', t.gameId)
  }

  const prevPMatch = await db
    .select()
    .from(playerMatchStats)
    .where(eq(playerMatchStats.matchId, m.id))

  await db.delete(matches).where(eq(matches.id, m.id))

  for (const pm of prevPMatch) {
    await recalculatePlayerStats(pm.playerId)
  }

  await writeAudit({
    actor,
    action: 'delete_match',
    entityType: 'match',
    entityId: matchId,
    beforeData: { tournamentId: m.tournamentId, title: m.title },
  })
  return { ok: true }
}

export async function recalculateTournamentStandingsFromMatches(
  actor: AdminActor,
  tournamentId: string
) {
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  const [gameRow] = await db
    .select()
    .from(games)
    .where(eq(games.id, t.gameId))
    .limit(1)
  const [matchRows, participantRows, teamRows] = await Promise.all([
    db.select().from(matches).where(eq(matches.tournamentId, t.id)),
    db
      .select()
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.tournamentId, t.id)),
    db.select().from(teams).where(eq(teams.gameId, t.gameId)),
  ])
  const matchIds = matchRows.map((m) => m.id)
  if (matchIds.length === 0) {
    throw new Error('No matches recorded yet for this tournament.')
  }

  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))

  if (isHeadToHeadEngine(gameRow?.engineType)) {
    const scoreByTeam = new Map<string, { wins: number; diff: number }>()
    for (const p of participantRows) {
      scoreByTeam.set(p.teamId, { wins: 0, diff: 0 })
    }
    for (const m of matchRows) {
      if (m.status !== 'completed' || !m.teamAId || !m.teamBId) continue
      const a = scoreByTeam.get(m.teamAId) ?? { wins: 0, diff: 0 }
      const b = scoreByTeam.get(m.teamBId) ?? { wins: 0, diff: 0 }
      if (m.teamAScore > m.teamBScore) a.wins += 1
      else if (m.teamBScore > m.teamAScore) b.wins += 1
      a.diff += m.teamAScore - m.teamBScore
      b.diff += m.teamBScore - m.teamAScore
      scoreByTeam.set(m.teamAId, a)
      scoreByTeam.set(m.teamBId, b)
    }
    const ranked = Array.from(scoreByTeam.entries()).sort(
      (x, y) => y[1].wins - x[1].wins || y[1].diff - x[1].diff
    )
    for (let i = 0; i < ranked.length; i++) {
      const [tid] = ranked[i]
      await db
        .update(tournamentParticipants)
        .set({ finalPlacement: i + 1 })
        .where(
          and(
            eq(tournamentParticipants.tournamentId, t.id),
            eq(tournamentParticipants.teamId, tid)
          )
        )
    }
  } else {
    const brRows = await queryInChunks(matchIds, (chunk) =>
      db
        .select()
        .from(matchResultsBr)
        .where(inArray(matchResultsBr.matchId, chunk))
    )
    const matchNumMap = new Map(matchRows.map((m) => [m.id, m.matchNumber]))
    const entries = brRows.map((b) => {
      const tm = teamMap.get(b.teamId)
      return {
        teamId: b.teamId,
        teamName: tm?.name ?? 'Team',
        teamTag: tm?.tag ?? 'TM',
        teamLogoUrl: tm?.logoUrl ?? null,
        placement: b.placement,
        elims: b.elims,
        bonusPoints: b.bonusPoints ?? 0,
        matchNumber: matchNumMap.get(b.matchId) ?? 0,
      }
    })
    const standings = computeBrStandings(entries, t.scoringRules)
    for (const s of standings) {
      await db
        .update(tournamentParticipants)
        .set({ finalPlacement: s.rank })
        .where(
          and(
            eq(tournamentParticipants.tournamentId, t.id),
            eq(tournamentParticipants.teamId, s.teamId)
          )
        )
    }
  }

  // Also roll up playerMatchStats into playerTournamentStats when present
  const pMatchRows = await queryInChunks(matchIds, (chunk) =>
    db
      .select()
      .from(playerMatchStats)
      .where(inArray(playerMatchStats.matchId, chunk))
  )
  if (pMatchRows.length > 0) {
    const byPlayer = new Map<
      string,
      {
        teamId: string | null
        matchesPlayed: number
        elims: number
        assists: number
        damage: number
        mvps: number
      }
    >()
    for (const pm of pMatchRows) {
      const cur = byPlayer.get(pm.playerId) ?? {
        teamId: pm.teamId ?? null,
        matchesPlayed: 0,
        elims: 0,
        assists: 0,
        damage: 0,
        mvps: 0,
      }
      cur.matchesPlayed += 1
      cur.elims += pm.elims
      cur.assists += pm.assists
      cur.damage += pm.damage
      cur.mvps += pm.isMvp ? 1 : 0
      if (!cur.teamId && pm.teamId) cur.teamId = pm.teamId
      byPlayer.set(pm.playerId, cur)
    }
    for (const [pid, agg] of byPlayer.entries()) {
      const tm = agg.teamId ? teamMap.get(agg.teamId) : null
      const [existing] = await db
        .select()
        .from(playerTournamentStats)
        .where(
          and(
            eq(playerTournamentStats.tournamentId, t.id),
            eq(playerTournamentStats.playerId, pid)
          )
        )
        .limit(1)
      if (existing) {
        await db
          .update(playerTournamentStats)
          .set({
            matchesPlayed: agg.matchesPlayed,
            elims: agg.elims,
            assists: agg.assists,
            damage: agg.damage,
            mvps: agg.mvps,
          })
          .where(eq(playerTournamentStats.id, existing.id))
      } else {
        await db.insert(playerTournamentStats).values({
          playerId: pid,
          tournamentId: t.id,
          teamId: agg.teamId,
          orgId: tm?.orgId ?? null,
          matchesPlayed: agg.matchesPlayed,
          elims: agg.elims,
          assists: agg.assists,
          damage: agg.damage,
          mvps: agg.mvps,
          sourceUrl: t.sourceUrl,
          notes: 'Auto-calculated from recorded matches',
        })
      }
      await recalculatePlayerStats(pid)
    }
  }

  await writeAudit({
    actor,
    action: 'recalculate_tournament_standings',
    entityType: 'tournament',
    entityId: t.id,
  })
  return { ok: true }
}

/**
 * Publishes an Overall / Final Points Table loadout directly (e.g., when individual
 * match lobbies were not all covered) for either the whole tournament or a specific stage.
 */
export async function saveTournamentOverallStandings(
  actor: AdminActor,
  rawInput: unknown
) {
  const input = saveOverallStandingsSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_overall_standings',
      entityId: t.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: t.sourceUrl ?? null,
    })
  }

  const targetStageId = input.stageId ?? null
  const elimWeight = t.scoringRules?.elimPoints ?? 1

  const computed = input.rows.map((r) => {
    const calcTotal =
      r.totalPoints !== undefined
        ? r.totalPoints
        : r.elims * elimWeight + r.placementPoints + r.bonusPoints
    return {
      ...r,
      totalPoints: calcTotal,
    }
  })

  const sorted = [...computed].sort((a, b) => {
    if (a.rank !== undefined && b.rank !== undefined && a.rank !== b.rank) {
      return a.rank - b.rank
    }
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
    if (b.wwcd !== a.wwcd) return b.wwcd - a.wwcd
    if (b.placementPoints !== a.placementPoints)
      return b.placementPoints - a.placementPoints
    return b.elims - a.elims
  })

  if (targetStageId) {
    await db
      .delete(tournamentStandingsOverrides)
      .where(
        and(
          eq(tournamentStandingsOverrides.tournamentId, t.id),
          eq(tournamentStandingsOverrides.stageId, targetStageId)
        )
      )
  } else {
    await db
      .delete(tournamentStandingsOverrides)
      .where(
        and(
          eq(tournamentStandingsOverrides.tournamentId, t.id),
          isNull(tournamentStandingsOverrides.stageId)
        )
      )
  }

  const inserted = await insertInChunks(
    sorted.map((r, idx) => ({
      tournamentId: t.id,
      stageId: targetStageId,
      teamId: r.teamId,
      rank: r.rank ?? idx + 1,
      matchesPlayed: r.matchesPlayed,
      wwcd: r.wwcd,
      elims: r.elims,
      placementPoints: r.placementPoints,
      bonusPoints: r.bonusPoints,
      totalPoints: r.totalPoints,
      lastMatchPoints: r.lastMatchPoints ?? null,
    })),
    (chunk) => db.insert(tournamentStandingsOverrides).values(chunk).returning(),
    13
  )

  await db
    .update(tournaments)
    .set({
      ...(input.standingsMode ? { standingsMode: input.standingsMode } : {}),
      ...(input.pointsTableLayout
        ? { pointsTableLayout: input.pointsTableLayout }
        : {}),
      ...(input.pointsTableStageLabel !== undefined
        ? { pointsTableStageLabel: input.pointsTableStageLabel || null }
        : {}),
      ...(input.pointsTableLastMatchLabel !== undefined
        ? { pointsTableLastMatchLabel: input.pointsTableLastMatchLabel || null }
        : {}),
    })
    .where(eq(tournaments.id, t.id))

  if (!targetStageId) {
    for (const row of inserted) {
      await db
        .update(tournamentParticipants)
        .set({ finalPlacement: row.rank })
        .where(
          and(
            eq(tournamentParticipants.tournamentId, t.id),
            eq(tournamentParticipants.teamId, row.teamId)
          )
        )
    }
  }

  await writeAudit({
    actor,
    action: 'save_overall_standings',
    entityType: 'tournament',
    entityId: t.id,
    afterData: {
      stageId: targetStageId,
      rowCount: inserted.length,
      standingsMode: input.standingsMode ?? t.standingsMode,
    },
  })

  return { ok: true, rows: inserted }
}

/**
 * Concludes a live/upcoming tournament once all matches (e.g. 16/16) or manual
 * overall standings are complete: writes #1..#N finalPlacement ranks, syncs
 * player stats, and sets tournament status to 'completed'.
 */
export async function concludeTournament(actor: AdminActor, rawInput: unknown) {
  const input = concludeTournamentSchema.parse(rawInput)
  const db = getDb()
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, input.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  if (requiresApprovalQueue(actor)) {
    return queueReviewSubmission({
      actor,
      entityType: 'tournament_conclude',
      entityId: t.id,
      action: 'update',
      payload: rawInput as Record<string, unknown>,
      sourceUrl: input.sourceUrl ?? t.sourceUrl ?? null,
    })
  }

  const [gameRow, matchRows, overrideRows, participantRows, teamRows] =
    await Promise.all([
      db.select().from(games).where(eq(games.id, t.gameId)).limit(1),
      db.select().from(matches).where(eq(matches.tournamentId, t.id)),
      db
        .select()
        .from(tournamentStandingsOverrides)
        .where(eq(tournamentStandingsOverrides.tournamentId, t.id))
        .orderBy(asc(tournamentStandingsOverrides.rank)),
      db
        .select()
        .from(tournamentParticipants)
        .where(eq(tournamentParticipants.tournamentId, t.id)),
      db.select().from(teams).where(eq(teams.gameId, t.gameId)),
    ])

  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))
  let rankedTeams: { teamId: string; rank: number }[] = []

  const relevantOverrides = input.stageId
    ? overrideRows.filter((o) => o.stageId === input.stageId)
    : overrideRows.filter((o) => o.stageId === null)
  const fallbackOverrides =
    relevantOverrides.length > 0 ? relevantOverrides : overrideRows

  const relevantMatches = input.stageId
    ? matchRows.filter((m) => m.stageId === input.stageId)
    : matchRows

  if (
    (t.standingsMode === 'manual' && fallbackOverrides.length > 0) ||
    (relevantMatches.length === 0 && fallbackOverrides.length > 0)
  ) {
    rankedTeams = fallbackOverrides.map((o, idx) => ({
      teamId: o.teamId,
      rank: o.rank || idx + 1,
    }))
  } else if (relevantMatches.length > 0) {
    if (isHeadToHeadEngine(gameRow[0]?.engineType)) {
      const scoreByTeam = new Map<string, { wins: number; diff: number }>()
      for (const p of participantRows) {
        scoreByTeam.set(p.teamId, { wins: 0, diff: 0 })
      }
      for (const m of relevantMatches) {
        if (m.status !== 'completed' || !m.teamAId || !m.teamBId) continue
        const a = scoreByTeam.get(m.teamAId) ?? { wins: 0, diff: 0 }
        const b = scoreByTeam.get(m.teamBId) ?? { wins: 0, diff: 0 }
        if (m.teamAScore > m.teamBScore) a.wins += 1
        else if (m.teamBScore > m.teamAScore) b.wins += 1
        a.diff += m.teamAScore - m.teamBScore
        b.diff += m.teamBScore - m.teamAScore
        scoreByTeam.set(m.teamAId, a)
        scoreByTeam.set(m.teamBId, b)
      }
      rankedTeams = Array.from(scoreByTeam.entries())
        .sort((x, y) => y[1].wins - x[1].wins || y[1].diff - x[1].diff)
        .map(([tid], idx) => ({ teamId: tid, rank: idx + 1 }))
    } else {
      const brRows = await db
        .select()
        .from(matchResultsBr)
        .where(
          inArray(
            matchResultsBr.matchId,
            relevantMatches.map((m) => m.id)
          )
        )
      const matchNumMap = new Map(relevantMatches.map((m) => [m.id, m.matchNumber]))
      const computed = computeBrStandings(
        brRows.map((b) => {
          const tm = teamMap.get(b.teamId)
          return {
            teamId: b.teamId,
            teamName: tm?.name ?? 'Team',
            teamTag: tm?.tag ?? 'TM',
            teamLogoUrl: tm?.logoUrl ?? null,
            placement: b.placement,
            elims: b.elims,
            bonusPoints: b.bonusPoints ?? 0,
            matchNumber: matchNumMap.get(b.matchId) ?? 0,
          }
        }),
        t.scoringRules
      )
      rankedTeams = computed.map((s) => ({ teamId: s.teamId, rank: s.rank }))
    }
  }

  for (const r of rankedTeams) {
    await db
      .update(tournamentParticipants)
      .set({ finalPlacement: r.rank })
      .where(
        and(
          eq(tournamentParticipants.tournamentId, t.id),
          eq(tournamentParticipants.teamId, r.teamId)
        )
      )
  }

  // Roll up per-match player stats if logged, and sync team placements
  if (matchRows.length > 0) {
    const pMatchRows = await db
      .select()
      .from(playerMatchStats)
      .where(
        inArray(
          playerMatchStats.matchId,
          matchRows.map((m) => m.id)
        )
      )
    const placementByTeam = new Map(rankedTeams.map((r) => [r.teamId, r.rank]))
    const byPlayer = new Map<
      string,
      {
        teamId: string | null
        matchesPlayed: number
        elims: number
        assists: number
        damage: number
        mvps: number
      }
    >()
    for (const pm of pMatchRows) {
      const cur = byPlayer.get(pm.playerId) ?? {
        teamId: pm.teamId ?? null,
        matchesPlayed: 0,
        elims: 0,
        assists: 0,
        damage: 0,
        mvps: 0,
      }
      cur.matchesPlayed += 1
      cur.elims += pm.elims
      cur.assists += pm.assists
      cur.damage += pm.damage
      cur.mvps += pm.isMvp ? 1 : 0
      if (!cur.teamId && pm.teamId) cur.teamId = pm.teamId
      byPlayer.set(pm.playerId, cur)
    }
    for (const [pid, agg] of byPlayer.entries()) {
      const tm = agg.teamId ? teamMap.get(agg.teamId) : null
      const derivedPlacement = agg.teamId
        ? (placementByTeam.get(agg.teamId) ?? null)
        : null
      const [existing] = await db
        .select()
        .from(playerTournamentStats)
        .where(
          and(
            eq(playerTournamentStats.tournamentId, t.id),
            eq(playerTournamentStats.playerId, pid)
          )
        )
        .limit(1)
      if (existing) {
        await db
          .update(playerTournamentStats)
          .set({
            matchesPlayed: agg.matchesPlayed,
            elims: agg.elims,
            assists: agg.assists,
            damage: agg.damage,
            mvps: agg.mvps,
            ...(derivedPlacement ? { teamPlacement: derivedPlacement } : {}),
          })
          .where(eq(playerTournamentStats.id, existing.id))
      } else {
        await db.insert(playerTournamentStats).values({
          playerId: pid,
          tournamentId: t.id,
          teamId: agg.teamId,
          orgId: tm?.orgId ?? null,
          matchesPlayed: agg.matchesPlayed,
          elims: agg.elims,
          assists: agg.assists,
          damage: agg.damage,
          mvps: agg.mvps,
          teamPlacement: derivedPlacement,
          sourceUrl: input.sourceUrl ?? t.sourceUrl,
          notes: 'Finalized upon tournament conclusion',
        })
      }
      await recalculatePlayerStats(pid)
    }
  }

  await db
    .update(tournaments)
    .set({
      status: 'completed',
      ...(input.sourceUrl ? { sourceUrl: input.sourceUrl } : {}),
    })
    .where(eq(tournaments.id, t.id))

  await writeAudit({
    actor,
    action: 'conclude_tournament',
    entityType: 'tournament',
    entityId: t.id,
    afterData: {
      status: 'completed',
      rankedTeams: rankedTeams.length,
    },
  })

  return {
    ok: true,
    status: 'completed' as const,
    rankedTeams: rankedTeams.length,
    rankedCount: rankedTeams.length,
    championTeamId: rankedTeams[0]?.teamId ?? null,
  }
}

export async function listArticlesAll(gameSlug?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [articleRows, gameRows] = await Promise.all([
    db
      .select()
      .from(articles)
      .orderBy(desc(articles.updatedAt), desc(articles.publishedAt)),
    db.select().from(games),
  ])
  if (articleRows.length === 0) return []
  const gameMap = new Map(gameRows.map((g) => [g.id, g.slug]))
  const mapped = articleRows.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    contentMarkdown: a.contentMarkdown,
    coverImageUrl: a.coverImageUrl,
    category: a.category,
    tags: a.tags,
    gameSlug: a.gameId ? (gameMap.get(a.gameId) ?? null) : null,
    authorName: a.authorName,
    isEditorsPick: a.isEditorsPick,
    status: a.status,
    viewCount: a.viewCount ?? 0,
    publishedAt: a.publishedAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  }))
  return gameSlug ? mapped.filter((a) => a.gameSlug === gameSlug) : mapped
}

export async function saveArticleWithRbac(
  actor: AdminActor,
  body: {
    id?: string
    slug: string
    title: string
    excerpt?: string
    contentMarkdown?: string
    category: string
    gameSlug?: string | null
    coverImageUrl?: string
    authorName?: string
    isEditorsPick?: boolean
    status?: string
  }
) {
  assertPermission(actor, 'manage_articles')
  const db = getDb()
  const cleanSlug = body.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')

  let gameId: string | null = null
  if (body.gameSlug) {
    const [g] = await db
      .select()
      .from(games)
      .where(eq(games.slug, body.gameSlug))
      .limit(1)
    gameId = g?.id ?? null
  }

  const canPublish =
    hasPermission(actor, 'publish_articles') && !requiresApprovalQueue(actor)
  const requestedStatus = body.status || 'published'
  const finalStatus =
    requestedStatus === 'published' && !canPublish
      ? 'in_review'
      : requestedStatus

  const safeExcerpt = body.excerpt?.trim() ?? ''
  const safeContent = body.contentMarkdown?.trim() ?? ''
  if (finalStatus !== 'draft' && (!safeExcerpt || !safeContent)) {
    throw new Error('Excerpt and article markdown content are required to publish.')
  }

  // Look up existing article (by id or slug) so an admin/reviewer editing or pushing
  // someone else's news never overwrites the original creator's authorName.
  const [existingArticle] =
    body.id && isUuid(body.id)
      ? await db.select().from(articles).where(eq(articles.id, body.id)).limit(1)
      : await db
          .select()
          .from(articles)
          .where(eq(articles.slug, cleanSlug))
          .limit(1)

  const existingAuthor = existingArticle?.authorName?.trim() ?? ''
  const hasRealExistingAuthor = Boolean(
    existingAuthor &&
      existingAuthor !== 'EsportsTalks Desk' &&
      existingAuthor !== 'Esports Talks Editorial'
  )

  const resolvedAuthorName = body.authorName?.trim()
    ? body.authorName.trim()
    : hasRealExistingAuthor
      ? existingAuthor
      : actor.displayName?.trim() || actor.email || 'EsportsTalks Desk'

  const articleValues = {
    slug: cleanSlug,
    title: body.title,
    excerpt: safeExcerpt || body.title,
    contentMarkdown: safeContent,
    category: body.category || 'News',
    gameId,
    coverImageUrl: body.coverImageUrl || null,
    authorName: resolvedAuthorName,
    isEditorsPick: Boolean(body.isEditorsPick),
    status: finalStatus,
    ...(finalStatus === 'published' ? { publishedAt: new Date() } : {}),
    updatedAt: new Date(),
  }

  const [saved] = existingArticle
    ? await db
        .update(articles)
        .set(articleValues)
        .where(eq(articles.id, existingArticle.id))
        .returning()
    : await db
        .insert(articles)
        .values(articleValues)
        .onConflictDoUpdate({
          target: articles.slug,
          set: articleValues,
        })
        .returning()

  if (!saved) throw new Error('Article not found')

  if (finalStatus === 'in_review') {
    const [reviewItem] = await db
      .insert(reviewQueue)
      .values({
        submittedById: actor.id,
        submittedByEmail: actor.email,
        entityType: 'article',
        entityId: saved.id,
        action: 'publish_article',
        payload: {
          slug: cleanSlug,
          title: body.title,
          category: body.category || 'News',
          authorName: resolvedAuthorName,
        },
        status: 'pending',
      })
      .returning()

    await dispatchReviewQueueLifecycleNotifications({
      event: 'submitted',
      reviewItem,
      actorEmail: actor.email,
      gameId,
    }).catch(() => {})
  }

  await writeAudit({
    actor,
    action:
      finalStatus === 'in_review'
        ? 'submit_article_review'
        : finalStatus === 'draft'
          ? 'save_article_draft'
          : 'save_article',
    entityType: 'article',
    entityId: saved.id,
    afterData: {
      slug: cleanSlug,
      status: finalStatus,
      authorName: saved.authorName,
    },
  })

  return {
    id: saved.id,
    slug: cleanSlug,
    status: finalStatus,
    authorName: saved.authorName,
    queuedForReview: finalStatus === 'in_review',
  }
}

export async function publishArticleDraft(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_articles')
  const input = publishArticleDraftSchema.parse(rawInput)
  const db = getDb()
  const [existing] = await db
    .select()
    .from(articles)
    .where(eq(articles.id, input.id))
    .limit(1)
  if (!existing) throw new Error('Article draft not found')

  if (!existing.contentMarkdown.trim()) {
    throw new Error(
      'Article body content is empty. Open Edit and write content before pushing live.'
    )
  }

  const canPublish =
    hasPermission(actor, 'publish_articles') && !requiresApprovalQueue(actor)
  const finalStatus = canPublish ? 'published' : 'in_review'

  // Ensure existing authorName is preserved (never replaced by pushing admin);
  // if authorName was left as a generic fallback, restore creator from earliest audit log.
  const existingAuthor = existing.authorName?.trim() ?? ''
  const needsCreatorLookup =
    !existingAuthor ||
    existingAuthor === 'EsportsTalks Desk' ||
    existingAuthor === 'Esports Talks Editorial'

  let recoveredAuthor: string | null = null
  if (needsCreatorLookup) {
    const [firstLog] = await db
      .select({ actorEmail: auditLogs.actorEmail })
      .from(auditLogs)
      .where(and(eq(auditLogs.entityType, 'article'), eq(auditLogs.entityId, existing.id)))
      .orderBy(asc(auditLogs.createdAt))
      .limit(1)
    const creatorEmail = firstLog?.actorEmail
    if (creatorEmail) {
      const [creatorAdmin] = await db
        .select({ displayName: adminUsers.displayName })
        .from(adminUsers)
        .where(eq(adminUsers.email, creatorEmail))
        .limit(1)
      if (creatorAdmin?.displayName?.trim()) {
        recoveredAuthor = creatorAdmin.displayName.trim()
      }
    }
  }

  const [updated] = await db
    .update(articles)
    .set({
      status: finalStatus,
      ...(recoveredAuthor ? { authorName: recoveredAuthor } : {}),
      ...(finalStatus === 'published' ? { publishedAt: new Date() } : {}),
      updatedAt: new Date(),
    })
    .where(eq(articles.id, existing.id))
    .returning()

  if (finalStatus === 'in_review') {
    const [reviewItem] = await db
      .insert(reviewQueue)
      .values({
        submittedById: actor.id,
        submittedByEmail: actor.email,
        entityType: 'article',
        entityId: existing.id,
        action: 'publish_article',
        payload: {
          slug: existing.slug,
          title: existing.title,
          category: existing.category,
        },
        status: 'pending',
      })
      .returning()

    await dispatchReviewQueueLifecycleNotifications({
      event: 'submitted',
      reviewItem,
      actorEmail: actor.email,
      gameId: existing.gameId,
    }).catch(() => {})
  }

  await writeAudit({
    actor,
    action:
      finalStatus === 'in_review'
        ? 'submit_article_review'
        : 'publish_article_draft',
    entityType: 'article',
    entityId: existing.id,
    beforeData: { status: existing.status },
    afterData: { slug: existing.slug, status: finalStatus },
  })

  return {
    id: updated.id,
    slug: updated.slug,
    status: updated.status,
    publishedAt: updated.publishedAt.toISOString(),
    queuedForReview: finalStatus === 'in_review',
  }
}

export async function savePageWithRbac(
  actor: AdminActor,
  body: {
    slug: string
    title: string
    metaDescription?: string
    bodyMarkdown: string
    isPublished: boolean
  }
) {
  if (!hasPermission(actor, 'manage_pages') && !hasPermission(actor, 'manage_site')) {
    throw new Error(
      `Permission denied: ${actor.role} cannot manage dynamic pages`
    )
  }
  const canPublish = hasPermission(actor, 'publish_articles')
  const finalPublished = Boolean(body.isPublished) && canPublish
  const db = getDb()
  const cleanSlug = body.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')

  const [saved] = await db
    .insert(pages)
    .values({
      slug: cleanSlug,
      title: body.title,
      metaDescription: body.metaDescription ?? null,
      bodyMarkdown: body.bodyMarkdown,
      isPublished: finalPublished,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: pages.slug,
      set: {
        title: body.title,
        metaDescription: body.metaDescription ?? null,
        bodyMarkdown: body.bodyMarkdown,
        isPublished: finalPublished,
        updatedAt: new Date(),
      },
    })
    .returning()

  await writeAudit({
    actor,
    action: 'save_page',
    entityType: 'page',
    entityId: saved.id,
    afterData: { slug: cleanSlug, isPublished: finalPublished },
  })
  return { slug: cleanSlug, isPublished: finalPublished }
}

export async function listReviewQueue(
  actor: AdminActor,
  options?: { pendingLimit?: number; resolvedLimit?: number }
) {
  assertPermission(actor, 'review_queue')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const pendingLimit = options?.pendingLimit
  const resolvedLimit = options?.resolvedLimit ?? 30
  const [pendingRows, recentResolvedRows] = await Promise.all([
    pendingLimit
      ? db
          .select()
          .from(reviewQueue)
          .where(eq(reviewQueue.status, 'pending'))
          .orderBy(desc(reviewQueue.createdAt))
          .limit(pendingLimit)
      : db
          .select()
          .from(reviewQueue)
          .where(eq(reviewQueue.status, 'pending'))
          .orderBy(desc(reviewQueue.createdAt)),
    db
      .select()
      .from(reviewQueue)
      .where(ne(reviewQueue.status, 'pending'))
      .orderBy(desc(reviewQueue.createdAt))
      .limit(resolvedLimit),
  ])
  const rows = [...pendingRows, ...recentResolvedRows].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  )

  if (!isGameScopedRole(actor.role) || actor.allGamesAccess) {
    return rows
  }

  return rows.filter((item) => {
    const p = item.payload ?? {}
    const gid =
      (typeof p.gameId === 'string' && p.gameId) ||
      (typeof p.primaryGameId === 'string' && p.primaryGameId) ||
      null
    return canAccessGame(actor, gid)
  })
}

export async function processReviewQueueItem(
  actor: AdminActor,
  rawInput: unknown
) {
  assertPermission(actor, 'review_queue')
  const input = reviewActionSchema.parse(rawInput)
  const db = getDb()

  const [item] = await db
    .select()
    .from(reviewQueue)
    .where(eq(reviewQueue.id, input.id))
    .limit(1)
  if (!item) throw new Error('Review item not found')

  if (isGameScopedRole(actor.role) && !actor.allGamesAccess) {
    const p = item.payload ?? {}
    let itemGameId =
      (typeof p.gameId === 'string' && p.gameId) ||
      (typeof p.primaryGameId === 'string' && p.primaryGameId) ||
      null
    if (!itemGameId && item.entityType === 'transfer' && item.entityId) {
      const [pl] = await db
        .select({ gameId: players.gameId })
        .from(players)
        .where(eq(players.id, item.entityId))
        .limit(1)
      itemGameId = pl?.gameId ?? null
    }
    if (itemGameId && !canAccessGame(actor, itemGameId)) {
      throw new Error(
        'Permission denied: submission belongs to a game outside your assigned scope.'
      )
    }
  }

  const reviewerActor: AdminActor = {
    ...actor,
    requireApproval: false,
  }

  let executionResult: unknown = null
  if (input.decision === 'approved') {
    if (item.action === 'delete') {
      assertPermission(actor, 'hard_delete')
      if (item.entityType === 'roster_tenure' && item.entityId) {
        executionResult = await deletePlayerTenure(reviewerActor, {
          tenureId: item.entityId,
          playerId:
            typeof item.payload?.playerId === 'string'
              ? item.payload.playerId
              : undefined,
        })
      } else {
        throw new Error(
          `Unsupported delete request entity type: ${item.entityType}. Delete manually as Super Admin.`
        )
      }
    } else if (item.entityType === 'article' && !item.entityId) {
      const p = (item.payload ?? {}) as Record<string, unknown>
      const rawTitle = typeof p.title === 'string' && p.title.trim() ? p.title.trim() : 'Esports Update'
      let slug =
        typeof p.slug === 'string' && p.slug.trim()
          ? p.slug.trim().toLowerCase()
          : rawTitle
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 72) || `article-${Date.now()}`
      const [dup] = await db
        .select({ id: articles.id })
        .from(articles)
        .where(eq(articles.slug, slug))
        .limit(1)
      if (dup) slug = `${slug}-${Date.now().toString().slice(-4)}`

      const payloadAuthor =
        typeof p.authorName === 'string' && p.authorName.trim()
          ? p.authorName.trim()
          : 'EsportsTalks AI Desk'
      const [inserted] = await db
        .insert(articles)
        .values({
          slug,
          title: rawTitle,
          excerpt:
            typeof p.excerpt === 'string' && p.excerpt.trim()
              ? p.excerpt.trim()
              : rawTitle,
          contentMarkdown:
            typeof p.contentMarkdown === 'string' && p.contentMarkdown.trim()
              ? p.contentMarkdown
              : rawTitle,
          coverImageUrl:
            typeof p.coverImageUrl === 'string' && p.coverImageUrl.trim()
              ? p.coverImageUrl.trim()
              : null,
          category:
            typeof p.category === 'string' && p.category.trim()
              ? p.category.trim()
              : 'Esports News',
          tags: Array.isArray(p.tags) ? p.tags.map(String) : ['Esports'],
          gameId:
            typeof p.gameId === 'string' && p.gameId.trim()
              ? p.gameId.trim()
              : null,
          tournamentId:
            typeof p.tournamentId === 'string' && p.tournamentId.trim()
              ? p.tournamentId.trim()
              : null,
          authorName: payloadAuthor,
          isEditorsPick: Boolean(p.isEditorsPick),
          status: 'published',
          publishedAt: new Date(),
          updatedAt: new Date(),
        })
        .returning()
      if (inserted) {
        executionResult = inserted
        await db
          .update(reviewQueue)
          .set({ entityId: inserted.id })
          .where(eq(reviewQueue.id, item.id))
      }
    } else if (item.entityType === 'article' && item.entityId) {
      // Preserve the original creator's attribution on approval (never attribute to the reviewer).
      const [artRow] = await db
        .select({ authorName: articles.authorName })
        .from(articles)
        .where(eq(articles.id, item.entityId))
        .limit(1)
      const currentAuthor = artRow?.authorName?.trim() ?? ''
      const payloadAuthor =
        typeof item.payload?.authorName === 'string'
          ? item.payload.authorName.trim()
          : ''
      let resolvedAuthor =
        currentAuthor &&
        currentAuthor !== 'EsportsTalks Desk' &&
        currentAuthor !== 'Esports Talks Editorial'
          ? currentAuthor
          : payloadAuthor
      if (!resolvedAuthor && item.submittedByEmail) {
        const [submitter] = await db
          .select({ displayName: adminUsers.displayName })
          .from(adminUsers)
          .where(eq(adminUsers.email, item.submittedByEmail))
          .limit(1)
        resolvedAuthor = submitter?.displayName?.trim() || ''
      }
      await db
        .update(articles)
        .set({
          status: 'published',
          ...(resolvedAuthor ? { authorName: resolvedAuthor } : {}),
          publishedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(articles.id, item.entityId))
    } else if (item.entityType === 'game') {
      executionResult = await upsertGame(reviewerActor, item.payload)
    } else if (item.entityType === 'org') {
      executionResult = await upsertOrg(reviewerActor, item.payload)
    } else if (item.entityType === 'team') {
      executionResult = await upsertTeam(reviewerActor, item.payload)
    } else if (item.entityType === 'player') {
      executionResult = await upsertPlayer(reviewerActor, item.payload)
    } else if (item.entityType === 'creator') {
      executionResult = await upsertCreator(reviewerActor, item.payload)
    } else if (item.entityType === 'transfer') {
      executionResult = await switchPlayerOrg(reviewerActor, item.payload)
    } else if (item.entityType === 'tournament') {
      executionResult = await upsertTournament(reviewerActor, item.payload)
    } else if (item.entityType === 'codex_category') {
      executionResult = await upsertCodexCategory(reviewerActor, item.payload)
    } else if (item.entityType === 'codex_entry') {
      executionResult = await upsertCodexEntry(reviewerActor, item.payload)
    }
  } else if (item.entityType === 'article' && item.entityId) {
    await db
      .update(articles)
      .set({ status: 'draft', updatedAt: new Date() })
      .where(eq(articles.id, item.entityId))
  }

  const [updated] = await db
    .update(reviewQueue)
    .set({
      status: input.decision,
      reviewedByEmail: actor.email,
      reviewNote: input.reviewNote ?? null,
      reviewedAt: new Date(),
    })
    .where(eq(reviewQueue.id, item.id))
    .returning()

  await writeAudit({
    actor,
    action: `review_${input.decision}`,
    entityType: 'review_queue',
    entityId: item.id,
    afterData: {
      reviewedEntityType: item.entityType,
      decision: input.decision,
      reviewNote: input.reviewNote ?? null,
    },
  })

  await dispatchReviewQueueLifecycleNotifications({
    event: 'reviewed',
    reviewItem: updated,
    actorEmail: actor.email,
  }).catch(() => {})

  return { ...updated, executionResult }
}

export async function recordMediaDeleteAudit(actor: AdminActor, id: string) {
  await writeAudit({
    actor,
    action: 'delete_media_asset',
    entityType: 'media_asset',
    entityId: id,
  })
}

export async function listAuditLogs(
  actor: AdminActor,
  limitCount = 100,
  filters?: {
    entityType?: string
    entityId?: string
    actorEmail?: string
    action?: string
  }
) {
  assertPermission(actor, 'view_audit')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const conditions = []
  if (filters?.entityType?.trim()) {
    conditions.push(eq(auditLogs.entityType, filters.entityType.trim()))
  }
  if (filters?.entityId?.trim()) {
    conditions.push(eq(auditLogs.entityId, filters.entityId.trim()))
  }
  if (filters?.actorEmail?.trim()) {
    conditions.push(eq(auditLogs.actorEmail, filters.actorEmail.trim().toLowerCase()))
  }
  if (filters?.action?.trim()) {
    conditions.push(eq(auditLogs.action, filters.action.trim()))
  }
  const safeLimit = Math.min(Math.max(1, Number(limitCount) || 100), 500)
  return conditions.length > 0
    ? db
        .select()
        .from(auditLogs)
        .where(and(...conditions))
        .orderBy(desc(auditLogs.createdAt))
        .limit(safeLimit)
    : db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(safeLimit)
}


async function hardDeleteEntity<T extends { id: any }>(
  actor: AdminActor,
  table: any,
  id: string,
  entityType: string
): Promise<T> {
  assertPermission(actor, 'hard_delete')
  const db = getDb()
  const deletedRows = (await db
    .delete(table)
    .where(eq(table.id, id))
    .returning()) as T[]
  const deleted = deletedRows[0]
  if (!deleted) throw new Error(`${entityType} record not found`)
  if (
    entityType === 'org' ||
    entityType === 'player' ||
    entityType === 'creator' ||
    entityType === 'org_creator'
  ) {
    const identityType = entityType === 'org_creator' ? 'creator' : entityType
    await setSocialIdentityClaimsActive(identityType, id, false, null)
  }

  await writeAudit({
    actor,
    action: `delete_${entityType}`,
    entityType,
    entityId: id,
    beforeData: deleted,
  })
  return deleted as T
}

export async function deleteArticle(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, articles, id, 'article')
}

export async function deletePage(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, pages, id, 'page')
}

export async function deleteGame(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, games, id, 'game')
}

export async function deleteTournamentTier(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, tournamentTiers, id, 'tournament_tier')
}

async function softDeleteForArchiveRole<
  TTable extends
    | typeof orgs
    | typeof players
    | typeof orgCreators
    | typeof tournaments
>(
  actor: AdminActor,
  table: TTable,
  id: string,
  entityType: 'org' | 'player' | 'creator' | 'tournament',
  gameId?: string | null
) {
  assertPermission(actor, 'archive_entity', gameId)
  const db = getDb()
  const archivedAt = new Date()
  const [updated] = await db
    .update(table)
    .set({ archivedAt } as never)
    .where(eq(table.id, id))
    .returning()
  if (!updated) throw new Error(`${entityType} record not found`)
  if (entityType === 'org' || entityType === 'player' || entityType === 'creator') {
    await setSocialIdentityClaimsActive(entityType, id, false, null)
  }
  await writeAudit({
    actor,
    action: `archive_${entityType}`,
    entityType,
    entityId: id,
    afterData: { archivedAt: archivedAt.toISOString(), softDeleted: true },
  })
  return {
    id,
    slug: (updated as { slug?: string }).slug ?? id,
    softDeleted: true,
    archivedAt,
    message: `${entityType} soft-deleted (archived). It is hidden from the site and can be restored anytime.`,
  }
}

export async function deleteOrg(actor: AdminActor, id: string) {
  if (!hasPermission(actor, 'hard_delete') && hasPermission(actor, 'archive_entity')) {
    return softDeleteForArchiveRole(actor, orgs, id, 'org')
  }
  return hardDeleteEntity<{ id: string; slug: string }>(actor, orgs, id, 'org')
}

export async function deletePlayer(actor: AdminActor, id: string) {
  if (!hasPermission(actor, 'hard_delete') && hasPermission(actor, 'archive_entity')) {
    const db = getDb()
    const [existing] = await db
      .select({ gameId: players.gameId })
      .from(players)
      .where(eq(players.id, id))
      .limit(1)
    if (!existing) throw new Error('Player not found')
    return softDeleteForArchiveRole(actor, players, id, 'player', existing.gameId)
  }
  return hardDeleteEntity<{ id: string; slug: string }>(actor, players, id, 'player')
}

export async function deleteCreator(actor: AdminActor, id: string) {
  if (!hasPermission(actor, 'hard_delete') && hasPermission(actor, 'archive_entity')) {
    const db = getDb()
    const [existing] = await db
      .select({ primaryGameId: orgCreators.primaryGameId })
      .from(orgCreators)
      .where(eq(orgCreators.id, id))
      .limit(1)
    if (!existing) throw new Error('Creator not found')
    return softDeleteForArchiveRole(actor, orgCreators, id, 'creator', existing.primaryGameId)
  }
  return hardDeleteEntity<{ id: string }>(actor, orgCreators, id, 'org_creator')
}

export async function deleteTournament(actor: AdminActor, id: string) {
  if (!hasPermission(actor, 'hard_delete') && hasPermission(actor, 'archive_entity')) {
    const db = getDb()
    const [existing] = await db
      .select({ gameId: tournaments.gameId, verifiedLocked: tournaments.verifiedLocked })
      .from(tournaments)
      .where(eq(tournaments.id, id))
      .limit(1)
    if (!existing) throw new Error('Tournament not found')
    if (existing.verifiedLocked && actor.role !== 'super_admin') {
      throw new Error('Tournament is verified & locked by Super Admin.')
    }
    return softDeleteForArchiveRole(actor, tournaments, id, 'tournament', existing.gameId)
  }
  assertPermission(actor, 'hard_delete')
  const db = getDb()
  const [tStats, mRows] = await Promise.all([
    db
      .select({ playerId: playerTournamentStats.playerId })
      .from(playerTournamentStats)
      .where(eq(playerTournamentStats.tournamentId, id)),
    db
      .select({ id: matches.id })
      .from(matches)
      .where(eq(matches.tournamentId, id)),
  ])
  const affectedPlayers = new Set<string>(tStats.map((s) => s.playerId))
  if (mRows.length > 0) {
    const mStats = await queryInChunks(
      mRows.map((m) => m.id),
      (chunk) =>
        db
          .select({ playerId: playerMatchStats.playerId })
          .from(playerMatchStats)
          .where(inArray(playerMatchStats.matchId, chunk))
    )
    for (const ms of mStats) affectedPlayers.add(ms.playerId)
  }

  const deleted = await hardDeleteEntity<{ id: string; slug: string }>(actor, tournaments, id, 'tournament')

  for (const pid of affectedPlayers) {
    await recalculatePlayerStats(pid)
  }
  return deleted
}

export async function deleteRankingSnapshot(actor: AdminActor, id: string) {
  const deleted = await hardDeleteEntity<{
    id: string
    gameId: string
    boardType: string
    circuitName: string
    isLatest: boolean
  }>(actor, rankingsSnapshots, id, 'rankings_snapshot')

  if (deleted.isLatest) {
    const db = getDb()
    const [nextLatest] = await db
      .select({ id: rankingsSnapshots.id })
      .from(rankingsSnapshots)
      .where(
        and(
          eq(rankingsSnapshots.gameId, deleted.gameId),
          eq(rankingsSnapshots.boardType, deleted.boardType),
          eq(rankingsSnapshots.circuitName, deleted.circuitName)
        )
      )
      .orderBy(desc(rankingsSnapshots.publishedAt))
      .limit(1)
    if (nextLatest) {
      await db
        .update(rankingsSnapshots)
        .set({ isLatest: true })
        .where(eq(rankingsSnapshots.id, nextLatest.id))
    }
  }
  return deleted
}

export async function deleteTransfer(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string }>(actor, transfers, id, 'transfer')
}

export async function deleteReviewQueueItem(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string }>(actor, reviewQueue, id, 'review_queue')
}

export async function toggleEntityVerified(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'lock_verified')
  const input = verifyEntitySchema.parse(rawInput)
  const db = getDb()

  if (isGameScopedRole(actor.role) && !actor.allGamesAccess) {
    if (input.entityType === 'game' && !canAccessGame(actor, input.id)) {
      throw new Error('Permission denied: Game Reviewer is not assigned to this game.')
    }
    if (input.entityType === 'player') {
      const [pl] = await db
        .select({ gameId: players.gameId })
        .from(players)
        .where(eq(players.id, input.id))
        .limit(1)
      if (pl && !canAccessGame(actor, pl.gameId)) {
        throw new Error('Permission denied: player belongs to a game outside your scope.')
      }
    }
    if (input.entityType === 'codex_entry') {
      const [ce] = await db
        .select({ gameId: gameCodexEntries.gameId })
        .from(gameCodexEntries)
        .where(eq(gameCodexEntries.id, input.id))
        .limit(1)
      if (ce && !canAccessGame(actor, ce.gameId)) {
        throw new Error('Permission denied: codex entry belongs to a game outside your scope.')
      }
    }
  }

  const tableMap = {
    game: games,
    org: orgs,
    player: players,
    codex_entry: gameCodexEntries,
  } as const
  const table = tableMap[input.entityType]

  const [updated] = await db
    .update(table)
    .set({ isVerified: input.verified, updatedByEmail: actor.email })
    .where(eq(table.id, input.id))
    .returning()
  if (!updated) throw new Error(`${input.entityType} not found`)

  await writeAudit({
    actor,
    action: input.verified ? `verify_${input.entityType}` : `unverify_${input.entityType}`,
    entityType: input.entityType,
    entityId: input.id,
    afterData: { isVerified: input.verified },
  })
  return updated
}

export async function changeOwnPassword(
  actor: AdminActor,
  rawInput: unknown,
  verifyFallbackEnvPassword: (pw: string) => boolean
) {
  const input = changeOwnPasswordSchema.parse(rawInput)
  if (!isDatabaseConfigured()) {
    throw new Error('Database must be configured to update account passwords.')
  }
  const db = getDb()
  const cleanEmail = actor.email.trim().toLowerCase()

  const [found] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, cleanEmail))
    .limit(1)

  if (!found) {
    throw new Error('Account record not found in Team & Roles.')
  }

  const currentValid = found.passwordHash
    ? verifyAdminPasswordHash(input.currentPassword, found.passwordHash)
    : verifyFallbackEnvPassword(input.currentPassword)

  if (!currentValid) {
    throw new Error('Current password is incorrect.')
  }

  const nextHash = hashAdminPassword(input.newPassword)
  await db
    .update(adminUsers)
    .set({ passwordHash: nextHash })
    .where(eq(adminUsers.id, found.id))
  actorCache.delete(cleanEmail)

  await writeAudit({
    actor,
    action: 'change_own_password',
    entityType: 'admin_user',
    entityId: found.id,
  })
  return { ok: true }
}

export async function findDuplicateCandidates(
  type: 'player' | 'org' | 'game',
  query: string
) {
  const clean = query.trim()
  if (!isDatabaseConfigured() || clean.length < 2) return []
  const db = getDb()
  const pattern = `%${clean}%`

  if (type === 'player') {
    const [rows, gRows, oRows] = await Promise.all([
      db
        .select({
          id: players.id,
          ign: players.ign,
          realName: players.realName,
          slug: players.slug,
          gameId: players.gameId,
          currentOrgId: players.currentOrgId,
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
        .limit(6),
      db.select({ id: games.id, shortName: games.shortName }).from(games),
      db.select({ id: orgs.id, name: orgs.name, shortCode: orgs.shortCode }).from(orgs),
    ])
    const gameMap = new Map(gRows.map((g) => [g.id, g.shortName]))
    const orgMap = new Map(oRows.map((o) => [o.id, o]))
    return rows.map((r) => ({
      id: r.id,
      title: r.ign,
      subtitle: `${r.realName ? `${r.realName} · ` : ''}${gameMap.get(r.gameId) ?? 'Game'}${
        r.currentOrgId && orgMap.get(r.currentOrgId)
          ? ` · ${orgMap.get(r.currentOrgId)?.shortCode}`
          : ' · Free Agent'
      }`,
      href: `/players/${r.id}`,
      isVerified: r.isVerified,
    }))
  }

  if (type === 'org') {
    const [oRows, aliasRows] = await Promise.all([
      db
        .select({
          id: orgs.id,
          name: orgs.name,
          shortCode: orgs.shortCode,
          slug: orgs.slug,
          region: orgs.region,
          isVerified: orgs.isVerified,
        })
        .from(orgs)
        .where(
          and(
            isNull(orgs.archivedAt),
            or(
              ciLike(orgs.name, pattern),
              ciLike(orgs.shortCode, pattern),
              ciLike(orgs.slug, pattern)
            )
          )
        )
        .limit(6),
      db
        .select({ orgId: orgAliases.orgId, aliasName: orgAliases.aliasName })
        .from(orgAliases)
        .where(ciLike(orgAliases.aliasName, pattern))
        .limit(6),
    ])
    const seen = new Set(oRows.map((o) => o.id))
    const extraAliasOrgIds = aliasRows
      .map((a) => a.orgId)
      .filter((id) => !seen.has(id))
    const extraOrgs =
      extraAliasOrgIds.length > 0
        ? await db
            .select({
              id: orgs.id,
              name: orgs.name,
              shortCode: orgs.shortCode,
              slug: orgs.slug,
              region: orgs.region,
              isVerified: orgs.isVerified,
            })
            .from(orgs)
            .where(inArray(orgs.id, extraAliasOrgIds))
        : []
    return [...oRows, ...extraOrgs].slice(0, 6).map((o) => ({
      id: o.id,
      title: `${o.name} (${o.shortCode})`,
      subtitle: `Region ${o.region} · /orgs/${o.slug}`,
      href: `/orgs/${o.id}`,
      isVerified: o.isVerified,
    }))
  }

  const gRows = await db
    .select({
      id: games.id,
      name: games.name,
      shortName: games.shortName,
      slug: games.slug,
      isVerified: games.isVerified,
    })
    .from(games)
    .where(
      or(
        ciLike(games.name, pattern),
        ciLike(games.shortName, pattern),
        ciLike(games.slug, pattern)
      )
    )
    .limit(6)
  return gRows.map((g) => ({
    id: g.id,
    title: `${g.name} (${g.shortName})`,
    subtitle: `slug: ${g.slug}`,
    href: `/games`,
    isVerified: g.isVerified,
  }))
}

export async function globalCmsSearch(query: string, actor?: AdminActor) {
  const clean = query.trim()
  if (!isDatabaseConfigured() || clean.length < 2) return []
  const db = getDb()
  const pattern = `%${clean}%`

  const canPlayers = !actor || hasPermission(actor, 'manage_players')
  const canOrgs =
    !actor || hasPermission(actor, 'manage_orgs') || hasPermission(actor, 'manage_teams')
  const canGames =
    !actor || hasPermission(actor, 'manage_games') || hasPermission(actor, 'manage_tiers')
  const canTournaments =
    !actor ||
    hasPermission(actor, 'manage_tournaments') ||
    hasPermission(actor, 'manage_player_stats')
  const canCreators = !actor || hasPermission(actor, 'manage_creators')
  const canArticles = !actor || hasPermission(actor, 'manage_articles')
  const canCodex =
    !actor || hasPermission(actor, 'manage_codex') || hasPermission(actor, 'manage_games')

  const [pRows, oRows, gRows, tRows, cRows, aRows, codexRows] = await Promise.all([
    canPlayers
      ? db
          .select({ id: players.id, gameId: players.gameId, ign: players.ign, realName: players.realName })
          .from(players)
          .where(
            and(
              isNull(players.archivedAt),
              or(ciLike(players.ign, pattern), ciLike(players.realName, pattern))
            )
          )
          .limit(8)
      : Promise.resolve([]),
    canOrgs
      ? db
          .select({
            id: orgs.id,
            slug: orgs.slug,
            name: orgs.name,
            shortCode: orgs.shortCode,
          })
          .from(orgs)
          .where(
            and(
              isNull(orgs.archivedAt),
              or(ciLike(orgs.name, pattern), ciLike(orgs.shortCode, pattern))
            )
          )
          .limit(5)
      : Promise.resolve([]),
    canGames
      ? db
          .select({ id: games.id, name: games.name, shortName: games.shortName })
          .from(games)
          .where(or(ciLike(games.name, pattern), ciLike(games.shortName, pattern)))
          .limit(6)
      : Promise.resolve([]),
    canTournaments
      ? db
          .select({
            id: tournaments.id,
            gameId: tournaments.gameId,
            name: tournaments.name,
            shortName: tournaments.shortName,
            tier: tournaments.tier,
          })
          .from(tournaments)
          .where(
            and(
              isNull(tournaments.archivedAt),
              or(ciLike(tournaments.name, pattern), ciLike(tournaments.shortName, pattern))
            )
          )
          .limit(8)
      : Promise.resolve([]),
    canCreators
      ? db
          .select({
            id: orgCreators.id,
            primaryGameId: orgCreators.primaryGameId,
            name: orgCreators.name,
            category: orgCreators.category,
          })
          .from(orgCreators)
          .where(
            and(
              isNull(orgCreators.archivedAt),
              or(ciLike(orgCreators.name, pattern), ciLike(orgCreators.realName, pattern))
            )
          )
          .limit(6)
      : Promise.resolve([]),
    canArticles
      ? db
          .select({
            id: articles.id,
            gameId: articles.gameId,
            title: articles.title,
            category: articles.category,
          })
          .from(articles)
          .where(or(ciLike(articles.title, pattern), ciLike(articles.excerpt, pattern)))
          .limit(4)
      : Promise.resolve([]),
    canCodex
      ? db
          .select({
            id: gameCodexEntries.id,
            gameId: gameCodexEntries.gameId,
            name: gameCodexEntries.name,
            subCategory: gameCodexEntries.subCategory,
          })
          .from(gameCodexEntries)
          .where(
            and(
              isNull(gameCodexEntries.archivedAt),
              or(
                ciLike(gameCodexEntries.name, pattern),
                ciLike(gameCodexEntries.subCategory, pattern)
              )
            )
          )
          .limit(8)
      : Promise.resolve([]),
  ])

  const gameAllowed = (gameId?: string | null) => !actor || canAccessGame(actor, gameId)

  return [
    ...pRows
      .filter((p) => gameAllowed(p.gameId))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        kind: 'Player' as const,
        title: p.ign,
        subtitle: p.realName ?? 'Player Profile',
        href: `/players/${p.id}`,
      })),
    ...oRows.map((o) => ({
      id: o.id,
      kind: 'Organization' as const,
      title: `${o.name} (${o.shortCode})`,
      subtitle: 'Organization & Rosters',
      href: `/orgs/${o.slug}`,
    })),
    ...tRows
      .filter((t) => gameAllowed(t.gameId))
      .slice(0, 5)
      .map((t) => ({
        id: t.id,
        kind: 'Tournament' as const,
        title: t.shortName || t.name,
        subtitle: `${t.tier} · ${t.name}`,
        href: `/tournaments/${t.id}`,
      })),
    ...gRows
      .filter((g) => gameAllowed(g.id))
      .slice(0, 4)
      .map((g) => ({
        id: g.id,
        kind: 'Game' as const,
        title: g.name,
        subtitle: g.shortName,
        href: '/games',
      })),
    ...cRows
      .filter((c) => gameAllowed(c.primaryGameId))
      .slice(0, 4)
      .map((c) => ({
        id: c.id,
        kind: 'Creator' as const,
        title: c.name,
        subtitle: c.category,
        href: '/creators',
      })),
    ...aRows
      .filter((a) => gameAllowed(a.gameId))
      .slice(0, 4)
      .map((a) => ({
        id: a.id,
        kind: 'Article' as const,
        title: a.title,
        subtitle: a.category,
        href: '/news',
      })),
    ...codexRows
      .filter((ce) => gameAllowed(ce.gameId))
      .slice(0, 5)
      .map((ce) => ({
        id: ce.id,
        kind: 'Codex' as const,
        title: ce.name,
        subtitle: ce.subCategory ?? 'Game Codex Item',
        href: `/codex?gameId=${ce.gameId}&entryId=${ce.id}`,
      })),
  ]
}

export async function bulkImportOrgs(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_orgs')
  const input = bulkImportOrgsSchema.parse(rawInput)
  const db = getDb()

  const existing = await db
    .select({ id: orgs.id, slug: orgs.slug, name: orgs.name, shortCode: orgs.shortCode })
    .from(orgs)
  const gameRows = await db.select().from(games)
  const existingSlugs = new Set(existing.map((o) => o.slug.toLowerCase()))
  const existingNames = new Set(existing.map((o) => o.name.toLowerCase()))

  let created = 0
  let skipped = 0
  let queued = 0
  const errors: string[] = []

  for (let i = 0; i < input.rows.length; i++) {
    const row = input.rows[i]
    const slug = slugify(row.name)
    const isDup =
      existingSlugs.has(slug) || existingNames.has(row.name.toLowerCase())

    if (isDup && input.skipDuplicates) {
      skipped++
      continue
    }

    try {
      const matchedGameIds = (row.games ?? [])
        .map((tok) => {
          const low = tok.trim().toLowerCase()
          return gameRows.find(
            (g) =>
              g.shortName.toLowerCase() === low ||
              g.name.toLowerCase() === low ||
              g.slug.toLowerCase() === low
          )?.id
        })
        .filter((x): x is string => Boolean(x))

      const payload = {
        name: row.name,
        shortCode: row.shortCode,
        region: row.region,
        country: row.country,
        foundedYear: row.foundedYear ?? null,
        disbandedYear: row.disbandedYear ?? null,
        headquarters: row.headquarters ?? null,
        ceo: row.ceo ?? null,
        founders: row.founders ?? [],
        sponsors: row.sponsors ?? [],
        websiteUrl: row.websiteUrl ?? input.sourceUrl ?? null,
        status: row.status,
        aliases: row.aliases,
        gameIds: matchedGameIds,
      }
      const res = await upsertOrg(actor, payload)
      if (res && typeof res === 'object' && 'queued' in res && res.queued) {
        queued++
      } else {
        created++
        existingSlugs.add(slug)
        existingNames.add(row.name.toLowerCase())
      }
    } catch (err) {
      errors.push(
        `Row ${i + 1} (${row.name}): ${err instanceof Error ? err.message : 'Failed'}`
      )
    }
  }

  return { ok: true, created, skipped, queued, errors }
}

export async function bulkImportPlayers(actor: AdminActor, rawInput: unknown) {
  const input = bulkImportPlayersSchema.parse(rawInput)
  const db = getDb()

  const existingPlayers = await db
    .select({
      id: players.id,
      gameId: players.gameId,
      ign: players.ign,
      slug: players.slug,
    })
    .from(players)
    .where(isNull(players.archivedAt))

  const existingKeys = new Set(
    existingPlayers.flatMap((p) => [
      `${p.gameId}:${p.ign.toLowerCase()}`,
      `${p.gameId}:${p.slug.toLowerCase()}`,
    ])
  )

  let created = 0
  let skipped = 0
  let queued = 0
  const errors: string[] = []

  for (let i = 0; i < input.rows.length; i++) {
    const row = input.rows[i]
    try {
      assertPermission(actor, 'manage_players', row.gameId)
      const slug = slugify(row.ign)
      const k1 = `${row.gameId}:${row.ign.toLowerCase()}`
      const k2 = `${row.gameId}:${slug}`
      if ((existingKeys.has(k1) || existingKeys.has(k2)) && input.skipDuplicates) {
        skipped++
        continue
      }

      const proofUrl = row.sourceUrl ?? input.sourceUrl ?? null
      const note =
        row.statsSourceNote?.trim() ||
        (row.baselineElims > 0 && proofUrl
          ? `Imported from verified source`
          : null)

      const res = await upsertPlayer(actor, {
        ign: row.ign,
        realName: row.realName ?? null,
        gameId: row.gameId,
        currentOrgId: row.currentOrgId ?? null,
        nationality: row.nationality,
        role: row.role,
        status: row.status,
        statsMode: 'hybrid',
        baselineElims: row.baselineElims,
        baselineMatches: row.baselineMatches,
        statsSourceNote: note,
        statsSourceUrls: proofUrl ? [proofUrl] : [],
      })

      if (res && typeof res === 'object' && 'queued' in res && res.queued) {
        queued++
      } else {
        created++
        existingKeys.add(k1)
        existingKeys.add(k2)
      }
    } catch (err) {
      errors.push(
        `Row ${i + 1} (${row.ign}): ${err instanceof Error ? err.message : 'Failed'}`
      )
    }
  }

  return { ok: true, created, skipped, queued, errors }
}

export async function bulkImportCreators(actor: AdminActor, rawInput: unknown) {
  const input = bulkImportCreatorsSchema.parse(rawInput)
  const db = getDb()

  const existingCreators = await db
    .select({
      id: orgCreators.id,
      name: orgCreators.name,
      slug: orgCreators.slug,
    })
    .from(orgCreators)
    .where(isNull(orgCreators.archivedAt))

  const existingByKey = new Map<string, string>()
  for (const c of existingCreators) {
    existingByKey.set(c.name.toLowerCase(), c.id)
    existingByKey.set(c.slug.toLowerCase(), c.id)
  }

  let created = 0
  let skipped = 0
  let queued = 0
  const errors: string[] = []

  for (let i = 0; i < input.rows.length; i++) {
    const row = input.rows[i]
    try {
      assertPermission(actor, 'manage_creators', row.primaryGameId ?? null)
      const slug = slugify(row.name)
      const k1 = row.name.toLowerCase()
      const existingId = existingByKey.get(k1) ?? existingByKey.get(slug)

      if (existingId && input.skipDuplicates) {
        skipped++
        continue
      }

      const res = await upsertCreator(actor, {
        ...(existingId && !input.skipDuplicates ? { id: existingId } : {}),
        name: row.name,
        realName: row.realName ?? null,
        orgId: row.orgId ?? null,
        primaryGameId: row.primaryGameId ?? null,
        category: row.category,
        nationality: row.nationality,
        bio: row.bio ?? null,
        socials: row.socials ?? {},
        status: row.status,
        sourceUrl: row.sourceUrl ?? input.sourceUrl ?? null,
      })

      if (res && typeof res === 'object' && 'queued' in res && res.queued) {
        queued++
      } else {
        created++
        if (res && typeof res === 'object' && 'id' in res && typeof res.id === 'string') {
          existingByKey.set(k1, res.id)
          existingByKey.set(slug, res.id)
        }
      }
    } catch (err) {
      errors.push(
        `Row ${i + 1} (${row.name}): ${err instanceof Error ? err.message : 'Failed'}`
      )
    }
  }

  return { ok: true, created, skipped, queued, errors }
}

export async function getTeamActivitySummary(days = 7) {
  if (!isDatabaseConfigured()) {
    return { pendingReviews: 0, contributors: [] as { email: string; actions: number; lastActionAt: Date | string }[] }
  }
  const db = getDb()
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const [recentLogs, pendingRows] = await Promise.all([
    db
      .select({
        actorEmail: auditLogs.actorEmail,
        action: auditLogs.action,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(gte(auditLogs.createdAt, cutoff))
      .orderBy(desc(auditLogs.createdAt))
      .limit(500),
    db
      .select({ id: reviewQueue.id })
      .from(reviewQueue)
      .where(eq(reviewQueue.status, 'pending')),
  ])

  const counts = new Map<string, { email: string; actions: number; lastActionAt: Date }>()
  for (const log of recentLogs) {
    const prev = counts.get(log.actorEmail)
    if (!prev) {
      counts.set(log.actorEmail, {
        email: log.actorEmail,
        actions: 1,
        lastActionAt: log.createdAt,
      })
    } else {
      prev.actions++
    }
  }

  const contributors = Array.from(counts.values()).sort(
    (a, b) => b.actions - a.actions
  )

  return {
    pendingReviews: pendingRows.length,
    contributors,
  }
}

export async function submitContributorApplication(rawInput: unknown) {
  const input = submitContributorApplicationSchema.parse(rawInput)
  if (!isDatabaseConfigured()) {
    throw new Error('Database is not configured')
  }
  const db = getDb()
  const cleanEmail = input.email.trim().toLowerCase()

  const [existingPending] = await db
    .select({ id: contributorApplications.id, status: contributorApplications.status })
    .from(contributorApplications)
    .where(
      and(
        eq(contributorApplications.email, cleanEmail),
        inArray(contributorApplications.status, ['pending', 'shortlisted'])
      )
    )
    .limit(1)

  if (existingPending) {
    throw new Error(
      'An application with this email is already pending review. Our team will contact you after reviewing it.'
    )
  }

  const [created] = await db
    .insert(contributorApplications)
    .values({
      fullName: input.fullName,
      email: cleanEmail,
      discordHandle: input.discordHandle ?? null,
      socialOrPortfolioUrl: input.socialOrPortfolioUrl ?? null,
      country: input.country,
      requestedRole: input.requestedRole,
      contributionFocus: input.contributionFocus,
      targetGameIds: input.allGamesRequested ? [] : input.targetGameIds,
      allGamesRequested: input.allGamesRequested,
      targetOrgsNote: input.targetOrgsNote ?? null,
      pitchSummary: input.pitchSummary,
      experienceLevel: input.experienceLevel,
      weeklyHours: input.weeklyHours ?? null,
      sampleProofLinks: input.sampleProofLinks,
      status: 'pending',
    })
    .returning()

  await db.insert(auditLogs).values({
    actorId: null,
    actorEmail: cleanEmail,
    action: 'submit_contributor_application',
    entityType: 'contributor_application',
    entityId: created.id,
    afterData: {
      fullName: input.fullName,
      requestedRole: input.requestedRole,
      contributionFocus: input.contributionFocus,
    },
  })

  return created
}

export async function listContributorApplications(actor: AdminActor) {
  assertPermission(actor, 'manage_applications')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [appRows, gameRows, adminRows] = await Promise.all([
    db
      .select()
      .from(contributorApplications)
      .orderBy(desc(contributorApplications.createdAt))
      .limit(200),
    db.select().from(games),
    db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
      })
      .from(adminUsers),
  ])

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const adminMap = new Map(adminRows.map((a) => [a.id, a]))

  return appRows.map((app) => ({
    ...app,
    targetGameNames: app.allGamesRequested
      ? ['All Games']
      : (app.targetGameIds ?? []).map(
          (gid) => gameMap.get(gid)?.shortName ?? 'Game'
        ),
    provisionedAccount: app.provisionedAdminId
      ? (adminMap.get(app.provisionedAdminId) ?? null)
      : null,
  }))
}

export async function processContributorApplication(
  actor: AdminActor,
  rawInput: unknown
) {
  assertPermission(actor, 'manage_applications')
  const input = processContributorApplicationSchema.parse(rawInput)
  const db = getDb()

  const [app] = await db
    .select()
    .from(contributorApplications)
    .where(eq(contributorApplications.id, input.id))
    .limit(1)
  if (!app) throw new Error('Application not found')

  if (input.decision === 'approved') {
    const targetEmail = (input.email || app.email).trim().toLowerCase()
    const targetDisplayName = (input.displayName || app.fullName).trim()
    const targetRole = input.role || app.requestedRole || 'contributor'

    const [existingAccount] = await db
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(eq(adminUsers.email, targetEmail))
      .limit(1)

    const createdAccount = existingAccount
      ? existingAccount
      : await upsertAdminUser(actor, {
          email: targetEmail,
          displayName: targetDisplayName,
          ...(input.password ? { password: input.password } : {}),
          role: targetRole,
          assignedGameIds:
        input.assignedGameIds.length > 0
          ? input.assignedGameIds
          : app.targetGameIds,
      allGamesAccess:
        input.allGamesAccess ?? app.allGamesRequested ?? false,
      customPermissions: [],
      revokedPermissions: [],
      canPublishDirectly:
        input.canPublishDirectly ?? targetRole !== 'contributor',
      requireApproval:
        input.requireApproval ?? targetRole === 'contributor',
      isActive: true,
    })

    const [updated] = await db
      .update(contributorApplications)
      .set({
        status: 'approved',
        reviewedByEmail: actor.email,
        reviewNote: input.reviewNote ?? null,
        provisionedAdminId: createdAccount.id,
        reviewedAt: new Date(),
      })
      .where(eq(contributorApplications.id, app.id))
      .returning()

    await writeAudit({
      actor,
      action: 'approve_contributor_application',
      entityType: 'contributor_application',
      entityId: app.id,
      afterData: {
        email: targetEmail,
        role: targetRole,
        provisionedAdminId: createdAccount.id,
      },
    })

    return { ok: true, application: updated, account: createdAccount }
  }

  const [updated] = await db
    .update(contributorApplications)
    .set({
      status: input.decision,
      reviewedByEmail: actor.email,
      reviewNote: input.reviewNote ?? null,
      reviewedAt: new Date(),
    })
    .where(eq(contributorApplications.id, app.id))
    .returning()

  await writeAudit({
    actor,
    action: `review_contributor_application_${input.decision}`,
    entityType: 'contributor_application',
    entityId: app.id,
    afterData: { status: input.decision, reviewNote: input.reviewNote ?? null },
  })

  return { ok: true, application: updated, account: null }
}

export async function deleteContributorApplication(
  actor: AdminActor,
  applicationId: string
) {
  assertPermission(actor, 'hard_delete')
  const db = getDb()
  await db
    .delete(contributorApplications)
    .where(eq(contributorApplications.id, applicationId))
  await writeAudit({
    actor,
    action: 'delete_contributor_application',
    entityType: 'contributor_application',
    entityId: applicationId,
  })
  return { ok: true, id: applicationId }
}

export async function listOrgsCompact() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  return db
    .select({
      id: orgs.id,
      slug: orgs.slug,
      name: orgs.name,
      shortCode: orgs.shortCode,
      logoUrl: orgs.logoUrl,
    })
    .from(orgs)
    .where(isNull(orgs.archivedAt))
    .orderBy(asc(orgs.name))
}

export async function listOrgsForTransfers() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [oRows, tRows, gRows] = await Promise.all([
    db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        shortCode: orgs.shortCode,
        region: orgs.region,
        logoUrl: orgs.logoUrl,
      })
      .from(orgs)
      .where(isNull(orgs.archivedAt))
      .orderBy(asc(orgs.name)),
    db
      .select({
        id: teams.id,
        orgId: teams.orgId,
        gameId: teams.gameId,
        name: teams.name,
        tag: teams.tag,
      })
      .from(teams)
      .where(isNull(teams.archivedAt)),
    db.select({ id: games.id, shortName: games.shortName }).from(games),
  ])
  const gameMap = new Map(gRows.map((g) => [g.id, g.shortName]))
  const teamsByOrg = new Map<string, { id: string; gameId: string; gameName: string; name: string; tag: string }[]>()
  for (const t of tRows) {
    if (!t.orgId) continue
    const list = teamsByOrg.get(t.orgId) ?? []
    list.push({
      id: t.id,
      gameId: t.gameId,
      gameName: gameMap.get(t.gameId) ?? 'Game',
      name: t.name,
      tag: t.tag,
    })
    teamsByOrg.set(t.orgId, list)
  }
  return oRows.map((o) => ({
    ...o,
    teams: teamsByOrg.get(o.id) ?? [],
  }))
}

export async function listPlayersSelector(gameId?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [pRows, gRows, oRows, tRows] = await Promise.all([
    db
      .select({
        id: players.id,
        ign: players.ign,
        realName: players.realName,
        gameId: players.gameId,
        currentOrgId: players.currentOrgId,
        currentTeamId: players.currentTeamId,
        role: players.role,
      })
      .from(players)
      .where(
        gameId
          ? and(isNull(players.archivedAt), eq(players.gameId, gameId))
          : isNull(players.archivedAt)
      )
      .orderBy(desc(players.totalElims), asc(players.ign)),
    db.select({ id: games.id, shortName: games.shortName }).from(games),
    db.select({ id: orgs.id, name: orgs.name }).from(orgs),
    db.select({ id: teams.id, orgId: teams.orgId }).from(teams),
  ])
  const gameMap = new Map(gRows.map((g) => [g.id, g.shortName]))
  const orgMap = new Map(oRows.map((o) => [o.id, o.name]))
  const teamMap = new Map(tRows.map((t) => [t.id, t.orgId]))
  return pRows.map((p) => {
    const resolvedOrgId = p.currentOrgId ?? (p.currentTeamId ? (teamMap.get(p.currentTeamId) ?? null) : null)
    return {
      id: p.id,
      ign: p.ign,
      realName: p.realName,
      gameId: p.gameId,
      gameName: gameMap.get(p.gameId) ?? 'Game',
      currentOrgId: p.currentOrgId,
      orgName: resolvedOrgId ? (orgMap.get(resolvedOrgId) ?? null) : null,
      role: p.role,
    }
  })
}

export async function listPlayersBrief(gameId?: string) {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [pRows, gRows, oRows, tRows] = await Promise.all([
    db
      .select({
        id: players.id,
        slug: players.slug,
        ign: players.ign,
        realName: players.realName,
        gameId: players.gameId,
        currentOrgId: players.currentOrgId,
        currentTeamId: players.currentTeamId,
        role: players.role,
        status: players.status,
        photoUrl: players.photoUrl,
        totalElims: players.totalElims,
        matchesPlayed: players.matchesPlayed,
      })
      .from(players)
      .where(
        gameId
          ? and(isNull(players.archivedAt), eq(players.gameId, gameId))
          : isNull(players.archivedAt)
      )
      .orderBy(desc(players.totalElims), asc(players.ign)),
    db.select({ id: games.id, shortName: games.shortName, slug: games.slug }).from(games),
    db
      .select({ id: orgs.id, name: orgs.name, shortCode: orgs.shortCode, logoUrl: orgs.logoUrl, slug: orgs.slug })
      .from(orgs),
    db
      .select({ id: teams.id, orgId: teams.orgId, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
      .from(teams),
  ])

  const gameMap = new Map(gRows.map((g) => [g.id, g]))
  const orgMap = new Map(oRows.map((o) => [o.id, o]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))

  return pRows.map((p) => {
    const g = gameMap.get(p.gameId)
    const t = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const o = p.currentOrgId ? orgMap.get(p.currentOrgId) : t?.orgId ? orgMap.get(t.orgId) : undefined
    return {
      ...p,
      gameName: g?.shortName ?? 'Game',
      gameSlug: g?.slug ?? '',
      orgName: o?.name ?? null,
      orgShortCode: o?.shortCode ?? null,
      orgLogoUrl: o?.logoUrl ?? null,
      orgSlug: o?.slug ?? null,
      teamName: t?.name ?? null,
      teamTag: t?.tag ?? null,
    }
  })
}

export async function listPlayersCmsPage(params: {
  gameId?: string
  q?: string
  page?: number
  pageSize?: number
}) {
  const pageSize = Math.min(Math.max(1, params.pageSize ?? 24), 48)
  const requestedPage = Math.max(1, Math.floor(params.page ?? 1))
  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: 1, totalPages: 1 }
  }
  const db = getDb()
  const conds = [isNull(players.archivedAt)]
  if (params.gameId && params.gameId !== 'all') {
    conds.push(eq(players.gameId, params.gameId))
  }
  const cleanQ = params.q?.trim() ?? ''
  if (cleanQ) {
    const pattern = `%${cleanQ}%`
    conds.push(
      or(
        ciLike(players.ign, pattern),
        ciLike(players.realName, pattern),
        ciLike(players.slug, pattern)
      )!
    )
  }
  const whereExpr = and(...conds)

  const [countRow] = await db.select({ n: sql<number>`count(*)` }).from(players).where(whereExpr)
  const totalCount = Number(countRow?.n ?? 0)
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const page = Math.min(requestedPage, totalPages)
  const offset = (page - 1) * pageSize

  const pRows = await db
    .select()
    .from(players)
    .where(whereExpr)
    .orderBy(desc(players.totalElims), asc(players.ign))
    .limit(pageSize)
    .offset(offset)

  if (pRows.length === 0) {
    return { items: [], totalCount, page, totalPages }
  }

  const pIds = pRows.map((p) => p.id)
  const [gRows, openTenures] = await Promise.all([
    db.select({ id: games.id, shortName: games.shortName, slug: games.slug }).from(games),
    queryInChunks(pIds, (chunk) =>
      db
        .select()
        .from(rosterTenures)
        .where(
          and(
            inArray(rosterTenures.playerId, chunk),
            eq(rosterTenures.isCurrent, true),
            isNull(rosterTenures.leftAt)
          )
        )
    ),
  ])

  const referencedTeamIds = Array.from(
    new Set([
      ...pRows.map((p) => p.currentTeamId).filter((v): v is string => Boolean(v)),
      ...openTenures.map((tn) => tn.teamId).filter((v): v is string => Boolean(v)),
    ])
  )
  const tRows = await queryInChunks(referencedTeamIds, (chunk) =>
    db
      .select({ id: teams.id, orgId: teams.orgId, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
      .from(teams)
      .where(inArray(teams.id, chunk))
  )

  const orgIds = Array.from(
    new Set([
      ...pRows.map((p) => p.currentOrgId).filter((v): v is string => Boolean(v)),
      ...tRows.map((t) => t.orgId).filter((v): v is string => Boolean(v)),
      ...openTenures.map((tn) => tn.orgId).filter((v): v is string => Boolean(v)),
    ])
  )
  const oRows = await queryInChunks(orgIds, (chunk) =>
    db
      .select({ id: orgs.id, name: orgs.name, shortCode: orgs.shortCode, logoUrl: orgs.logoUrl, slug: orgs.slug })
      .from(orgs)
      .where(inArray(orgs.id, chunk))
  )

  const gameMap = new Map(gRows.map((g) => [g.id, g]))
  const orgMap = new Map(oRows.map((o) => [o.id, o]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))
  const openTenuresByPlayer = new Map<string, (typeof openTenures)[number][]>()
  for (const tn of openTenures) {
    const arr = openTenuresByPlayer.get(tn.playerId) ?? []
    arr.push(tn)
    openTenuresByPlayer.set(tn.playerId, arr)
  }

  const items = pRows.map((p) => {
    const g = gameMap.get(p.gameId)
    const t = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const o = p.currentOrgId
      ? orgMap.get(p.currentOrgId)
      : t?.orgId
        ? orgMap.get(t.orgId)
        : undefined
    const playerOpen = openTenuresByPlayer.get(p.id) ?? []
    const activeTenures = playerOpen
      .map((tn) => {
        const tnTeam = tn.teamId ? teamMap.get(tn.teamId) : undefined
        const tnOrg = tn.orgId
          ? orgMap.get(tn.orgId)
          : tnTeam?.orgId
            ? orgMap.get(tnTeam.orgId)
            : undefined
        return {
          id: tn.id,
          orgId: tnOrg?.id ?? tn.orgId ?? null,
          orgName: tnOrg?.name ?? tn.orgNameSnapshot,
          orgShortCode: tnOrg?.shortCode ?? tnTeam?.tag ?? null,
          orgLogoUrl: tnOrg?.logoUrl ?? tnTeam?.logoUrl ?? null,
          orgSlug: tnOrg?.slug ?? null,
          tenureType: tn.tenureType,
          rosterStatus: tn.rosterStatus,
        }
      })
      .sort((a, b) => (a.rosterStatus === 'active' ? -1 : b.rosterStatus === 'active' ? 1 : 0))

    return {
      ...p,
      gameName: g?.shortName ?? 'Game',
      gameSlug: g?.slug ?? '',
      orgName: o?.name ?? null,
      orgShortCode: o?.shortCode ?? null,
      orgLogoUrl: o?.logoUrl ?? null,
      orgSlug: o?.slug ?? null,
      teamName: t?.name ?? null,
      teamTag: t?.tag ?? null,
      activeTenures,
    }
  })

  return { items, totalCount, page, totalPages }
}

export async function recordCreatorViewership(actor: AdminActor, rawInput: unknown) {
  const input = recordCreatorViewershipSchema.parse(rawInput)
  assertPermission(actor, 'manage_creators')
  const db = getDb()

  const [saved] = await db
    .insert(creatorViewershipSnapshots)
    .values({
      creatorId: input.creatorId,
      platform: input.platform,
      periodType: input.periodType,
      periodStart: input.periodStart,
      peakViewers: input.peakViewers,
      avgViewers: input.avgViewers,
      hoursWatched: input.hoursWatched,
      followersCount: input.followersCount,
      source: input.source,
    })
    .returning()

  // Keep cached week/month telemetry columns on org_creators up-to-date
  const updatePatch: Record<string, unknown> = { primaryPlatform: input.platform }
  if (input.periodType === 'weekly') {
    updatePatch.peakViewersWeek = input.peakViewers
    updatePatch.avgViewersWeek = input.avgViewers
    updatePatch.hoursWatchedWeek = input.hoursWatched
  } else if (input.periodType === 'monthly') {
    updatePatch.peakViewersMonth = input.peakViewers
    updatePatch.avgViewersMonth = input.avgViewers
    updatePatch.hoursWatchedMonth = input.hoursWatched
  }
  await db.update(orgCreators).set(updatePatch).where(eq(orgCreators.id, input.creatorId))

  await writeAudit({
    actor,
    action: 'record_creator_viewership',
    entityType: 'org_creator',
    entityId: input.creatorId,
    afterData: input,
  })
  return saved
}

export async function recordEarningsEntry(actor: AdminActor, rawInput: unknown) {
  const input = recordEarningsEntrySchema.parse(rawInput)
  assertPermission(actor, 'manage_tournaments')
  const db = getDb()

  const [saved] = await db
    .insert(earningsLedger)
    .values({
      tournamentId: input.tournamentId,
      orgId: input.orgId ?? null,
      teamId: input.teamId ?? null,
      playerId: input.playerId ?? null,
      placementLabel: input.placementLabel ?? null,
      amountUsd: input.amountUsd,
      amountInr: input.amountInr,
      note: input.note ?? null,
      sourceUrl: input.sourceUrl ?? null,
    })
    .returning()

  await writeAudit({
    actor,
    action: 'record_earnings_entry',
    entityType: 'earnings_ledger',
    entityId: saved.id,
    afterData: input,
  })
  return saved
}
