export type CompareGenre = 'battle_royale' | 'moba' | 'tactical_fps' | 'tournament'

export interface CompareTournamentStat {
  matchesPlayed: number
  elims: number
  assists: number
  damage: number
  mvps: number
  teamPlacement: number | null
  prizeShareInr: number
}

export interface ComparePlayerInput {
  id: string
  ign: string
  slug: string
  totalElims: number
  matchesPlayed: number
  tournamentStats?: CompareTournamentStat[]
}

export interface CompareMetricRow {
  key: string
  label: string
  valA: number
  valB: number
  displayA: string
  displayB: string
  higherIsBetter: boolean
  weight: number
  hasData: boolean
  winner: 'a' | 'b' | 'tie'
}

export interface GameComparisonResult {
  genre: CompareGenre
  subtitle: string
  rows: CompareMetricRow[]
  scoreA: number
  scoreB: number
  overallWinner: 'a' | 'b' | 'tie' | null
}

const BR_SLUGS = new Set([
  'bgmi',
  'pubgm',
  'pubg-mobile',
  'pubg',
  'freefire',
  'free-fire',
  'ff',
  'apex',
  'apex-legends',
  'warzone',
  'wz',
  'codm',
  'cod-mobile',
  'fortnite',
  'fn',
  'naraka',
  'new-state-mobile',
  'pubg-new-state',
  'blood-strike',
])

const MOBA_SLUGS = new Set([
  'mlbb',
  'hok',
  'honor-of-kings',
  'lol',
  'league-of-legends',
  'dota2',
  'dota-2',
  'wild-rift',
  'wr',
  'aov',
  'arena-of-valor',
  'smite-2',
  'smite2',
  'deadlock',
])

const FPS_SLUGS = new Set([
  'valorant',
  'cs2',
  'counter-strike-2',
  'r6',
  'rainbow-six-siege',
  'ow2',
  'overwatch-2',
  'cod',
  'call-of-duty',
  'halo',
  'halo-infinite',
  'crossfire',
  'cf',
  'standoff-2',
  'so2',
  'marvel-rivals',
  'fragpunk',
  'the-finals',
  'csgo',
  'r6s',
])

export function getCompareGenre(gameSlug: string): CompareGenre {
  const s = gameSlug.toLowerCase().trim()
  if (BR_SLUGS.has(s)) return 'battle_royale'
  if (MOBA_SLUGS.has(s)) return 'moba'
  if (FPS_SLUGS.has(s)) return 'tactical_fps'
  return 'tournament'
}

interface AggregatedStats {
  totalElims: number
  matchesPlayed: number
  elimsPerMatch: number
  eventsPlayed: number
  mvps: number
  mvpRate: number
  assists: number
  totalDamage: number
  avgDamage: number
  titles: number
  podiums: number
  avgPlacement: number | null
  prizeShareInr: number
}

function aggregatePlayer(p: ComparePlayerInput): AggregatedStats {
  const tStats = Array.isArray(p.tournamentStats) ? p.tournamentStats : []
  const trackedMatches = tStats.reduce((sum, s) => sum + (s.matchesPlayed || 0), 0)
  const trackedElims = tStats.reduce((sum, s) => sum + (s.elims || 0), 0)
  const totalElims = Math.max(p.totalElims || 0, trackedElims)
  const matchesPlayed = Math.max(p.matchesPlayed || 0, trackedMatches)
  const mvps = tStats.reduce((sum, s) => sum + (s.mvps || 0), 0)
  const assists = tStats.reduce((sum, s) => sum + (s.assists || 0), 0)
  const totalDamage = tStats.reduce((sum, s) => sum + (s.damage || 0), 0)
  const titles = tStats.filter((s) => s.teamPlacement === 1).length
  const podiums = tStats.filter(
    (s) => s.teamPlacement != null && s.teamPlacement >= 1 && s.teamPlacement <= 3
  ).length
  const placements = tStats
    .map((s) => s.teamPlacement)
    .filter((pl): pl is number => typeof pl === 'number' && pl > 0)
  const avgPlacement = placements.length
    ? placements.reduce((sum, x) => sum + x, 0) / placements.length
    : null
  const prizeShareInr = tStats.reduce((sum, s) => sum + (s.prizeShareInr || 0), 0)
  const eventsPlayed = tStats.length
  const denomMatches = matchesPlayed > 0 ? matchesPlayed : trackedMatches
  const mvpDenom = eventsPlayed > 0 ? eventsPlayed : denomMatches

  return {
    totalElims,
    matchesPlayed,
    elimsPerMatch: denomMatches > 0 ? totalElims / denomMatches : 0,
    eventsPlayed,
    mvps,
    mvpRate: mvpDenom > 0 ? (mvps / mvpDenom) * 100 : 0,
    assists,
    totalDamage,
    avgDamage: trackedMatches > 0 ? totalDamage / trackedMatches : 0,
    titles,
    podiums,
    avgPlacement,
    prizeShareInr,
  }
}

function makeRow(params: {
  key: string
  label: string
  valA: number
  valB: number
  format: (v: number, isMissing: boolean) => string
  higherIsBetter?: boolean
  weight: number
  missingA?: boolean
  missingB?: boolean
}): CompareMetricRow {
  const higherIsBetter = params.higherIsBetter ?? true
  const mA = params.missingA ?? false
  const mB = params.missingB ?? false
  const hasData = (!mA && params.valA > 0) || (!mB && params.valB > 0)

  let winner: 'a' | 'b' | 'tie' = 'tie'
  if (hasData) {
    if (!mA && mB) winner = 'a'
    else if (mA && !mB) winner = 'b'
    else if (!mA && !mB && params.valA !== params.valB) {
      if (higherIsBetter) winner = params.valA > params.valB ? 'a' : 'b'
      else winner = params.valA < params.valB ? 'a' : 'b'
    }
  }

  return {
    key: params.key,
    label: params.label,
    valA: params.valA,
    valB: params.valB,
    displayA: params.format(params.valA, mA),
    displayB: params.format(params.valB, mB),
    higherIsBetter,
    weight: params.weight,
    hasData,
    winner,
  }
}

const fmtInt = (v: number, missing: boolean) =>
  missing ? '—' : Math.round(v).toLocaleString()
const fmtDec = (v: number, missing: boolean) => (missing ? '—' : v.toFixed(2))
const fmtPct = (v: number, missing: boolean) => (missing ? '—' : `${v.toFixed(1)}%`)
const fmtPlace = (v: number, missing: boolean) => (missing ? '—' : `#${v.toFixed(1)}`)
const fmtInr = (v: number, missing: boolean) =>
  missing || v <= 0 ? '—' : `₹${Math.round(v).toLocaleString('en-IN')}`

export function buildGameComparison(
  gameSlug: string,
  playerA: ComparePlayerInput,
  playerB: ComparePlayerInput
): GameComparisonResult {
  const genre = getCompareGenre(gameSlug)
  const a = aggregatePlayer(playerA)
  const b = aggregatePlayer(playerB)

  const rowElims = (weight: number, label = 'Total Eliminations') =>
    makeRow({
      key: 'elims',
      label,
      valA: a.totalElims,
      valB: b.totalElims,
      format: fmtInt,
      weight,
    })

  const rowElimsPerMatch = (weight: number, label = 'Finishes / Match') =>
    makeRow({
      key: 'elims_per_match',
      label,
      valA: a.elimsPerMatch,
      valB: b.elimsPerMatch,
      format: fmtDec,
      weight,
    })

  const rowMatches = (weight: number) =>
    makeRow({
      key: 'matches',
      label: 'Matches Played',
      valA: a.matchesPlayed,
      valB: b.matchesPlayed,
      format: fmtInt,
      weight,
    })

  const rowMvps = (weight: number, label = 'MVPs') =>
    makeRow({
      key: 'mvps',
      label,
      valA: a.mvps,
      valB: b.mvps,
      format: fmtInt,
      weight,
    })

  const rowMvpRate = (weight: number) =>
    makeRow({
      key: 'mvp_rate',
      label: 'MVP Rate (per Event)',
      valA: a.mvpRate,
      valB: b.mvpRate,
      format: fmtPct,
      weight,
    })

  const rowAssists = (weight: number) =>
    makeRow({
      key: 'assists',
      label: 'Assists',
      valA: a.assists,
      valB: b.assists,
      format: fmtInt,
      weight,
    })

  const rowAvgDamage = (weight: number) =>
    makeRow({
      key: 'avg_damage',
      label: 'Avg Damage / Match',
      valA: a.avgDamage,
      valB: b.avgDamage,
      format: fmtInt,
      weight,
    })

  const rowTitles = (weight: number) =>
    makeRow({
      key: 'titles',
      label: 'Tournament Titles (#1)',
      valA: a.titles,
      valB: b.titles,
      format: fmtInt,
      weight,
    })

  const rowPodiums = (weight: number) =>
    makeRow({
      key: 'podiums',
      label: 'Top 3 Finishes',
      valA: a.podiums,
      valB: b.podiums,
      format: fmtInt,
      weight,
    })

  const rowAvgPlacement = (weight: number) =>
    makeRow({
      key: 'avg_placement',
      label: 'Avg Placement (Lower = Better)',
      valA: a.avgPlacement ?? 0,
      valB: b.avgPlacement ?? 0,
      format: fmtPlace,
      higherIsBetter: false,
      weight,
      missingA: a.avgPlacement === null,
      missingB: b.avgPlacement === null,
    })

  const rowEvents = (weight: number) =>
    makeRow({
      key: 'events',
      label: 'Tournaments Played',
      valA: a.eventsPlayed,
      valB: b.eventsPlayed,
      format: fmtInt,
      weight,
    })

  const rowPrize = (weight: number) =>
    makeRow({
      key: 'prize',
      label: 'Tracked Prize Share',
      valA: a.prizeShareInr,
      valB: b.prizeShareInr,
      format: fmtInr,
      weight,
    })

  let subtitle = ''
  let candidates: CompareMetricRow[] = []
  let coreKeys: Set<string>

  if (genre === 'moba') {
    subtitle = 'Compared by MVPs, tournament titles, podium finishes, and playmaking impact.'
    candidates = [
      rowMvps(3, 'Tournament MVPs'),
      rowMvpRate(2),
      rowTitles(2.5),
      rowPodiums(1.5),
      rowAvgPlacement(1.5),
      rowEvents(0.5),
      rowAssists(1),
      rowElims(1, 'Kills / Eliminations'),
      rowPrize(1),
    ]
    coreKeys = new Set(['mvps', 'titles', 'podiums', 'events'])
  } else if (genre === 'battle_royale') {
    subtitle = 'Compared by finishes per match, total eliminations, match volume, and tournament results.'
    candidates = [
      rowElimsPerMatch(3, 'Finishes / Match'),
      rowElims(2.5, 'Total Finishes'),
      rowMatches(1),
      rowMvps(2, 'MVPs'),
      rowAvgDamage(1.5),
      rowTitles(2),
      rowPodiums(1),
      rowAvgPlacement(1.5),
      rowPrize(1),
    ]
    coreKeys = new Set(['elims_per_match', 'elims', 'matches', 'mvps'])
  } else if (genre === 'tactical_fps') {
    subtitle = 'Compared by MVPs, eliminations per match, kills, assists, and championship finishes.'
    candidates = [
      rowMvps(2.5, 'MVPs'),
      rowElimsPerMatch(2.5, 'Kills / Match'),
      rowElims(2, 'Total Kills'),
      rowAssists(1),
      rowMatches(0.5),
      rowTitles(2),
      rowPodiums(1.5),
      rowAvgPlacement(1.5),
      rowPrize(1),
    ]
    coreKeys = new Set(['mvps', 'elims_per_match', 'elims', 'titles'])
  } else {
    subtitle = 'Compared by championship wins, podium finishes, average placement, and prize share.'
    candidates = [
      rowTitles(3),
      rowPodiums(2),
      rowAvgPlacement(2),
      rowMvps(2, 'MVPs'),
      rowEvents(1),
      rowMatches(0.5),
      rowPrize(1.5),
    ]
    coreKeys = new Set(['titles', 'podiums', 'avg_placement', 'events'])
  }

  // Always show core metrics for this game; show optional metrics only when at least one player has recorded data
  const rows = candidates.filter((r) => coreKeys.has(r.key) || r.hasData)

  let scoreA = 0
  let scoreB = 0
  let anyCompared = false
  for (const r of rows) {
    if (!r.hasData) continue
    anyCompared = true
    if (r.winner === 'a') scoreA += r.weight
    else if (r.winner === 'b') scoreB += r.weight
  }

  const overallWinner = !anyCompared
    ? null
    : scoreA > scoreB
      ? 'a'
      : scoreB > scoreA
        ? 'b'
        : 'tie'

  return { genre, subtitle, rows, scoreA, scoreB, overallWinner }
}
