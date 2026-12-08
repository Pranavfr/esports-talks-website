import { eq, asc, desc, isNull, and } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { tournamentTiers, navigationItems } from '../db/schema/cms'
import {
  games,
  orgs,
  orgAliases,
  teams,
  players,
  rosterTenures,
  transfers,
  orgCreators,
} from '../db/schema/esports'
import {
  tournaments,
  tournamentParticipants,
  playerTournamentStats,
  playerMatchStats,
} from '../db/schema/tournaments'
import {
  adminUsers,
  auditLogs,
  rankingsSnapshots,
  rankingEntries,
  liveStreams,
} from '../db/schema/editorial'
import {
  assertPermission,
  type AdminActor,
  type AdminRole,
  type CmsPermission,
} from './rbac'
import { hashAdminPassword, verifyAdminPasswordHash } from './password'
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

  const trackedTournamentElims = tStats.reduce((s, r) => s + r.elims, 0)
  const trackedTournamentMatches = tStats.reduce(
    (s, r) => s + r.matchesPlayed,
    0
  )
  const trackedMatchElims = mStats.reduce((s, r) => s + r.elims, 0)
  const trackedMatchCount = mStats.length

  const trackedElims =
    trackedTournamentElims > 0 ? trackedTournamentElims : trackedMatchElims
  const trackedMatches =
    trackedTournamentMatches > 0 ? trackedTournamentMatches : trackedMatchCount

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

  const [saved] = await db
    .insert(tournamentParticipants)
    .values({
      tournamentId: t.id,
      teamId: input.teamId,
      orgId: team?.orgId ?? null,
      seedType: input.seedType,
      finalPlacement: input.finalPlacement,
      prizeWonInr: input.prizeWonInr,
      prizeWonUsd: input.prizeWonUsd,
      circuitPointsEarned: input.circuitPointsEarned,
      sourceUrl: input.sourceUrl,
    })
    .returning()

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

  const [gameRows, orgRows, teamRows, playerRows, participantRows, statRows] =
    await Promise.all([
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
    if (ps.matchesPlayed === 0 && ps.elims === 0 && ps.assists === 0 && ps.damage === 0) {
      continue
    }
    const [teamRow] = ps.teamId
      ? await db.select().from(teams).where(eq(teams.id, ps.teamId)).limit(1)
      : []

    const derivedPlacement =
      ps.teamPlacement ??
      (ps.teamId ? (teamPlacementById.get(ps.teamId) ?? null) : null)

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
