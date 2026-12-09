import { eq, asc, desc, isNull, and, inArray } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client.js'
import { tournamentTiers, navigationItems, pages } from '../db/schema/cms.js'
import {
  games,
  orgs,
  orgAliases,
  teams,
  players,
  rosterTenures,
  transfers,
  orgCreators,
} from '../db/schema/esports.js'
import {
  tournaments,
  tournamentStages,
  matches,
  matchResultsBr,
  tournamentParticipants,
  playerTournamentStats,
  playerMatchStats,
} from '../db/schema/tournaments.js'
import {
  adminUsers,
  auditLogs,
  articles,
  reviewQueue,
  rankingsSnapshots,
  rankingEntries,
  liveStreams,
} from '../db/schema/editorial.js'
import {
  assertPermission,
  hasPermission,
  type AdminActor,
  type AdminRole,
  type CmsPermission,
} from './rbac.js'
import { scoreBrEntry, computeBrStandings } from './points.js'
import { hashAdminPassword, verifyAdminPasswordHash } from './password.js'
import {
  createGameSchema,
  createTierSchema,
  createOrgSchema,
  createTeamSchema,
  createPlayerSchema,
  switchPlayerOrgSchema,
  manualTenureSchema,
  playerTournamentStatSchema,
  createTournamentSchema,
  tournamentPlacementSchema,
  bulkAddTournamentTeamsSchema,
  massSaveTournamentDeskSchema,
  adminUserUpsertSchema,
  createCreatorSchema,
  archiveEntitySchema,
  saveRankingSnapshotSchema,
  upsertLiveStreamSchema,
  upsertNavItemSchema,
  tournamentStageUpsertSchema,
  brMatchSaveSchema,
  seriesMatchSaveSchema,
  reviewActionSchema,
  slugify,
} from './validators.js'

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
  const [gRows, tRows, pRows, trRows] = await Promise.all([
    db.select().from(games).orderBy(asc(games.sortOrder), asc(games.name)),
    db.select().from(teams).where(isNull(teams.archivedAt)),
    db.select().from(players).where(isNull(players.archivedAt)),
    db.select().from(tournaments).where(isNull(tournaments.archivedAt)),
  ])
  return gRows.map((g) => ({
    ...g,
    teamCount: tRows.filter((t) => t.gameId === g.id).length,
    playerCount: pRows.filter((p) => p.gameId === g.id).length,
    tournamentCount: trRows.filter((tr) => tr.gameId === g.id).length,
  }))
}

export async function upsertGame(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_games')
  const input = createGameSchema.parse(rawInput)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.shortName || input.name)

  const values = {
    slug: cleanSlug,
    name: input.name,
    shortName: input.shortName,
    description: input.description ?? null,
    engineType: input.engineType,
    regionFocus: input.regionFocus,
    accentColor: input.accentColor,
    logoUrl: input.logoUrl ?? null,
    rolesSchema: input.rolesSchema,
    mapPool: input.mapPool,
    defaultScoringRules: {
      elimPoints: input.elimPoints,
      placementPoints: input.placementPoints,
    },
    isActive: input.isActive,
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
      .values(values)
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
      db.select().from(players).where(isNull(players.archivedAt)),
      db.select().from(orgCreators).where(isNull(orgCreators.archivedAt)),
      db.select().from(games),
    ])

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))

  return orgRows.map((o) => {
    const orgTeams = teamRows
      .filter((t) => t.orgId === o.id)
      .map((t) => ({
        ...t,
        gameName: gameMap.get(t.gameId)?.shortName ?? 'Game',
        gameSlug: gameMap.get(t.gameId)?.slug ?? '',
      }))
    const orgPlayers = playerRows.filter(
      (p) =>
        p.currentOrgId === o.id ||
        (p.currentTeamId && orgTeams.some((t) => t.id === p.currentTeamId))
    )
    const orgCreatorList = creatorRows.filter((c) => c.orgId === o.id)
    return {
      ...o,
      aliases: aliasRows.filter((a) => a.orgId === o.id),
      teams: orgTeams,
      playerCount: orgPlayers.length,
      creatorCount: orgCreatorList.length,
    }
  })
}

export async function getOrgById(orgId: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const [org] = await db.select().from(orgs).where(eq(orgs.id, orgId)).limit(1)
  if (!org) return null

  const [aliases, orgTeams, orgPlayers, creatorRows, gameRows] =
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
        .from(orgCreators)
        .where(and(eq(orgCreators.orgId, org.id), isNull(orgCreators.archivedAt)))
        .orderBy(asc(orgCreators.name)),
      db.select().from(games),
    ])

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  return {
    ...org,
    aliases,
    teams: orgTeams.map((t) => ({
      ...t,
      gameName: gameMap.get(t.gameId)?.shortName ?? 'Game',
      gameSlug: gameMap.get(t.gameId)?.slug ?? '',
    })),
    players: orgPlayers.map((p) => ({
      ...p,
      gameName: gameMap.get(p.gameId)?.shortName ?? 'Game',
      gameSlug: gameMap.get(p.gameId)?.slug ?? '',
    })),
    creators: creatorRows.map((c) => ({
      ...c,
      gameName: c.primaryGameId
        ? (gameMap.get(c.primaryGameId)?.shortName ?? 'General')
        : 'All / IRL',
    })),
  }
}

export async function upsertOrg(actor: AdminActor, rawInput: unknown) {
  assertPermission(actor, 'manage_orgs')
  const input = createOrgSchema.parse(rawInput)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name)

  const values = {
    slug: cleanSlug,
    name: input.name,
    shortCode: input.shortCode.toUpperCase(),
    region: input.region,
    country: input.country,
    foundedYear: input.foundedYear ?? null,
    logoUrl: input.logoUrl ?? null,
    websiteUrl: input.websiteUrl ?? null,
    bio: input.bio ?? null,
    socials: input.socials,
    status: input.status,
  }

  const [saved] = input.id
    ? await db.update(orgs).set(values).where(eq(orgs.id, input.id)).returning()
    : await db
        .insert(orgs)
        .values(values)
        .onConflictDoUpdate({ target: orgs.slug, set: values })
        .returning()

  if (saved && input.aliases.length > 0) {
    await db.delete(orgAliases).where(eq(orgAliases.orgId, saved.id))
    await db.insert(orgAliases).values(
      input.aliases.map((aliasName) => ({
        orgId: saved.id,
        aliasName,
      }))
    )
  }

  await writeAudit({
    actor,
    action: input.id ? 'update_org' : 'create_org',
    entityType: 'org',
    entityId: saved?.id,
    afterData: { ...values, aliases: input.aliases },
  })
  return saved
}

export async function deleteTeam(actor: AdminActor, teamId: string) {
  const db = getDb()
  const [existing] = await db
    .select()
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1)
  if (!existing) throw new Error('Team not found')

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
  const db = getDb()
  const cleanSlug = slugify(input.slug || `${input.name}-${input.tag}`)

  if (!input.id && input.orgId) {
    const [existing] = await db
      .select()
      .from(teams)
      .where(and(eq(teams.orgId, input.orgId), eq(teams.gameId, input.gameId)))
      .limit(1)
    if (existing) {
      throw new Error(
        'A roster for this game already exists under this organization.'
      )
    }
  }

  const values = {
    orgId: input.orgId ?? null,
    gameId: input.gameId,
    slug: cleanSlug,
    name: input.name,
    tag: input.tag.toUpperCase(),
    region: input.region,
    logoUrl: input.logoUrl ?? null,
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
      .select()
      .from(playerTournamentStats)
      .where(eq(playerTournamentStats.playerId, playerId)),
    db
      .select()
      .from(playerMatchStats)
      .where(eq(playerMatchStats.playerId, playerId)),
  ])

  const matchIds = Array.from(new Set(mStats.map((m) => m.matchId)))
  const matchRows =
    matchIds.length > 0
      ? await db
          .select({ id: matches.id, tournamentId: matches.tournamentId })
          .from(matches)
          .where(inArray(matches.id, matchIds))
      : []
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
  const [pRows, gRows, oRows, tRows] = await Promise.all([
    db
      .select()
      .from(players)
      .where(isNull(players.archivedAt))
      .orderBy(desc(players.totalElims), asc(players.ign)),
    db.select().from(games),
    db.select().from(orgs),
    db.select().from(teams),
  ])

  const gameMap = new Map(gRows.map((g) => [g.id, g]))
  const orgMap = new Map(oRows.map((o) => [o.id, o]))
  const teamMap = new Map(tRows.map((t) => [t.id, t]))

  return pRows.map((p) => {
    const g = gameMap.get(p.gameId)
    const t = p.currentTeamId ? teamMap.get(p.currentTeamId) : undefined
    const o = p.currentOrgId
      ? orgMap.get(p.currentOrgId)
      : t?.orgId
        ? orgMap.get(t.orgId)
        : undefined
    return {
      ...p,
      gameName: g?.shortName ?? 'Game',
      gameSlug: g?.slug ?? '',
      orgName: o?.name ?? null,
      orgShortCode: o?.shortCode ?? null,
      teamName: t?.name ?? null,
      teamTag: t?.tag ?? null,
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

  return {
    ...player,
    game,
    currentOrg: player.currentOrgId
      ? (orgMap.get(player.currentOrgId) ?? null)
      : null,
    currentTeam: player.currentTeamId
      ? (teamMap.get(player.currentTeamId) ?? null)
      : null,
    tenures: tenures.map((tn) => ({
      ...tn,
      orgName:
        tn.orgNameSnapshot ||
        (tn.orgId ? orgMap.get(tn.orgId)?.name : undefined) ||
        (tn.teamId ? teamMap.get(tn.teamId)?.name : undefined) ||
        'Unknown Org',
    })),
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
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.ign)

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
    // Auto-link team if that Org already has a team in this Game
    const matchingTeams = await db
      .select()
      .from(teams)
      .where(eq(teams.orgId, resolvedOrgId))
    const sameGameTeam = matchingTeams.find((t) => t.gameId === input.gameId)
    if (sameGameTeam) resolvedTeamId = sameGameTeam.id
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
    bio: input.bio ?? null,
    socials: input.socials,
    statsMode: input.statsMode,
    baselineElims: input.baselineElims,
    baselineMatches: input.baselineMatches,
    baselineCutoffDate: input.baselineCutoffDate ?? null,
    statsSourceNote: input.statsSourceNote ?? null,
    statsSourceUrls: input.statsSourceUrls,
    gearConfig: input.gearConfig,
  }

  let saved
  if (input.id) {
    const [updated] = await db
      .update(players)
      .set(values)
      .where(eq(players.id, input.id))
      .returning()
    saved = updated
  } else {
    const [inserted] = await db.insert(players).values(values).returning()
    saved = inserted

    // Create initial tenure if created directly under an Org/Team
    if (saved && (resolvedOrgId || resolvedTeamId)) {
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
}

/**
 * Switches a player's Organization/Team, automatically closing the active tenure,
 * opening a new tenure in career history, and optionally posting to Rostermania.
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
        const orgTeams = await db
          .select()
          .from(teams)
          .where(eq(teams.orgId, o.id))
        const match = orgTeams.find((t) => t.gameId === player.gameId)
        if (match) nextTeamId = match.id
      }
    }
  }

  const effectiveAt = input.effectiveDate
    ? new Date(input.effectiveDate)
    : new Date()

  if (input.credibility !== 'rumor') {
    // Close current tenures
    await db
      .update(rosterTenures)
      .set({ isCurrent: false, leftAt: effectiveAt })
      .where(eq(rosterTenures.playerId, player.id))

    // Open new tenure if joining an Org/Team
    if (nextOrgId || nextTeamId) {
      await db.insert(rosterTenures).values({
        playerId: player.id,
        orgId: nextOrgId,
        teamId: nextTeamId,
        orgNameSnapshot: nextOrgName,
        role: input.role,
        tenureType: input.tenureType,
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
            ? input.tenureType === 'loan'
              ? 'loaned'
              : 'active'
            : 'free_agent',
      })
      .where(eq(players.id, player.id))
  }

  if (input.postToTransfers) {
    await db.insert(transfers).values({
      gameId: player.gameId,
      playerId: player.id,
      fromOrgId: player.currentOrgId,
      fromTeamId: player.currentTeamId,
      toOrgId: nextOrgId,
      toTeamId: nextTeamId,
      transferType:
        input.tenureType === 'loan'
          ? 'loan'
          : nextOrgId || nextTeamId
            ? 'signed'
            : 'released',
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
      credibility: input.credibility,
      sourceUrl: input.sourceUrl,
    },
  })

  return { ok: true }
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

  const [created] = await db
    .insert(rosterTenures)
    .values({
      playerId: player.id,
      orgId: input.orgId ?? null,
      teamId: input.teamId ?? null,
      orgNameSnapshot: input.orgNameSnapshot,
      role: input.role,
      tenureType: input.tenureType,
      joinedAt: new Date(input.joinedAt),
      leftAt: input.leftAt ? new Date(input.leftAt) : null,
      isCurrent: !input.leftAt,
      sourceUrl: input.sourceUrl,
      notes: input.notes ?? null,
    })
    .returning()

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

  const [created] = await db
    .insert(playerTournamentStats)
    .values({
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
    })
    .returning()

  await recalculatePlayerStats(player.id)
  await writeAudit({
    actor,
    action: 'add_player_tournament_stat',
    entityType: 'player_tournament_stats',
    entityId: created.id,
    afterData: input,
  })
  return created
}

export async function listTournamentsFull() {
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  const [tRows, gRows, pRows] = await Promise.all([
    db
      .select()
      .from(tournaments)
      .where(isNull(tournaments.archivedAt))
      .orderBy(desc(tournaments.startsAt)),
    db.select().from(games),
    db.select().from(tournamentParticipants),
  ])
  const gameMap = new Map(gRows.map((g) => [g.id, g]))
  return tRows.map((t) => ({
    ...t,
    gameName: gameMap.get(t.gameId)?.shortName ?? 'Game',
    gameSlug: gameMap.get(t.gameId)?.slug ?? '',
    participantCount: pRows.filter((p) => p.tournamentId === t.id).length,
  }))
}

export async function upsertTournament(actor: AdminActor, rawInput: unknown) {
  const input = createTournamentSchema.parse(rawInput)
  assertPermission(actor, 'manage_tournaments', input.gameId)
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name)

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
    bannerUrl: input.bannerUrl ?? null,
    formatSummary: input.formatSummary ?? null,
    sourceUrl: input.sourceUrl ?? null,
    ...(resolvedScoringRules ? { scoringRules: resolvedScoringRules } : {}),
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    isFeatured: input.isFeatured,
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
  ])

  const matchIds = matchRows.map((m) => m.id)
  const [brRows, pMatchRows] =
    matchIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(matchResultsBr)
            .where(inArray(matchResultsBr.matchId, matchIds)),
          db
            .select()
            .from(playerMatchStats)
            .where(inArray(playerMatchStats.matchId, matchIds)),
        ])
      : [[], []]

  const game = gameRows[0] ?? null
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))
  const statByPlayer = new Map(statRows.map((s) => [s.playerId, s]))

  const participatingTeams = participantRows
    .map((part) => {
      const team = teamMap.get(part.teamId)
      if (!team) return null
      const org = team.orgId ? orgMap.get(team.orgId) : null

      // Automatically surface every player in this game belonging to this team OR org,
      // plus any player who already has a logged stat under this team for this tournament.
      const teamPlayers = playerRows
        .filter((p) => {
          const existingStat = statByPlayer.get(p.id)
          if (existingStat && existingStat.teamId === team.id) return true
          if (p.currentTeamId === team.id) return true
          if (team.orgId && p.currentOrgId === team.orgId) return true
          return false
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
        teamName: team.name,
        teamTag: team.tag,
        orgName: org?.name ?? null,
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
    matches: matchRows.map((m) => ({
      ...m,
      brResults: brRows.filter((b) => b.matchId === m.id),
      playerStats: pMatchRows.filter((pm) => pm.matchId === m.id),
    })),
    participatingTeams,
    allGameTeams: teamRows,
    allOrgs: orgRows,
    allGamePlayers: playerRows,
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
  if (actor.role !== 'super_admin' && actor.role !== 'stats_lead') {
    throw new Error('Only Super Admin or Stats Lead can lock/unlock tournaments.')
  }
  const db = getDb()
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
    role: r.role,
    assignedGameIds: r.assignedGameIds ?? [],
    allGamesAccess: r.allGamesAccess ?? false,
    customPermissions: (r.customPermissions ?? []) as CmsPermission[],
    revokedPermissions: (r.revokedPermissions ?? []) as CmsPermission[],
    canPublishDirectly: r.canPublishDirectly,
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
  const cleanEmail = input.email.toLowerCase()
  actorCache.delete(cleanEmail)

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
  if (existing && existing.email !== cleanEmail) {
    actorCache.delete(existing.email)
  }

  const baseFields = {
    email: cleanEmail,
    displayName: input.displayName,
    role: input.role,
    assignedGameIds: input.assignedGameIds,
    allGamesAccess: input.allGamesAccess,
    customPermissions: input.customPermissions,
    revokedPermissions: input.revokedPermissions,
    canPublishDirectly: input.canPublishDirectly,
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
    throw new Error('You cannot delete your own active Super Admin account.')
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
  const db = getDb()
  const cleanSlug = slugify(input.slug || input.name)
  const values = {
    orgId: input.orgId ?? null,
    primaryGameId: input.primaryGameId ?? null,
    slug: cleanSlug,
    name: input.name,
    realName: input.realName ?? null,
    category: input.category,
    nationality: input.nationality,
    photoUrl: input.photoUrl ?? null,
    bio: input.bio ?? null,
    socials: input.socials,
    status: input.status,
    sourceUrl: input.sourceUrl ?? null,
  }

  const [saved] = input.id
    ? await db
        .update(orgCreators)
        .set(values)
        .where(eq(orgCreators.id, input.id))
        .returning()
    : await db.insert(orgCreators).values(values).returning()

  await writeAudit({
    actor,
    action: input.id ? 'update_creator' : 'create_creator',
    entityType: 'org_creator',
    entityId: saved.id,
    afterData: values,
  })
  return saved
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
  } as const
  const table = tableMap[input.entityType]
  const [updated] = await db
    .update(table)
    .set({ archivedAt })
    .where(eq(table.id, input.id))
    .returning()

  if (!updated) throw new Error(`${input.entityType} record not found`)

  await writeAudit({
    actor,
    action: input.restore ? `restore_${input.entityType}` : `archive_${input.entityType}`,
    entityType: input.entityType,
    entityId: input.id,
  })
  return { ok: true, archivedAt }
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

  await db.insert(rankingEntries).values(
    input.entries.map((entry) => ({
      snapshotId: snapshot.id,
      teamId: entry.teamId ?? null,
      playerId: entry.playerId ?? null,
      rank: entry.rank,
      previousRank: entry.previousRank ?? null,
      points: entry.points,
      eventsCount: entry.eventsCount,
    }))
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

  const values = {
    tournamentId: t.id,
    name: input.name,
    stageType: input.stageType,
    qualifyCount: input.qualifyCount ?? null,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
  }

  const [saved] = input.id
    ? await db
        .update(tournamentStages)
        .set(values)
        .where(eq(tournamentStages.id, input.id))
        .returning()
    : await db.insert(tournamentStages).values(values).returning()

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
  if (t) {
    if (t.verifiedLocked && actor.role !== 'super_admin') {
      throw new Error('Tournament is verified & locked by Super Admin.')
    }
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
        })
        .where(eq(matches.id, input.matchId))
        .returning()
    : await db
        .insert(matches)
        .values({
          tournamentId: t.id,
          stageId: input.stageId ?? null,
          groupName: input.groupName ?? null,
          matchNumber: existingMatches.length + 1,
          title: input.title,
          mapName: input.mapName ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          scheduledAt: new Date(),
        })
        .returning()

  await db.delete(matchResultsBr).where(eq(matchResultsBr.matchId, savedMatch.id))
  const rows = input.entries.map((e) => {
    const scored = scoreBrEntry(e.placement, e.elims, t.scoringRules)
    return {
      matchId: savedMatch.id,
      teamId: e.teamId,
      placement: e.placement,
      placementPoints: scored.placementPoints,
      elims: e.elims,
      totalPoints: scored.totalPoints,
      isWwcd: scored.isWwcd,
    }
  })
  if (rows.length > 0) {
    await db.insert(matchResultsBr).values(rows)
  }

  const prevPMatch = await db
    .select()
    .from(playerMatchStats)
    .where(eq(playerMatchStats.matchId, savedMatch.id))
  const affectedPlayers = new Set<string>(prevPMatch.map((p) => p.playerId))

  await db.delete(playerMatchStats).where(eq(playerMatchStats.matchId, savedMatch.id))
  const validPStats = input.playerStats.filter(
    (p) => p.elims > 0 || p.assists > 0 || p.damage > 0 || p.isMvp
  )
  if (validPStats.length > 0) {
    await db.insert(playerMatchStats).values(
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
      })
    )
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
  if (input.teamAId === input.teamBId) {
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

  const [savedMatch] = input.matchId
    ? await db
        .update(matches)
        .set({
          stageId: input.stageId ?? null,
          groupName: input.groupName ?? null,
          title: input.title,
          mapName: input.seriesDetails.maps[0]?.map ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          teamAId: input.teamAId,
          teamBId: input.teamBId,
          teamAScore: input.teamAScore,
          teamBScore: input.teamBScore,
          seriesDetails: input.seriesDetails,
        })
        .where(eq(matches.id, input.matchId))
        .returning()
    : await db
        .insert(matches)
        .values({
          tournamentId: t.id,
          stageId: input.stageId ?? null,
          groupName: input.groupName ?? null,
          matchNumber: existingMatches.length + 1,
          title: input.title,
          mapName: input.seriesDetails.maps[0]?.map ?? null,
          status: input.status,
          streamUrl: input.streamUrl ?? null,
          teamAId: input.teamAId,
          teamBId: input.teamBId,
          teamAScore: input.teamAScore,
          teamBScore: input.teamBScore,
          seriesDetails: input.seriesDetails,
          scheduledAt: new Date(),
        })
        .returning()

  const prevPMatch = await db
    .select()
    .from(playerMatchStats)
    .where(eq(playerMatchStats.matchId, savedMatch.id))
  const affectedPlayers = new Set<string>(prevPMatch.map((p) => p.playerId))

  await db.delete(playerMatchStats).where(eq(playerMatchStats.matchId, savedMatch.id))
  const validPStats = input.playerStats.filter(
    (p) => p.elims > 0 || p.assists > 0 || p.damage > 0 || p.isMvp
  )
  if (validPStats.length > 0) {
    await db.insert(playerMatchStats).values(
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
      })
    )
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
  if (t) {
    if (t.verifiedLocked && actor.role !== 'super_admin') {
      throw new Error('Tournament is verified & locked by Super Admin.')
    }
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

  if (gameRow?.engineType === 'series_bracket') {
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
    const brRows = await db
      .select()
      .from(matchResultsBr)
      .where(inArray(matchResultsBr.matchId, matchIds))
    const entries = brRows.map((b) => {
      const tm = teamMap.get(b.teamId)
      return {
        teamId: b.teamId,
        teamName: tm?.name ?? 'Team',
        teamTag: tm?.tag ?? 'TM',
        teamLogoUrl: tm?.logoUrl ?? null,
        placement: b.placement,
        elims: b.elims,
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
  const pMatchRows = await db
    .select()
    .from(playerMatchStats)
    .where(inArray(playerMatchStats.matchId, matchIds))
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

export async function saveArticleWithRbac(
  actor: AdminActor,
  body: {
    slug: string
    title: string
    excerpt: string
    contentMarkdown: string
    category: string
    gameSlug?: string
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

  const canPublish = hasPermission(actor, 'publish_articles')
  const requestedStatus = body.status || 'published'
  const finalStatus =
    requestedStatus === 'published' && !canPublish
      ? 'in_review'
      : requestedStatus

  const [saved] = await db
    .insert(articles)
    .values({
      slug: cleanSlug,
      title: body.title,
      excerpt: body.excerpt,
      contentMarkdown: body.contentMarkdown,
      category: body.category || 'News',
      gameId,
      coverImageUrl: body.coverImageUrl || null,
      authorName: body.authorName || actor.displayName || 'EsportsTalks Desk',
      isEditorsPick: Boolean(body.isEditorsPick),
      status: finalStatus,
      ...(finalStatus === 'published' ? { publishedAt: new Date() } : {}),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: articles.slug,
      set: {
        title: body.title,
        excerpt: body.excerpt,
        contentMarkdown: body.contentMarkdown,
        category: body.category || 'News',
        gameId,
        coverImageUrl: body.coverImageUrl || null,
        authorName: body.authorName || actor.displayName || 'EsportsTalks Desk',
        isEditorsPick: Boolean(body.isEditorsPick),
        status: finalStatus,
        ...(finalStatus === 'published' ? { publishedAt: new Date() } : {}),
        updatedAt: new Date(),
      },
    })
    .returning()

  if (finalStatus === 'in_review') {
    await db.insert(reviewQueue).values({
      submittedById: actor.id,
      submittedByEmail: actor.email,
      entityType: 'article',
      entityId: saved.id,
      action: 'publish_article',
      payload: {
        slug: cleanSlug,
        title: body.title,
        category: body.category || 'News',
      },
      status: 'pending',
    })
  }

  await writeAudit({
    actor,
    action: finalStatus === 'in_review' ? 'submit_article_review' : 'save_article',
    entityType: 'article',
    entityId: saved.id,
    afterData: { slug: cleanSlug, status: finalStatus },
  })

  return { slug: cleanSlug, status: finalStatus, queuedForReview: finalStatus === 'in_review' }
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
  assertPermission(actor, 'manage_articles')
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

export async function listReviewQueue(actor: AdminActor) {
  assertPermission(actor, 'review_queue')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  return db
    .select()
    .from(reviewQueue)
    .orderBy(desc(reviewQueue.createdAt))
    .limit(100)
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

  if (item.entityType === 'article' && item.entityId) {
    if (input.decision === 'approved') {
      await db
        .update(articles)
        .set({ status: 'published', publishedAt: new Date(), updatedAt: new Date() })
        .where(eq(articles.id, item.entityId))
    } else {
      await db
        .update(articles)
        .set({ status: 'draft', updatedAt: new Date() })
        .where(eq(articles.id, item.entityId))
    }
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
    afterData: { decision: input.decision, reviewNote: input.reviewNote ?? null },
  })
  return updated
}

export async function recordMediaDeleteAudit(actor: AdminActor, id: string) {
  await writeAudit({
    actor,
    action: 'delete_media_asset',
    entityType: 'media_asset',
    entityId: id,
  })
}

export async function listAuditLogs(actor: AdminActor, limitCount = 100) {
  assertPermission(actor, 'view_audit')
  if (!isDatabaseConfigured()) return []
  const db = getDb()
  return db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limitCount)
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

export async function deleteOrg(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, orgs, id, 'org')
}

export async function deletePlayer(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, players, id, 'player')
}

export async function deleteCreator(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string }>(actor, orgCreators, id, 'org_creator')
}

export async function deleteTournament(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string; slug: string }>(actor, tournaments, id, 'tournament')
}

export async function deleteRankingSnapshot(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string }>(actor, rankingsSnapshots, id, 'rankings_snapshot')
}

export async function deleteTransfer(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string }>(actor, transfers, id, 'transfer')
}

export async function deleteReviewQueueItem(actor: AdminActor, id: string) {
  return hardDeleteEntity<{ id: string }>(actor, reviewQueue, id, 'review_queue')
}
