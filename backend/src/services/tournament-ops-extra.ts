import { and, eq } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  auditLogs,
  matches,
  teams,
  tournamentParticipants,
  tournaments,
  tournamentStages,
} from '../db/schema/index'
import { assertPermission, type AdminActor } from './rbac'

export interface H2hStandingRow {
  teamId: string
  teamName: string
  teamTag: string
  played: number
  wins: number
  losses: number
  draws: number
  mapsWon: number
  mapsLost: number
  mapDiff: number
  points: number
  winRate: number
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function resolveTournament(input: {
  tournamentId?: string
  tournamentSlug?: string
}) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const rawId = input.tournamentId?.trim() || ''
  const rawSlug = input.tournamentSlug?.trim() || ''
  if (!rawId && !rawSlug) {
    throw new Error('Pass tournamentId or tournamentSlug.')
  }
  const [t] = await db
    .select()
    .from(tournaments)
    .where(rawId && UUID_RE.test(rawId) ? eq(tournaments.id, rawId) : eq(tournaments.slug, rawSlug || rawId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  return t
}

/**
 * #3: Computes Head-to-Head / series standings (W/L/D, maps won/lost, map diff, points).
 */
export async function getTournamentH2hStandings(input: {
  tournamentId?: string
  tournamentSlug?: string
  stageId?: string
  groupName?: string
}) {
  const db = getDb()
  const t = await resolveTournament(input)

  const [matchRows, partRows, teamRows] = await Promise.all([
    db.select().from(matches).where(eq(matches.tournamentId, t.id)),
    db.select().from(tournamentParticipants).where(eq(tournamentParticipants.tournamentId, t.id)),
    db.select({ id: teams.id, name: teams.name, tag: teams.tag }).from(teams),
  ])

  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))
  const table = new Map<string, H2hStandingRow>()

  const ensureTeam = (teamId: string) => {
    let row = table.get(teamId)
    if (!row) {
      const tm = teamMap.get(teamId)
      row = {
        teamId,
        teamName: tm?.name ?? 'Unknown Team',
        teamTag: tm?.tag ?? 'TM',
        played: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        mapsWon: 0,
        mapsLost: 0,
        mapDiff: 0,
        points: 0,
        winRate: 0,
      }
      table.set(teamId, row)
    }
    return row
  }

  // Seed participating teams so 0-0 teams still appear
  for (const p of partRows) {
    if (input.stageId && p.stageId && p.stageId !== input.stageId) continue
    ensureTeam(p.teamId)
  }

  let seriesCount = 0
  for (const m of matchRows) {
    if (m.status !== 'completed') continue
    if (!m.teamAId || !m.teamBId) continue
    if (input.stageId && m.stageId !== input.stageId) continue
    if (input.groupName) {
      const g = (m.groupName || m.seriesDetails?.group || '').toLowerCase()
      if (g !== input.groupName.trim().toLowerCase()) continue
    }

    seriesCount += 1
    const a = ensureTeam(m.teamAId)
    const b = ensureTeam(m.teamBId)
    const sA = Number(m.teamAScore ?? 0)
    const sB = Number(m.teamBScore ?? 0)

    a.played += 1
    b.played += 1
    a.mapsWon += sA
    a.mapsLost += sB
    b.mapsWon += sB
    b.mapsLost += sA

    if (sA > sB) {
      a.wins += 1
      b.losses += 1
      a.points += 3
    } else if (sB > sA) {
      b.wins += 1
      a.losses += 1
      b.points += 3
    } else {
      a.draws += 1
      b.draws += 1
      a.points += 1
      b.points += 1
    }
  }

  const standings = Array.from(table.values())
    .map((r) => ({
      ...r,
      mapDiff: r.mapsWon - r.mapsLost,
      winRate: r.played > 0 ? Math.round((r.wins / r.played) * 100) : 0,
    }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.wins - a.wins ||
        b.mapDiff - a.mapDiff ||
        b.mapsWon - a.mapsWon ||
        a.teamName.localeCompare(b.teamName)
    )

  return {
    tournamentId: t.id,
    tournamentName: t.name,
    completedSeriesCount: seriesCount,
    standings,
  }
}

/**
 * #5: Automatically advances winner (via nextMatchLabel) and loser (via loserNextLabel)
 * into matching downstream bracket matches in the same tournament.
 */
export async function advanceBracketMatch(actor: AdminActor, matchId: string) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const [src] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1)
  if (!src) throw new Error('Match not found')

  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, src.tournamentId))
    .limit(1)
  if (!t) throw new Error('Tournament not found')
  if (t.verifiedLocked && actor.role !== 'super_admin') {
    throw new Error('Tournament is verified & locked by Super Admin.')
  }
  assertPermission(actor, 'manage_player_stats', t.gameId)

  if (src.status !== 'completed') {
    throw new Error('Only completed matches can advance teams.')
  }
  if (!src.teamAId || !src.teamBId) {
    throw new Error('Both teams must be set before advancing.')
  }
  if (src.teamAScore === src.teamBScore) {
    throw new Error('Series score is tied — cannot determine winner/loser automatically.')
  }

  const winnerId = src.teamAScore > src.teamBScore ? src.teamAId : src.teamBId
  const loserId = src.teamAScore > src.teamBScore ? src.teamBId : src.teamAId

  const nextLabel = src.seriesDetails?.nextMatchLabel?.trim() || ''
  const loserLabel = src.seriesDetails?.loserNextLabel?.trim() || ''
  if (!nextLabel && !loserLabel) {
    return { ok: true, advanced: [], note: 'No nextMatchLabel or loserNextLabel set on this match.' }
  }

  const allMatches = await db
    .select()
    .from(matches)
    .where(eq(matches.tournamentId, src.tournamentId))

  const advanced: Array<{ role: 'winner' | 'loser'; targetMatchId: string; targetTitle: string; slot: 'teamA' | 'teamB' }> = []

  const placeIntoTarget = async (label: string, teamId: string, role: 'winner' | 'loser') => {
    const lc = label.toLowerCase()
    const target = allMatches.find(
      (m) =>
        m.id !== src.id &&
        (m.title.toLowerCase() === lc ||
          m.title.toLowerCase().includes(lc) ||
          (m.seriesDetails?.round || '').toLowerCase() === lc ||
          (m.seriesDetails?.teamATbdLabel || '').toLowerCase().includes(src.title.toLowerCase()) ||
          (m.seriesDetails?.teamBTbdLabel || '').toLowerCase().includes(src.title.toLowerCase()))
    )
    if (!target) return

    let slot: 'teamA' | 'teamB' | null = null
    if (!target.teamAId || target.teamAId === teamId) {
      slot = 'teamA'
    } else if (!target.teamBId || target.teamBId === teamId) {
      slot = 'teamB'
    }
    if (!slot) return

    await db
      .update(matches)
      .set(slot === 'teamA' ? { teamAId: teamId } : { teamBId: teamId })
      .where(eq(matches.id, target.id))

    if (slot === 'teamA') target.teamAId = teamId
    else target.teamBId = teamId

    advanced.push({ role, targetMatchId: target.id, targetTitle: target.title, slot })
  }

  if (nextLabel) await placeIntoTarget(nextLabel, winnerId, 'winner')
  if (loserLabel) await placeIntoTarget(loserLabel, loserId, 'loser')

  if (advanced.length > 0) {
    await db.insert(auditLogs).values({
      actorEmail: actor.email.toLowerCase(),
      action: 'advance_bracket_match',
      entityType: 'match',
      entityId: src.id,
      afterData: { advanced },
      details: { source: 'mcp', title: src.title },
    })
  }

  return { ok: true, sourceMatchId: src.id, winnerId, loserId, advanced }
}

/**
 * #10: Complete tournament data integrity validator.
 */
export async function validateTournamentData(input: {
  tournamentId?: string
  tournamentSlug?: string
}) {
  const db = getDb()
  const t = await resolveTournament(input)

  const [stageRows, partRows, matchRows] = await Promise.all([
    db.select().from(tournamentStages).where(eq(tournamentStages.tournamentId, t.id)),
    db.select().from(tournamentParticipants).where(eq(tournamentParticipants.tournamentId, t.id)),
    db.select().from(matches).where(eq(matches.tournamentId, t.id)),
  ])

  const errors: string[] = []
  const warnings: string[] = []

  if (!t.startsAt) errors.push('Missing tournament startsAt date.')
  if (!t.endsAt) warnings.push('Missing tournament endsAt date.')
  if (t.startsAt && t.endsAt && new Date(t.endsAt) < new Date(t.startsAt)) {
    errors.push('Tournament endsAt is earlier than startsAt.')
  }
  if (!t.logoUrl) warnings.push('Missing tournament logoUrl.')
  if (!t.bannerUrl) warnings.push('Missing tournament bannerUrl.')

  if (stageRows.length === 0) warnings.push('No stages configured for this tournament.')
  if (partRows.length === 0) warnings.push('No participating teams added yet.')

  // Duplicate participants check
  const seenTeams = new Set<string>()
  const dupTeams = new Set<string>()
  for (const p of partRows) {
    if (seenTeams.has(p.teamId)) dupTeams.add(p.teamId)
    seenTeams.add(p.teamId)
  }
  if (dupTeams.size > 0) {
    errors.push(`${dupTeams.size} duplicate team participant row(s) detected.`)
  }

  const stageIds = new Set(stageRows.map((s) => s.id))
  for (const m of matchRows) {
    if (m.stageId && !stageIds.has(m.stageId)) {
      errors.push(`Match "${m.title}" references a missing stageId (${m.stageId}).`)
    }
    if (m.teamAId && !seenTeams.has(m.teamAId)) {
      warnings.push(`Match "${m.title}" uses teamAId not listed in tournament participants.`)
    }
    if (m.teamBId && !seenTeams.has(m.teamBId)) {
      warnings.push(`Match "${m.title}" uses teamBId not listed in tournament participants.`)
    }
    if (m.teamAId && m.teamBId && m.teamAId === m.teamBId) {
      errors.push(`Match "${m.title}" has the same team on both sides.`)
    }
    if (m.status === 'completed' && m.teamAId && m.teamBId && m.teamAScore === 0 && m.teamBScore === 0) {
      warnings.push(`Completed series match "${m.title}" has 0–0 score.`)
    }
    if (m.status === 'completed' && m.seriesDetails?.maps?.length === 0 && (m.teamAScore > 0 || m.teamBScore > 0)) {
      warnings.push(`Completed match "${m.title}" has no per-map breakdown logged.`)
    }
  }

  const score = Math.max(0, 100 - errors.length * 15 - warnings.length * 4)

  return {
    tournamentId: t.id,
    tournamentName: t.name,
    status: t.status,
    score,
    valid: errors.length === 0,
    stats: {
      stages: stageRows.length,
      participants: partRows.length,
      matches: matchRows.length,
      completedMatches: matchRows.filter((m) => m.status === 'completed').length,
    },
    errors,
    warnings,
  }
}
