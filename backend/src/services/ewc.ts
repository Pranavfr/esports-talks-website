import { and, asc, eq, isNull } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  ewcSeasonSettings,
  games,
  matches,
  orgs,
  teams,
  tournamentParticipants,
  tournaments,
} from '../db/schema/index'
import { getPublicTournamentDetail } from './store'

export const EWC_CLUB_POINTS_BY_PLACEMENT: Array<{ label: string; min: number; max: number; points: number }> = [
  { label: '1st', min: 1, max: 1, points: 1000 },
  { label: '2nd', min: 2, max: 2, points: 750 },
  { label: '3rd', min: 3, max: 3, points: 500 },
  { label: '4th', min: 4, max: 4, points: 300 },
  { label: '5th', min: 5, max: 5, points: 200 },
  { label: '6th', min: 6, max: 6, points: 150 },
  { label: '7th', min: 7, max: 7, points: 100 },
  { label: '8th', min: 8, max: 8, points: 50 },
]

export function defaultEwcClubPoints(placement: number | null | undefined): number {
  if (!placement || placement < 1 || placement > 8) return 0
  const tier = EWC_CLUB_POINTS_BY_PLACEMENT.find(
    (t) => placement >= t.min && placement <= t.max
  )
  return tier?.points ?? 0
}

function toIso(d: Date | string | null | undefined): string | null {
  if (!d) return null
  if (typeof d === 'string') return d
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

function inferSeasonYear(t: { seasonYear: number | null; startsAt: Date | string | null; name: string }): number {
  if (t.seasonYear && t.seasonYear > 2000) return t.seasonYear
  const m = t.name.match(/\b(202\d)\b/)
  if (m) return Number(m[1])
  if (t.startsAt) {
    const d = new Date(t.startsAt)
    if (!Number.isNaN(d.getTime())) return d.getUTCFullYear()
  }
  return new Date().getUTCFullYear()
}

export interface EwcClubRow {
  rank: number
  orgId: string
  orgName: string
  orgSlug: string
  orgShortCode: string
  orgLogoUrl: string | null
  country: string
  clubPoints: number
  prizeWonUsd: number
  prizeWonInr: number
  titlesEntered: number
  podiums: number
  wins: number
  runnerUps: number
  top8Count: number
  eligibleForOverallTitle: boolean
  eligibleForClubPrize: boolean
  isPartnerClub: boolean
  partnerYear: number | null
  bestGames: string[]
}

export interface EwcPartnerClub {
  id: string
  name: string
  slug: string
  shortCode: string
  logoUrl: string | null
  country: string
  region: string
  partnerYear: number | null
}

export interface EwcGameCard {
  gameId: string
  gameSlug: string
  gameName: string
  gameShortName: string
  gameLogoUrl: string | null
  tournamentId: string
  tournamentSlug: string
  tournamentName: string
  status: string
  startsAt: string | null
  endsAt: string | null
  prizePoolUsd: number
  prizePoolInr: number
  teamsCount: number
  seasonYear: number
}

export async function getEwcHubData(requestedYear?: number | null) {
  if (!isDatabaseConfigured()) {
    return {
      seasonYear: requestedYear ?? new Date().getUTCFullYear(),
      availableYears: [] as number[],
      seasonNote: null as string | null,
      totals: {
        games: 0,
        gamesPrizeUsd: 0,
        gamesPrizeInr: 0,
        clubChampionshipPrizeUsd: 0,
        clubChampionshipPrizeInr: 0,
        prizeUsd: 0,
        prizeInr: 0,
        orgs: 0,
        liveCount: 0,
        partnerClubs: 0,
      },
      clubLeaderboard: [] as EwcClubRow[],
      partnerClubs: [] as EwcPartnerClub[],
      gameCards: [] as EwcGameCard[],
      indiaOrgs: [] as EwcClubRow[],
      pointsFormula: EWC_CLUB_POINTS_BY_PLACEMENT,
      liveMatches: [] as Array<{
        id: string
        title: string
        gameSlug: string
        gameName: string
        tournamentSlug: string
        status: string
        scheduledAt: string | null
      }>,
    }
  }

  const db = getDb()
  const allTourneys = await db
    .select()
    .from(tournaments)
    .where(and(isNull(tournaments.archivedAt)))
    .orderBy(asc(tournaments.startsAt))

  // Match tournaments explicitly tagged seriesSlug='ewc' OR named Esports World Cup / EWC
  // (excluding any tournament explicitly untagged via seriesSlug='ewc-excluded').
  const ewcTourneys = allTourneys.filter((t) => {
    const slug = (t.seriesSlug ?? '').toLowerCase()
    if (slug === 'ewc-excluded') return false
    return slug === 'ewc' || /\besports world cup\b|\bewc\b/i.test(t.name)
  })

  const yearSet = new Set<number>()
  for (const t of ewcTourneys) yearSet.add(inferSeasonYear(t))
  const availableYears = Array.from(yearSet).sort((a, b) => b - a)

  const activeYear =
    requestedYear && availableYears.includes(requestedYear)
      ? requestedYear
      : availableYears[0] ?? new Date().getUTCFullYear()

  const seasonTourneys = ewcTourneys.filter((t) => inferSeasonYear(t) === activeYear)
  const [gameRows, orgRows, teamRows, partRows, matchRows, seasonSettingRows] = await Promise.all([
    db.select().from(games),
    db.select().from(orgs).where(isNull(orgs.archivedAt)),
    db.select({ id: teams.id, orgId: teams.orgId, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl }).from(teams),
    db.select().from(tournamentParticipants),
    db.select({
      id: matches.id,
      tournamentId: matches.tournamentId,
      title: matches.title,
      status: matches.status,
      scheduledAt: matches.scheduledAt,
    }).from(matches),
    db
      .select()
      .from(ewcSeasonSettings)
      .where(eq(ewcSeasonSettings.seasonYear, activeYear))
      .limit(1)
      .catch(() => []),
  ])
  const seasonSetting = seasonSettingRows[0] ?? null
  const clubChampionshipPrizeUsd = Number(seasonSetting?.clubChampionshipPrizeUsd ?? 0)
  const clubChampionshipPrizeInr = Number(seasonSetting?.clubChampionshipPrizeInr ?? 0)

  const gameMap = new Map(gameRows.map((g) => [g.id, g]))
  const orgMap = new Map(orgRows.map((o) => [o.id, o]))
  const teamMap = new Map(teamRows.map((tm) => [tm.id, tm]))
  const seasonTourneyIds = new Set(seasonTourneys.map((t) => t.id))

  // Official EWC Partner Clubs (existing orgs flagged is_ewc_partner = true)
  const partnerClubs: EwcPartnerClub[] = orgRows
    .filter((o) => Boolean(o.isEwcPartner))
    .map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      shortCode: o.shortCode,
      logoUrl: o.logoUrl ?? null,
      country: o.country,
      region: o.region,
      partnerYear: o.ewcPartnerYear ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const clubAgg = new Map<
    string,
    Omit<EwcClubRow, 'rank' | 'titlesEntered' | 'bestGames' | 'eligibleForOverallTitle' | 'eligibleForClubPrize'> & {
      gameSet: Set<string>
      // Official multi-entry dedupe: only highest-scoring/placing roster per org per tournament scores points!
      bestPerTournament: Map<string, { pts: number; placement: number | null }>
    }
  >()
  const teamsPerTourney = new Map<string, number>()

  for (const p of partRows) {
    if (!seasonTourneyIds.has(p.tournamentId)) continue
    teamsPerTourney.set(p.tournamentId, (teamsPerTourney.get(p.tournamentId) ?? 0) + 1)

    const tm = teamMap.get(p.teamId)
    const orgId = p.orgId || tm?.orgId || null
    if (!orgId) continue
    const org = orgMap.get(orgId)
    if (!org) continue

    const t = seasonTourneys.find((x) => x.id === p.tournamentId)
    const g = t ? gameMap.get(t.gameId) : null
    const pts =
      p.clubPointsOverride !== null && p.clubPointsOverride !== undefined
        ? p.clubPointsOverride
        : defaultEwcClubPoints(p.finalPlacement)

    let row = clubAgg.get(orgId)
    if (!row) {
      row = {
        orgId: org.id,
        orgName: org.name,
        orgSlug: org.slug,
        orgShortCode: org.shortCode,
        orgLogoUrl: org.logoUrl,
        country: org.country,
        clubPoints: 0,
        prizeWonUsd: 0,
        prizeWonInr: 0,
        podiums: 0,
        wins: 0,
        runnerUps: 0,
        top8Count: 0,
        isPartnerClub: Boolean(org.isEwcPartner),
        partnerYear: org.ewcPartnerYear ?? null,
        gameSet: new Set<string>(),
        bestPerTournament: new Map(),
      }
      clubAgg.set(orgId, row)
    }

    // Prize money always sums across all participating teams
    row.prizeWonUsd += p.prizeWonUsd ?? 0
    row.prizeWonInr += p.prizeWonInr ?? 0
    if (g) row.gameSet.add(g.shortName || g.name)

    // Keep ONLY best finish per org per tournament for Club Championship points & tiebreakers
    const prev = row.bestPerTournament.get(p.tournamentId)
    const placement = p.finalPlacement ?? null
    const isBetter =
      !prev ||
      pts > prev.pts ||
      (pts === prev.pts && placement !== null && (prev.placement === null || placement < prev.placement))
    if (isBetter) {
      row.bestPerTournament.set(p.tournamentId, { pts, placement })
    }
  }

  const clubLeaderboard: EwcClubRow[] = Array.from(clubAgg.values())
    .map(({ gameSet, bestPerTournament, ...r }) => {
      let clubPoints = 0
      let wins = 0
      let runnerUps = 0
      let podiums = 0
      let top8Count = 0
      for (const entry of bestPerTournament.values()) {
        clubPoints += entry.pts
        if (entry.placement === 1) wins += 1
        if (entry.placement === 2) runnerUps += 1
        if (entry.placement !== null && entry.placement >= 1 && entry.placement <= 3) podiums += 1
        if (entry.placement !== null && entry.placement >= 1 && entry.placement <= 8) top8Count += 1
      }
      return {
        ...r,
        clubPoints,
        wins,
        runnerUps,
        podiums,
        top8Count,
        eligibleForOverallTitle: wins >= 1 && top8Count >= 2,
        eligibleForClubPrize: top8Count >= 2,
        titlesEntered: gameSet.size,
        bestGames: Array.from(gameSet).slice(0, 4),
      }
    })
    .sort(
      (a, b) =>
        b.clubPoints - a.clubPoints ||
        b.wins - a.wins ||
        b.runnerUps - a.runnerUps ||
        b.podiums - a.podiums ||
        b.prizeWonUsd - a.prizeWonUsd ||
        a.orgName.localeCompare(b.orgName)
    )
    .map((r, i) => ({ ...r, rank: i + 1 }))

  const gameCards: EwcGameCard[] = seasonTourneys.map((t) => {
    const g = gameMap.get(t.gameId)
    return {
      gameId: t.gameId,
      gameSlug: g?.slug ?? 'esports',
      gameName: g?.name ?? 'Esports',
      gameShortName: g?.shortName ?? g?.slug?.toUpperCase() ?? 'EWC',
      gameLogoUrl: g?.logoUrl ?? null,
      tournamentId: t.id,
      tournamentSlug: t.slug,
      tournamentName: t.name,
      status: t.status,
      startsAt: toIso(t.startsAt),
      endsAt: toIso(t.endsAt),
      prizePoolUsd: t.prizePoolUsd ?? 0,
      prizePoolInr: t.prizePoolInr ?? 0,
      teamsCount: teamsPerTourney.get(t.id) ?? 0,
      seasonYear: inferSeasonYear(t),
    }
  })

  const indiaOrgs = clubLeaderboard.filter((c) =>
    /india|\bin\b/i.test(c.country || '')
  )

  const liveMatches = matchRows
    .filter(
      (m) =>
        seasonTourneyIds.has(m.tournamentId) &&
        (m.status === 'live' || m.status === 'scheduled')
    )
    .slice(0, 12)
    .map((m) => {
      const t = seasonTourneys.find((x) => x.id === m.tournamentId)
      const g = t ? gameMap.get(t.gameId) : null
      return {
        id: m.id,
        title: m.title,
        gameSlug: g?.slug ?? 'esports',
        gameName: g?.shortName ?? g?.name ?? 'EWC',
        tournamentSlug: t?.slug ?? '',
        status: m.status,
        scheduledAt: toIso(m.scheduledAt),
      }
    })

  const gamesPrizeUsd = gameCards.reduce((s, g) => s + g.prizePoolUsd, 0)
  const gamesPrizeInr = gameCards.reduce((s, g) => s + g.prizePoolInr, 0)

  return {
    seasonYear: activeYear,
    availableYears,
    seasonNote: seasonSetting?.note ?? null,
    totals: {
      games: gameCards.length,
      gamesPrizeUsd,
      gamesPrizeInr,
      clubChampionshipPrizeUsd,
      clubChampionshipPrizeInr,
      prizeUsd: gamesPrizeUsd + clubChampionshipPrizeUsd,
      prizeInr: gamesPrizeInr + clubChampionshipPrizeInr,
      orgs: clubLeaderboard.length,
      liveCount: gameCards.filter((g) => g.status === 'live').length,
      partnerClubs: partnerClubs.length,
    },
    clubLeaderboard,
    partnerClubs,
    gameCards,
    indiaOrgs,
    pointsFormula: EWC_CLUB_POINTS_BY_PLACEMENT,
    liveMatches,
  }
}

export async function getEwcGameData(gameSlug: string, requestedYear?: number | null) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const [game] = await db
    .select()
    .from(games)
    .where(eq(games.slug, gameSlug.toLowerCase()))
    .limit(1)
  if (!game) return null

  const gameTourneys = await db
    .select()
    .from(tournaments)
    .where(and(eq(tournaments.gameId, game.id), isNull(tournaments.archivedAt)))

  const ewcTourneys = gameTourneys.filter((t) => {
    const slug = (t.seriesSlug ?? '').toLowerCase()
    if (slug === 'ewc-excluded') return false
    return slug === 'ewc' || /\besports world cup\b|\bewc\b/i.test(t.name)
  })
  if (ewcTourneys.length === 0) return null

  ewcTourneys.sort((a, b) => inferSeasonYear(b) - inferSeasonYear(a))
  const chosen =
    (requestedYear && ewcTourneys.find((t) => inferSeasonYear(t) === requestedYear)) ||
    ewcTourneys[0]

  const [detail, partRows] = await Promise.all([
    getPublicTournamentDetail(game.slug, chosen.slug),
    db
      .select({
        id: tournamentParticipants.id,
        teamId: tournamentParticipants.teamId,
        qualificationPath: tournamentParticipants.qualificationPath,
        clubPointsOverride: tournamentParticipants.clubPointsOverride,
        finalPlacement: tournamentParticipants.finalPlacement,
      })
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.tournamentId, chosen.id)),
  ])

  return {
    game,
    seasonYear: inferSeasonYear(chosen),
    availableYears: Array.from(new Set(ewcTourneys.map(inferSeasonYear))).sort((a, b) => b - a),
    tournament: detail,
    qualificationMeta: partRows.map((m) => ({
      participantId: m.id,
      teamId: m.teamId,
      qualificationPath: m.qualificationPath,
      clubPoints:
        m.clubPointsOverride !== null && m.clubPointsOverride !== undefined
          ? m.clubPointsOverride
          : defaultEwcClubPoints(m.finalPlacement),
    })),
    clubPointsTable: EWC_CLUB_POINTS_BY_PLACEMENT,
  }
}
