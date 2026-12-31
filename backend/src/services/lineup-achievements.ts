import { and, eq, inArray, isNull } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { games, players, teams } from '../db/schema/esports'
import { earningsLedger, tournamentParticipants, tournaments } from '../db/schema/tournaments'
import { auditLogs } from '../db/schema/editorial'
import { assertPermission, type AdminActor } from './rbac'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface AddLineupAchievementInput {
  teamId: string
  gameSlug?: string | null
  title: string
  category?: string | null
  placement?: number | null
  year?: string | null
  tournamentId?: string | null
  tournamentSlug?: string | null
  tournamentName?: string | null
  prizeWonUsd?: number | null
  prizeWonInr?: number | null
  sourceUrl?: string | null
  playerIds?: string[] | null
}

function inferPlacement(category?: string | null, explicit?: number | null): number | null {
  if (typeof explicit === 'number' && Number.isFinite(explicit) && explicit > 0) {
    return Math.round(explicit)
  }
  const c = (category ?? '').toLowerCase().trim()
  if (c === 'champion' || c === '1st' || c === 'winner') return 1
  if (c === 'runner_up' || c === '2nd') return 2
  if (c === 'podium' || c === '3rd') return 3
  return null
}

export async function addLineupAchievement(
  actor: AdminActor,
  input: AddLineupAchievementInput
) {
  if (!isDatabaseConfigured()) {
    throw new Error('Database not configured')
  }
  const db = getDb()

  const rawTeam = String(input.teamId ?? '').trim()
  if (!rawTeam) {
    throw new Error('teamId (UUID, slug, or team name) is required')
  }
  const title = String(input.title ?? '').trim()
  if (!title) {
    throw new Error('title is required')
  }

  // 1. Resolve team
  let teamRow: typeof teams.$inferSelect | undefined
  if (UUID_RE.test(rawTeam)) {
    const [row] = await db.select().from(teams).where(eq(teams.id, rawTeam)).limit(1)
    teamRow = row
  } else {
    let gameFilterId: string | null = null
    if (input.gameSlug) {
      const [gRow] = await db
        .select({ id: games.id })
        .from(games)
        .where(eq(games.slug, input.gameSlug.trim().toLowerCase()))
        .limit(1)
      gameFilterId = gRow?.id ?? null
    }
    const candidates = await db
      .select()
      .from(teams)
      .where(
        gameFilterId
          ? and(eq(teams.gameId, gameFilterId), isNull(teams.archivedAt))
          : isNull(teams.archivedAt)
      )
    const target = rawTeam.toLowerCase()
    teamRow =
      candidates.find((t) => t.slug.toLowerCase() === target) ??
      candidates.find((t) => t.name.toLowerCase() === target)
  }

  if (!teamRow) {
    throw new Error(`Lineup/team not found: ${rawTeam}`)
  }

  // Allow any contributor/editor/admin with team or player permission on this game
  try {
    assertPermission(actor, 'manage_players', teamRow.gameId)
  } catch {
    assertPermission(actor, 'manage_teams', teamRow.gameId)
  }

  const [gameRow] = await db
    .select()
    .from(games)
    .where(eq(games.id, teamRow.gameId))
    .limit(1)
  const resolvedGameSlug = gameRow?.slug ?? input.gameSlug ?? 'esports'

  // 2. Resolve optional tournament
  let tournamentRow: typeof tournaments.$inferSelect | undefined
  const rawTourneyId = typeof input.tournamentId === 'string' ? input.tournamentId.trim() : ''
  const rawTourneySlug = typeof input.tournamentSlug === 'string' ? input.tournamentSlug.trim() : ''
  if (rawTourneyId && UUID_RE.test(rawTourneyId)) {
    const [row] = await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, rawTourneyId))
      .limit(1)
    tournamentRow = row
  } else if (rawTourneySlug) {
    const [row] = await db
      .select()
      .from(tournaments)
      .where(
        and(eq(tournaments.slug, rawTourneySlug), eq(tournaments.gameId, teamRow.gameId))
      )
      .limit(1)
    tournamentRow = row
  }

  const category = String(input.category ?? 'award').trim().toLowerCase() || 'award'
  const placement = inferPlacement(category, input.placement)
  const tournamentName =
    (typeof input.tournamentName === 'string' && input.tournamentName.trim()) ||
    tournamentRow?.name ||
    title
  const year =
    (typeof input.year === 'string' && input.year.trim()) ||
    (tournamentRow?.startsAt
      ? String(new Date(tournamentRow.startsAt).getUTCFullYear())
      : String(new Date().getUTCFullYear()))
  const sourceUrl =
    typeof input.sourceUrl === 'string' && input.sourceUrl.trim()
      ? input.sourceUrl.trim()
      : undefined

  const prizeWonUsd =
    typeof input.prizeWonUsd === 'number' && Number.isFinite(input.prizeWonUsd) && input.prizeWonUsd >= 0
      ? Math.round(input.prizeWonUsd)
      : null
  const prizeWonInr =
    typeof input.prizeWonInr === 'number' && Number.isFinite(input.prizeWonInr) && input.prizeWonInr >= 0
      ? Math.round(input.prizeWonInr)
      : null

  // 3. Resolve target roster players (explicit list OR every active player on this lineup)
  const explicitIds = Array.isArray(input.playerIds)
    ? input.playerIds.map((v) => String(v).trim()).filter(Boolean)
    : []

  const rosterPlayers =
    explicitIds.length > 0
      ? await db
          .select()
          .from(players)
          .where(
            and(
              inArray(
                UUID_RE.test(explicitIds[0]!) ? players.id : players.slug,
                explicitIds
              ),
              isNull(players.archivedAt)
            )
          )
      : await db
          .select()
          .from(players)
          .where(
            and(eq(players.currentTeamId, teamRow.id), isNull(players.archivedAt))
          )

  // 4. Cascade achievement into every lineup player (deduplicated)
  const newAchEntry = {
    title,
    category,
    gameSlug: resolvedGameSlug,
    tournamentName,
    year,
    ...(sourceUrl ? { sourceUrl } : {}),
  }

  const dedupeKey = `${title.toLowerCase()}||${tournamentName.toLowerCase()}||${year}`
  const updatedPlayerIds: string[] = []
  const skippedPlayerIds: string[] = []

  for (const pl of rosterPlayers) {
    const existing = Array.isArray(pl.achievements) ? pl.achievements : []
    const alreadyExists = existing.some((a) => {
      if (!a || !a.title) return false
      const k = `${String(a.title).trim().toLowerCase()}||${String(a.tournamentName ?? a.title).trim().toLowerCase()}||${String(a.year ?? '').trim()}`
      return k === dedupeKey
    })
    if (alreadyExists) {
      skippedPlayerIds.push(pl.id)
      continue
    }
    await db
      .update(players)
      .set({ achievements: [...existing, newAchEntry] })
      .where(eq(players.id, pl.id))
    updatedPlayerIds.push(pl.id)
  }

  // 5. Link/update tournament_participants + optional earnings_ledger (when tournament resolved)
  let participantUpdated = false
  let earningsRecorded = false
  if (tournamentRow) {
    const [existingPart] = await db
      .select()
      .from(tournamentParticipants)
      .where(
        and(
          eq(tournamentParticipants.tournamentId, tournamentRow.id),
          eq(tournamentParticipants.teamId, teamRow.id)
        )
      )
      .limit(1)

    if (existingPart) {
      await db
        .update(tournamentParticipants)
        .set({
          ...(placement !== null ? { finalPlacement: placement } : {}),
          ...(prizeWonUsd !== null ? { prizeWonUsd } : {}),
          ...(prizeWonInr !== null ? { prizeWonInr } : {}),
          ...(teamRow.orgId && !existingPart.orgId ? { orgId: teamRow.orgId } : {}),
        })
        .where(eq(tournamentParticipants.id, existingPart.id))
    } else {
      await db.insert(tournamentParticipants).values({
        tournamentId: tournamentRow.id,
        teamId: teamRow.id,
        orgId: teamRow.orgId ?? null,
        finalPlacement: placement,
        prizeWonUsd: prizeWonUsd ?? 0,
        prizeWonInr: prizeWonInr ?? 0,
      })
    }
    participantUpdated = true

    if ((prizeWonUsd ?? 0) > 0 || (prizeWonInr ?? 0) > 0) {
      await db.insert(earningsLedger).values({
        tournamentId: tournamentRow.id,
        orgId: teamRow.orgId ?? null,
        teamId: teamRow.id,
        placementLabel: placement ? `#${placement}` : category,
        amountUsd: prizeWonUsd ?? 0,
        amountInr: prizeWonInr ?? 0,
        sourceUrl: sourceUrl ?? null,
        note: `${title} (${teamRow.name})`,
      })
      earningsRecorded = true
    }
  }

  // 6. Audit log
  await db.insert(auditLogs).values({
    actorEmail: actor.email.toLowerCase(),
    action: 'add_lineup_achievement',
    entityType: 'team',
    entityId: teamRow.id,
    afterData: {
      title,
      category,
      placement,
      year,
      tournamentName,
      tournamentId: tournamentRow?.id ?? null,
      prizeWonUsd,
      prizeWonInr,
      playersUpdated: updatedPlayerIds.length,
      playersSkipped: skippedPlayerIds.length,
    },
    details: { teamName: teamRow.name, orgId: teamRow.orgId ?? null },
  })

  return {
    ok: true,
    team: {
      id: teamRow.id,
      name: teamRow.name,
      slug: teamRow.slug,
      orgId: teamRow.orgId ?? null,
      gameSlug: resolvedGameSlug,
    },
    achievement: newAchEntry,
    placement,
    prizeWonUsd: prizeWonUsd ?? 0,
    prizeWonInr: prizeWonInr ?? 0,
    tournamentLinked: tournamentRow ? { id: tournamentRow.id, name: tournamentRow.name, slug: tournamentRow.slug } : null,
    participantUpdated,
    earningsRecorded,
    playersUpdated: updatedPlayerIds.length,
    playersSkipped: skippedPlayerIds.length,
    note:
      'Achievement automatically cascades to the lineup Trophy Cabinet, the parent organization god-level Trophy Cabinet, and every listed roster player profile. Winning prize amount remains optional and editable by admins/contributors.',
  }
}
