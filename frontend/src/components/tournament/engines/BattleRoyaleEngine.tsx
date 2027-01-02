'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Crown, Crosshair, Flame, Trophy } from 'lucide-react'
import { ShareButton } from '@/components/ui/ShareButton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Media } from '@/components/ui/Media'
import { BrPerformanceRadar } from './BrPerformanceRadar'
import { DownloadStandingsButton } from './DownloadStandingsButton'
import { playerProfileHref } from '@/lib/player-profile'
import type { BrStandingRow } from '@esportstalks/backend'

export interface TournamentMatchFixtureMeta {
  round: string | null
  roundOrder: number | null
  bracketSide:
    | 'group'
    | 'swiss'
    | 'play_in'
    | 'upper'
    | 'lower'
    | 'grand_final'
    | 'single_elim'
    | 'third_place'
    | null
  slotOrder: number | null
  group: string | null
  teamATbdLabel?: string | null
  teamBTbdLabel?: string | null
  nextMatchLabel?: string | null
  loserNextLabel?: string | null
  matchUrl?: string | null
}

export interface SeriesMapDraft {
  teamAPicks?: string[]
  teamABans?: string[]
  teamBPicks?: string[]
  teamBBans?: string[]
}

export interface TournamentMatchItem {
  id: string
  stageName: string | null
  stageType?: string | null
  groupName?: string | null
  matchNumber: number
  title: string
  mapName: string | null
  status: string
  scheduledAt?: string | null
  streamUrl?: string | null
  teamAId?: string | null
  teamAName: string | null
  teamATag: string | null
  teamASlug?: string | null
  teamALogoUrl?: string | null
  teamBId?: string | null
  teamBName: string | null
  teamBTag: string | null
  teamBSlug?: string | null
  teamBLogoUrl?: string | null
  teamAScore: number | null
  teamBScore: number | null
  bestOf?: number | null
  casters?: string[]
  seriesMaps: {
    map: string
    teamA: number
    teamB: number
    winner?: 'teamA' | 'teamB' | 'draw'
    duration?: string
    mvp?: string
    draft?: SeriesMapDraft
  }[]
  fixture?: TournamentMatchFixtureMeta
  brResults: {
    teamId: string
    teamName: string
    teamTag: string
    placement: number
    placementPoints: number
    elims: number
    totalPoints: number
    isWwcd: boolean
  }[]
}

export interface TournamentPlayerStatItem {
  playerId: string
  playerIgn: string
  playerSlug: string
  playerPhotoUrl: string | null
  teamTag: string | null
  matchesPlayed: number
  elims: number
  assists: number
  damage: number
  mvps: number
  teamPlacement: number | null
}

export interface AdvancementZone {
  fromRank: number
  toRank: number
  label: string
  color: 'emerald' | 'amber' | 'rose' | 'purple' | 'sky'
}

type PlayerSortKey = 'elims' | 'mvps' | 'damage' | 'kpm'

interface BattleRoyaleEngineProps {
  gameSlug: string
  standings: BrStandingRow[]
  matches: TournamentMatchItem[]
  playerStats: TournamentPlayerStatItem[]
  activeStageName?: string | null
  qualifyCount?: number | null
  advancementZones?: AdvancementZone[]
}

const ZONE_STYLE: Record<
  AdvancementZone['color'],
  { pill: string; bar: string; dot: string }
> = {
  emerald: {
    pill: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-400',
    bar: 'border-l-2 border-l-emerald-400',
    dot: 'bg-emerald-400',
  },
  amber: {
    pill: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
    bar: 'border-l-2 border-l-amber-400',
    dot: 'bg-amber-400',
  },
  rose: {
    pill: 'border-rose-400/35 bg-rose-500/15 text-rose-400',
    bar: 'border-l-2 border-l-rose-400',
    dot: 'bg-rose-400',
  },
  purple: {
    pill: 'border-[#C4B5FD]/35 bg-[#C4B5FD]/15 text-[#C4B5FD]',
    bar: 'border-l-2 border-l-[#C4B5FD]',
    dot: 'bg-[#C4B5FD]',
  },
  sky: {
    pill: 'border-sky-400/35 bg-sky-500/15 text-sky-400',
    bar: 'border-l-2 border-l-sky-400',
    dot: 'bg-sky-400',
  },
}

const MAP_ORDER = ['erangel', 'miramar', 'sanhok', 'rondo', 'vikendi', 'livik']

function resolveAdvancementZones(
  activeStageName?: string | null,
  qualifyCount?: number | null,
  explicit?: AdvancementZone[],
  totalTeams = 0
): AdvancementZone[] {
  if (explicit && explicit.length > 0) return explicit
  const s = (activeStageName || '').toLowerCase()
  if (s.includes('gauntlet')) {
    return [
      { fromRank: 1, toRank: 12, label: 'The Conquest', color: 'emerald' },
      { fromRank: 13, toRank: 16, label: 'The Vanguard', color: 'amber' },
    ]
  }
  if (s.includes('vanguard')) {
    return [
      { fromRank: 1, toRank: 4, label: 'The Conquest', color: 'emerald' },
      { fromRank: 5, toRank: 16, label: 'The Final Survival', color: 'amber' },
    ]
  }
  if (s.includes('conquest')) {
    return [
      { fromRank: 1, toRank: 12, label: 'Grand Finals', color: 'emerald' },
      { fromRank: 13, toRank: 16, label: 'The Final Survival', color: 'amber' },
    ]
  }
  if (s.includes('final survival')) {
    return [
      { fromRank: 1, toRank: 4, label: 'Grand Finals', color: 'emerald' },
      { fromRank: 5, toRank: Math.max(16, totalTeams), label: 'Eliminated', color: 'rose' },
    ]
  }
  if (qualifyCount && qualifyCount > 0) {
    const zones: AdvancementZone[] = [
      { fromRank: 1, toRank: qualifyCount, label: 'Advances', color: 'emerald' },
    ]
    if (totalTeams > qualifyCount) {
      zones.push({
        fromRank: qualifyCount + 1,
        toRank: totalTeams,
        label: 'Eliminated',
        color: 'rose',
      })
    }
    return zones
  }
  return []
}

function getZoneForRank(rank: number, zones: AdvancementZone[]) {
  return zones.find((z) => rank >= z.fromRank && rank <= z.toRank) ?? null
}

function getPlayerKpm(p: TournamentPlayerStatItem): number {
  return p.matchesPlayed > 0 ? p.elims / p.matchesPlayed : 0
}

export function BattleRoyaleEngine({
  gameSlug,
  standings,
  matches,
  playerStats,
  activeStageName = null,
  qualifyCount = null,
  advancementZones,
}: BattleRoyaleEngineProps) {
  const [selectedMap, setSelectedMap] = useState<string>('overall')
  const [viewMode, setViewMode] = useState<'summary' | 'per_match'>('summary')
  const [playerSort, setPlayerSort] = useState<PlayerSortKey>('elims')

  const availableMaps = useMemo(() => {
    const mapSet = new Set<string>()
    for (const m of matches) {
      const clean = m.mapName?.trim()
      if (clean && m.brResults.length > 0) mapSet.add(clean)
    }
    return Array.from(mapSet).sort((a, b) => {
      const ai = MAP_ORDER.indexOf(a.toLowerCase())
      const bi = MAP_ORDER.indexOf(b.toLowerCase())
      if (ai !== -1 && bi !== -1) return ai - bi
      if (ai !== -1) return -1
      if (bi !== -1) return 1
      return a.localeCompare(b)
    })
  }, [matches])

  const logoByTeamId = useMemo(() => {
    const map = new Map<string, string | null>()
    for (const s of standings) {
      map.set(s.teamId, s.teamLogoUrl ?? null)
    }
    return map
  }, [standings])

  const displayedStandings: BrStandingRow[] = useMemo(() => {
    if (selectedMap === 'overall') return standings
    const scoped = matches.filter(
      (m) => (m.mapName ?? '').trim().toLowerCase() === selectedMap.toLowerCase()
    )
    const agg = new Map<
      string,
      {
        teamId: string
        teamName: string
        teamTag: string
        teamLogoUrl: string | null
        matchesPlayed: number
        wwcd: number
        placementPoints: number
        elimPoints: number
        rawElims: number
        totalPoints: number
      }
    >()
    for (const m of scoped) {
      for (const r of m.brResults) {
        const cur = agg.get(r.teamId) ?? {
          teamId: r.teamId,
          teamName: r.teamName,
          teamTag: r.teamTag,
          teamLogoUrl: logoByTeamId.get(r.teamId) ?? null,
          matchesPlayed: 0,
          wwcd: 0,
          placementPoints: 0,
          elimPoints: 0,
          rawElims: 0,
          totalPoints: 0,
        }
        cur.matchesPlayed += 1
        if (r.isWwcd) cur.wwcd += 1
        cur.placementPoints += r.placementPoints
        cur.elimPoints += r.elims
        cur.rawElims += r.elims
        cur.totalPoints += r.totalPoints
        agg.set(r.teamId, cur)
      }
    }
    return Array.from(agg.values())
      .sort(
        (a, b) =>
          b.totalPoints - a.totalPoints ||
          b.wwcd - a.wwcd ||
          b.placementPoints - a.placementPoints ||
          b.rawElims - a.rawElims
      )
      .map((row, idx) => ({
        rank: idx + 1,
        teamId: row.teamId,
        teamName: row.teamName,
        teamTag: row.teamTag,
        teamLogoUrl: row.teamLogoUrl,
        matchesPlayed: row.matchesPlayed,
        wwcd: row.wwcd,
        placementPoints: row.placementPoints,
        elimPoints: row.elimPoints,
        rawElims: row.rawElims,
        bonusPoints: 0,
        totalPoints: row.totalPoints,
        lastMatchPoints: null,
        lastMatchLabel: null,
        isTopLastMatch: false,
      }))
  }, [selectedMap, standings, matches, logoByTeamId])

  const filteredMatches = useMemo(() => {
    if (selectedMap === 'overall') return matches
    return matches.filter(
      (m) => (m.mapName ?? '').trim().toLowerCase() === selectedMap.toLowerCase()
    )
  }, [matches, selectedMap])

  const matchMatrix = useMemo(() => {
    const scoredMatches = filteredMatches
      .filter((m) => m.brResults.length > 0)
      .sort((a, b) => a.matchNumber - b.matchNumber)
    const byTeam = new Map<
      string,
      Map<string, { placement: number; elims: number; totalPoints: number; isWwcd: boolean }>
    >()
    for (const m of scoredMatches) {
      for (const r of m.brResults) {
        if (!byTeam.has(r.teamId)) byTeam.set(r.teamId, new Map())
        byTeam.get(r.teamId)!.set(m.id, {
          placement: r.placement,
          elims: r.elims,
          totalPoints: r.totalPoints,
          isWwcd: r.isWwcd,
        })
      }
    }
    return { scoredMatches, byTeam }
  }, [filteredMatches])

  const snapshot = useMemo(() => {
    const totalElims = displayedStandings.reduce(
      (sum, r) => sum + (r.rawElims ?? r.elimPoints),
      0
    )
    const totalWwcd = displayedStandings.reduce((sum, r) => sum + r.wwcd, 0)
    const topFragTeam = [...displayedStandings].sort(
      (a, b) =>
        (b.rawElims ?? b.elimPoints) - (a.rawElims ?? a.elimPoints) ||
        b.wwcd - a.wwcd
    )[0] ?? null

    let bestSingleMatch: {
      teamName: string
      teamTag: string
      points: number
      elims: number
      mapName: string | null
      matchNumber: number
    } | null = null

    for (const m of matchMatrix.scoredMatches) {
      for (const r of m.brResults) {
        if (!bestSingleMatch || r.totalPoints > bestSingleMatch.points) {
          bestSingleMatch = {
            teamName: r.teamName,
            teamTag: r.teamTag,
            points: r.totalPoints,
            elims: r.elims,
            mapName: m.mapName,
            matchNumber: m.matchNumber,
          }
        }
      }
    }

    const totalMatches =
      matchMatrix.scoredMatches.length > 0
        ? matchMatrix.scoredMatches.length
        : displayedStandings.reduce((m, r) => Math.max(m, r.matchesPlayed), 0)

    return { totalMatches, totalElims, totalWwcd, topFragTeam, bestSingleMatch }
  }, [displayedStandings, matchMatrix.scoredMatches])

  const sortedTopFragTeams = useMemo(() => {
    return [...displayedStandings]
      .sort(
        (a, b) =>
          (b.rawElims ?? b.elimPoints) - (a.rawElims ?? a.elimPoints) ||
          b.wwcd - a.wwcd
      )
      .slice(0, 8)
  }, [displayedStandings])

  const maxTeamElims = useMemo(
    () =>
      Math.max(
        1,
        ...sortedTopFragTeams.map((t) => t.rawElims ?? t.elimPoints)
      ),
    [sortedTopFragTeams]
  )

  const sidebarMvps = useMemo(() => {
    return [...playerStats]
      .sort((a, b) => b.mvps - a.mvps || b.elims - a.elims || b.damage - a.damage)
      .slice(0, 6)
  }, [playerStats])

  const maxMvpElims = useMemo(
    () => Math.max(1, ...sidebarMvps.map((p) => p.elims)),
    [sidebarMvps]
  )

  const sortedPlayers = useMemo(() => {
    const list = [...playerStats]
    list.sort((a, b) => {
      if (playerSort === 'mvps') {
        return b.mvps - a.mvps || b.elims - a.elims || b.damage - a.damage
      }
      if (playerSort === 'damage') {
        return b.damage - a.damage || b.elims - a.elims || b.mvps - a.mvps
      }
      if (playerSort === 'kpm') {
        return getPlayerKpm(b) - getPlayerKpm(a) || b.elims - a.elims
      }
      return b.elims - a.elims || b.mvps - a.mvps || b.damage - a.damage
    })
    return list
  }, [playerStats, playerSort])

  const hasAnyDamage = useMemo(
    () => playerStats.some((p) => p.damage > 0),
    [playerStats]
  )

  const maxTableMetric = useMemo(() => {
    if (sortedPlayers.length === 0) return 1
    if (playerSort === 'mvps') return Math.max(1, ...sortedPlayers.map((p) => p.mvps))
    if (playerSort === 'damage') return Math.max(1, ...sortedPlayers.map((p) => p.damage))
    if (playerSort === 'kpm') return Math.max(0.1, ...sortedPlayers.map((p) => getPlayerKpm(p)))
    return Math.max(1, ...sortedPlayers.map((p) => p.elims))
  }, [sortedPlayers, playerSort])

  const zones = useMemo(
    () =>
      selectedMap === 'overall'
        ? resolveAdvancementZones(
            activeStageName,
            qualifyCount,
            advancementZones,
            displayedStandings.length
          )
        : [],
    [selectedMap, activeStageName, qualifyCount, advancementZones, displayedStandings.length]
  )

  const podiumPlayers = sortedPlayers.slice(0, 3)

  return (
    <div className="space-y-6">
      {/* Stage / Event Telemetry Snapshot Strip */}
      {displayedStandings.length > 0 && (
        <section
          aria-label="Tournament telemetry snapshot"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
        >
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Matches Logged
            </p>
            <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
              {snapshot.totalMatches}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
              {selectedMap === 'overall' ? activeStageName || 'All maps' : selectedMap}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Total Eliminations
            </p>
            <p className="mt-1 font-mono text-xl font-black text-[#C4B5FD] tabular-nums">
              {snapshot.totalElims.toLocaleString('en-US')}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
              {snapshot.totalMatches > 0
                ? `${(snapshot.totalElims / snapshot.totalMatches).toFixed(1)} avg / lobby`
                : 'Across standings'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Chicken Dinners
            </p>
            <p className="mt-1 font-mono text-xl font-black text-amber-300 tabular-nums">
              {snapshot.totalWwcd}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
              WWCDs recorded
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Top Frag Team
            </p>
            <p className="mt-1 truncate font-heading text-base font-black text-white uppercase sm:text-lg">
              {snapshot.topFragTeam ? snapshot.topFragTeam.teamTag || snapshot.topFragTeam.teamName : '—'}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-emerald-400 tabular-nums">
              {snapshot.topFragTeam
                ? `${snapshot.topFragTeam.rawElims ?? snapshot.topFragTeam.elimPoints} finishes`
                : 'Awaiting data'}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3 sm:col-span-1">
            <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Peak Match Game
            </p>
            <p className="mt-1 truncate font-mono text-xl font-black text-emerald-400 tabular-nums">
              {snapshot.bestSingleMatch ? `${snapshot.bestSingleMatch.points} PTS` : '—'}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-[#9CA3AF] tabular-nums">
              {snapshot.bestSingleMatch
                ? `${snapshot.bestSingleMatch.teamTag || snapshot.bestSingleMatch.teamName} · ${snapshot.bestSingleMatch.elims}K${snapshot.bestSingleMatch.mapName ? ` (${snapshot.bestSingleMatch.mapName})` : ''}`
                : 'Per-match data pending'}
            </p>
          </div>
        </section>
      )}

      {/* Standings table */}
      <section aria-label="Overall standings" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-heading text-xl font-black tracking-tight text-white uppercase">
              Event Leaderboard
              {selectedMap !== 'overall' && (
                <span className="ml-2 font-mono text-xs font-bold text-[#C4B5FD]">
                  · {selectedMap}
                </span>
              )}
            </h2>

            {displayedStandings.length > 0 && (
              <>
                <DownloadStandingsButton
                  gameSlug={gameSlug}
                  standings={displayedStandings}
                  stageName={activeStageName}
                />
                <ShareButton label="Share Standings" size="sm" />
              </>
            )}

            {matchMatrix.scoredMatches.length > 0 && (
              <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#111115] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('summary')}
                  className={`rounded-lg px-3 py-1 font-mono text-[10px] font-bold tracking-wider uppercase transition ${
                    viewMode === 'summary'
                      ? 'bg-[#C4B5FD] text-[#07060B]'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('per_match')}
                  className={`rounded-lg px-3 py-1 font-mono text-[10px] font-bold tracking-wider uppercase transition ${
                    viewMode === 'per_match'
                      ? 'bg-[#C4B5FD] text-[#07060B]'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  Per Match
                </button>
              </div>
            )}
          </div>

          {availableMaps.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter standings by map"
              className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedMap === 'overall'}
                onClick={() => setSelectedMap('overall')}
                className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                  selectedMap === 'overall'
                    ? 'border-[#C4B5FD]/45 bg-[#C4B5FD]/15 text-white'
                    : 'border-white/[0.08] bg-[#111115] text-[#9CA3AF] hover:border-white/[0.2] hover:text-white'
                }`}
              >
                Overall
              </button>
              {availableMaps.map((map) => (
                <button
                  key={map}
                  type="button"
                  role="tab"
                  aria-selected={selectedMap === map}
                  onClick={() => setSelectedMap(map)}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                    selectedMap === map
                      ? 'border-[#C4B5FD]/45 bg-[#C4B5FD]/15 text-white'
                      : 'border-white/[0.08] bg-[#111115] text-[#9CA3AF] hover:border-white/[0.2] hover:text-white'
                  }`}
                >
                  {map}
                </button>
              ))}
            </div>
          )}
        </div>

        {displayedStandings.length === 0 ? (
          <EmptyState
            title="Standings not posted yet"
            description="Lobby results will update the overall table as matches finish."
            actionLabel="All tournaments"
            actionHref={`/${gameSlug}/tournaments`}
          />
        ) : (
          <>
            {/* Mobile Compact Standings */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white sm:hidden">
              <div className="grid grid-cols-[24px_minmax(0,1fr)_28px_34px_38px] items-center gap-1 border-b border-white/[0.08] bg-[#15151A] px-2.5 py-2 font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <span>#</span>
                <span>Team</span>
                <span className="text-center">W</span>
                <span className="text-right">K</span>
                <span className="text-right text-amber-300">Pts</span>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {displayedStandings.map((row) => {
                  const zone = getZoneForRank(row.rank, zones)
                  const zStyle = zone ? ZONE_STYLE[zone.color] : null
                  return (
                    <div
                      key={`m-${row.teamId}`}
                      className={`grid h-[34px] grid-cols-[24px_minmax(0,1fr)_28px_34px_38px] items-center gap-1 px-2.5 text-[11px] leading-none ${
                        row.rank === 1
                          ? 'bg-amber-400/[0.08]'
                          : row.rank === 2
                            ? 'bg-slate-300/[0.06]'
                            : row.rank === 3
                              ? 'bg-orange-400/[0.06]'
                              : zStyle?.bar ?? ''
                      }`}
                    >
                      <span
                        className={`font-mono text-[10px] font-bold tabular-nums ${
                          row.rank === 1
                            ? 'text-amber-300'
                            : row.rank === 2
                              ? 'text-slate-200'
                              : row.rank === 3
                                ? 'text-orange-300'
                                : 'text-[#9CA3AF]'
                        }`}
                      >
                        {row.rank}
                      </span>
                      <div className="flex min-w-0 items-center gap-1.5">
                        <div className="h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/[0.08] bg-black p-0.5">
                          <Media
                            src={row.teamLogoUrl}
                            alt={row.teamName}
                            fallbackText={row.teamTag || row.teamName}
                            className="h-full w-full bg-transparent"
                            imgClassName="h-full w-full object-contain"
                            rounded="none"
                          />
                        </div>
                        <span className="truncate font-heading text-[11px] font-bold text-white">
                          {row.teamName}
                        </span>
                        {zone && zStyle && (
                          <span
                            title={`→ ${zone.label}`}
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${zStyle.dot}`}
                          />
                        )}
                      </div>
                      <span className="text-center font-mono text-[10px] font-bold tabular-nums text-amber-300">
                        {row.wwcd > 0 ? row.wwcd : '—'}
                      </span>
                      <span className="text-right font-mono text-[10px] tabular-nums text-[#D4D4D8]">
                        {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                      </span>
                      <span
                        className={`text-right font-mono text-[11px] font-bold tabular-nums ${
                          row.rank === 1 ? 'text-amber-300' : 'text-[#C4B5FD]'
                        }`}
                      >
                        {row.totalPoints}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* PER MATCH MATRIX VIEW */}
            {viewMode === 'per_match' && matchMatrix.scoredMatches.length > 0 ? (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  playerStats.length > 0 ? 'xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start' : ''
                }`}
              >
                <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-white/[0.08] bg-[#15151A] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                      <tr>
                        <th className="sticky left-0 z-10 bg-[#15151A] px-3 py-3">#</th>
                        <th className="sticky left-[34px] z-10 min-w-[165px] bg-[#15151A] px-3 py-3">
                          Team
                        </th>
                        <th className="px-2.5 py-3 text-right">Kills</th>
                        <th className="border-r border-white/[0.08] px-2.5 py-3 text-right text-amber-300">
                          Total
                        </th>
                        {matchMatrix.scoredMatches.map((m, idx) => (
                          <th
                            key={m.id}
                            colSpan={3}
                            className="border-r border-white/[0.08] px-2 py-2 text-center last:border-r-0"
                          >
                            <div className="text-[10px] font-bold text-white">
                              MATCH {String(m.matchNumber || idx + 1).padStart(2, '0')}
                            </div>
                            <div className="text-[9px] font-semibold text-[#C4B5FD]">
                              {m.mapName || 'LOBBY'}
                            </div>
                          </th>
                        ))}
                      </tr>
                      <tr className="border-t border-white/[0.06] text-[9px] text-[#9CA3AF]">
                        <th className="sticky left-0 z-10 bg-[#15151A]" />
                        <th className="sticky left-[34px] z-10 bg-[#15151A]" />
                        <th />
                        <th className="border-r border-white/[0.08]" />
                        {matchMatrix.scoredMatches.map((m) => (
                          <th
                            key={`sub-${m.id}`}
                            colSpan={3}
                            className="border-r border-white/[0.08] px-1 py-1 last:border-r-0"
                          >
                            <div className="grid grid-cols-3 text-center">
                              <span>K</span>
                              <span>RNK</span>
                              <span>PTS</span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {displayedStandings.map((row) => {
                        const teamMap = matchMatrix.byTeam.get(row.teamId)
                        return (
                          <tr key={`pm-${row.teamId}`} className="transition hover:bg-white/[0.03]">
                            <td className="sticky left-0 z-10 bg-[#111115] px-3 py-2.5 font-mono font-bold tabular-nums text-[#9CA3AF]">
                              #{row.rank}
                            </td>
                            <td className="sticky left-[34px] z-10 bg-[#111115] px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-black p-1">
                                  <Media
                                    src={row.teamLogoUrl}
                                    alt={row.teamName}
                                    fallbackText={row.teamTag || row.teamName}
                                    className="h-full w-full bg-transparent"
                                    imgClassName="h-full w-full object-contain"
                                    rounded="none"
                                  />
                                </div>
                                <span className="max-w-[130px] truncate font-heading text-xs font-bold text-white">
                                  {row.teamName}
                                </span>
                              </div>
                            </td>
                            <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#D4D4D8]">
                              {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                            </td>
                            <td className="border-r border-white/[0.08] px-2.5 py-2.5 text-right font-mono font-bold tabular-nums text-amber-300">
                              {row.totalPoints}
                            </td>
                            {matchMatrix.scoredMatches.map((m) => {
                              const cell = teamMap?.get(m.id)
                              const cellBg = !cell
                                ? ''
                                : cell.placement === 1
                                  ? 'bg-amber-400/15 text-amber-200 font-bold'
                                  : cell.placement === 2
                                    ? 'bg-slate-300/10 text-slate-100 font-semibold'
                                    : cell.placement === 3
                                      ? 'bg-orange-400/10 text-orange-200 font-semibold'
                                      : 'text-[#D4D4D8]'
                              return (
                                <td
                                  key={`${row.teamId}-${m.id}`}
                                  colSpan={3}
                                  className={`min-w-[96px] border-r border-white/[0.06] px-1.5 py-2 last:border-r-0 ${cellBg}`}
                                >
                                  {cell ? (
                                    <div className="grid grid-cols-3 text-center font-mono text-[11px] tabular-nums">
                                      <span>{cell.elims}</span>
                                      <span
                                        className={
                                          cell.placement === 1
                                            ? 'font-bold text-amber-300'
                                            : cell.placement === 2
                                              ? 'font-bold text-slate-200'
                                              : cell.placement === 3
                                                ? 'font-bold text-orange-300'
                                                : ''
                                        }
                                      >
                                        {cell.placement}
                                      </span>
                                      <span className="font-bold text-white">
                                        {cell.totalPoints}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="text-center font-mono text-[10px] text-white/25">
                                      —
                                    </div>
                                  )}
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {playerStats.length > 0 && (
                  <BrPerformanceRadar
                    gameSlug={gameSlug}
                    playerStats={playerStats}
                    stageLabel={activeStageName}
                  />
                )}
              </div>
            ) : (
              /* SUMMARY VIEW: 2-col on desktop — Leaderboard + MVP Radar / Fraggers */
              <div className="hidden gap-4 sm:grid lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
                <div className="w-full overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
                  <table className="w-full min-w-[480px] border-collapse text-left">
                    <thead className="border-b border-white/[0.08] bg-[#15151A] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                      <tr>
                        {zones.length > 0 && <th className="w-7 px-0 py-2.5" aria-label="Qualification bracket" />}
                        <th className="w-12 px-3 py-2.5">#</th>
                        <th className="px-3 py-2.5">Team</th>
                        <th className="w-14 px-2 py-2.5 text-center">WWCD</th>
                        <th className="w-14 px-2 py-2.5 text-right">MAT</th>
                        <th className="w-20 px-2 py-2.5 text-right">Rank Pts</th>
                        <th className="w-16 px-2 py-2.5 text-right">Kills</th>
                        <th className="w-20 px-3 py-2.5 text-right text-amber-300">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {displayedStandings.map((row, rowIdx) => {
                        const zone = getZoneForRank(row.rank, zones)
                        const zStyle = zone ? ZONE_STYLE[zone.color] : null
                        const prevZone =
                          rowIdx > 0 ? getZoneForRank(displayedStandings[rowIdx - 1].rank, zones) : null
                        const isZoneStart =
                          zones.length > 0 &&
                          (!prevZone || prevZone.label !== zone?.label)
                        let zoneSpan = 1
                        if (isZoneStart && zone) {
                          for (let j = rowIdx + 1; j < displayedStandings.length; j++) {
                            const nextZ = getZoneForRank(displayedStandings[j].rank, zones)
                            if (nextZ?.label === zone.label) zoneSpan++
                            else break
                          }
                        }
                        const podiumClass =
                          row.rank === 1
                            ? 'bg-amber-400/[0.09]'
                            : row.rank === 2
                              ? 'bg-slate-300/[0.06]'
                              : row.rank === 3
                                ? 'bg-orange-400/[0.06]'
                                : ''
                        return (
                          <tr
                            key={row.teamId}
                            className={`h-[36px] leading-none transition hover:bg-white/[0.04] ${podiumClass}`}
                          >
                            {isZoneStart && (
                              <td
                                rowSpan={zoneSpan}
                                className={`w-7 border-b border-white/[0.08] p-0 align-middle ${
                                  zone && zStyle ? `${zStyle.bar} bg-[#0B0B10]` : ''
                                }`}
                              >
                                {zone && zStyle && (
                                  <div className="flex h-full items-center justify-center py-1">
                                    <span
                                      className={`font-mono text-[9px] font-bold tracking-widest uppercase [writing-mode:vertical-rl] rotate-180 ${
                                        zone.color === 'emerald'
                                          ? 'text-emerald-400'
                                          : zone.color === 'amber'
                                            ? 'text-amber-300'
                                            : zone.color === 'rose'
                                              ? 'text-rose-400'
                                              : zone.color === 'sky'
                                                ? 'text-sky-400'
                                                : 'text-[#C4B5FD]'
                                      }`}
                                    >
                                      {zone.label}
                                    </span>
                                  </div>
                                )}
                              </td>
                            )}
                            <td className="px-3 py-1.5">
                              <span
                                className={`font-mono text-xs font-bold tabular-nums ${
                                  row.rank === 1
                                    ? 'text-amber-300'
                                    : row.rank === 2
                                      ? 'text-slate-200'
                                      : row.rank === 3
                                        ? 'text-orange-300'
                                        : 'text-[#9CA3AF]'
                                }`}
                              >
                                #{row.rank}
                              </span>
                            </td>
                            <td className="px-3 py-1.5">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-black p-1">
                                  <Media
                                    src={row.teamLogoUrl}
                                    alt={row.teamName}
                                    fallbackText={row.teamTag || row.teamName}
                                    className="h-full w-full bg-transparent"
                                    imgClassName="h-full w-full object-contain"
                                    rounded="none"
                                  />
                                </div>
                                <span className="truncate font-heading text-xs font-bold text-white sm:text-[13px]">
                                  {row.teamName}
                                </span>
                              </div>
                            </td>
                            <td className="px-2 py-1.5 text-center font-mono text-xs font-bold tabular-nums text-amber-300">
                              {row.wwcd > 0 ? row.wwcd : '—'}
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                              {row.matchesPlayed}
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                              {row.placementPoints}
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono text-xs tabular-nums text-white">
                              {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <span
                                className={`font-mono text-sm font-bold tabular-nums ${
                                  row.rank === 1
                                    ? 'text-amber-300'
                                    : row.rank === 2
                                      ? 'text-slate-100'
                                      : row.rank === 3
                                        ? 'text-orange-200'
                                        : 'text-[#C4B5FD]'
                                }`}
                              >
                                {row.totalPoints}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Right Sidebar: MVP Radar + Top Fraggers (or Top Frag Teams fallback) */}
                <div className="space-y-4">
                  {playerStats.length > 0 ? (
                    <>
                      <BrPerformanceRadar
                        gameSlug={gameSlug}
                        playerStats={playerStats}
                        stageLabel={activeStageName}
                      />
                      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
                        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
                          <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                            Top Fraggers
                          </span>
                          <span className="font-mono text-[9px] text-[#9CA3AF] uppercase">
                            Kills · DMG
                          </span>
                        </div>
                        <div className="divide-y divide-white/[0.06]">
                          {sidebarMvps.map((p, idx) => {
                            const pct = Math.max(8, Math.round((p.elims / maxMvpElims) * 100))
                            return (
                              <div
                                key={`mvp-${p.playerId}`}
                                className="relative flex items-center justify-between gap-2.5 overflow-hidden px-4 py-2.5"
                              >
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#C4B5FD]/[0.06]"
                                  style={{ width: `${pct}%` }}
                                />
                                <div className="relative flex min-w-0 items-center gap-2.5">
                                  <span
                                    className={`w-5 shrink-0 font-mono text-[11px] font-bold tabular-nums ${
                                      idx === 0
                                        ? 'text-amber-300'
                                        : idx === 1
                                          ? 'text-slate-200'
                                          : idx === 2
                                            ? 'text-orange-300'
                                            : 'text-[#9CA3AF]'
                                    }`}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <div className="h-11 w-11 shrink-0 overflow-hidden">
                                    <Media
                                      src={p.playerPhotoUrl}
                                      alt={p.playerIgn}
                                      fallbackText={p.playerIgn}
                                      className="h-full w-full bg-transparent"
                                      imgClassName="h-full w-full object-cover object-top drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                                      rounded="none"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate font-heading text-xs font-bold text-white">
                                      {p.playerSlug ? (
                                        <Link
                                          href={playerProfileHref(gameSlug, p.playerSlug)}
                                          className="hover:text-[#C4B5FD] hover:underline"
                                        >
                                          {p.playerIgn}
                                        </Link>
                                      ) : (
                                        p.playerIgn
                                      )}
                                    </p>
                                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] text-[#9CA3AF]">
                                      {p.teamTag && <span className="truncate">{p.teamTag}</span>}
                                      {p.mvps > 0 && (
                                        <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1 py-px font-bold text-amber-300">
                                          {p.mvps} MVP
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="relative shrink-0 text-right font-mono tabular-nums">
                                  <p className="text-sm font-bold text-white">{p.elims}</p>
                                  {p.damage > 0 && (
                                    <p className="text-[9px] text-[#9CA3AF]">
                                      {Math.round(p.damage).toLocaleString()} dmg
                                    </p>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
                        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
                          <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                            Tournament MVPs
                          </span>
                          <span className="font-mono text-[9px] text-[#9CA3AF] uppercase">
                            {activeStageName || 'Overall'}
                          </span>
                        </div>
                        <p className="px-4 py-4 text-xs leading-relaxed text-[#9CA3AF]">
                          Individual player kills &amp; MVP cards appear automatically once match player logs are recorded for this stage.
                        </p>
                      </div>

                      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
                        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
                          <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                            Top Frag Teams
                          </span>
                          <span className="font-mono text-[9px] text-[#9CA3AF] uppercase">
                            Kills · WWCD
                          </span>
                        </div>
                        <div className="divide-y divide-white/[0.06]">
                          {sortedTopFragTeams.slice(0, 6).map((t, idx) => {
                            const kills = t.rawElims ?? t.elimPoints
                            const pct = Math.max(8, Math.round((kills / maxTeamElims) * 100))
                            return (
                              <div
                                key={`frag-${t.teamId}`}
                                className="relative flex items-center justify-between gap-2 overflow-hidden px-4 py-2.5 text-xs"
                              >
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#C4B5FD]/[0.07]"
                                  style={{ width: `${pct}%` }}
                                />
                                <div className="relative flex min-w-0 items-center gap-2.5">
                                  <span
                                    className={`w-5 shrink-0 font-mono text-[10px] font-bold tabular-nums ${
                                      idx === 0
                                        ? 'text-amber-300'
                                        : idx === 1
                                          ? 'text-slate-200'
                                          : idx === 2
                                            ? 'text-orange-300'
                                            : 'text-[#9CA3AF]'
                                    }`}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-white/[0.08] bg-black p-0.5">
                                    <Media
                                      src={t.teamLogoUrl}
                                      alt={t.teamName}
                                      fallbackText={t.teamTag || t.teamName}
                                      className="h-full w-full bg-transparent"
                                      imgClassName="h-full w-full object-contain"
                                      rounded="none"
                                    />
                                  </div>
                                  <span className="truncate font-heading text-xs font-bold text-white">
                                    {t.teamName}
                                  </span>
                                </div>
                                <div className="relative shrink-0 text-right font-mono tabular-nums">
                                  <span className="text-xs font-bold text-white">{kills}</span>
                                  <span className="ml-1.5 text-[10px] text-amber-300">
                                    {t.wwcd}W
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Mobile Performance Squad MVP card */}
            {playerStats.length > 0 && (
              <div className="sm:hidden">
                <BrPerformanceRadar
                  gameSlug={gameSlug}
                  playerStats={playerStats}
                  stageLabel={activeStageName}
                />
              </div>
            )}

            {/* Qualification Criteria Legend below standings */}
            {zones.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3 text-xs text-[#D4D4D8]">
                <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Qualification Criteria:
                </span>
                {zones.map((z) => {
                  const st = ZONE_STYLE[z.color]
                  return (
                    <span
                      key={`${z.fromRank}-${z.toRank}-${z.label}`}
                      className="inline-flex items-center gap-2"
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
                      <span className="font-mono font-bold text-white tabular-nums">
                        #{z.fromRank}–#{z.toRank}
                      </span>
                      <span className="text-[#9CA3AF]">→ {z.label}</span>
                    </span>
                  )
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* FULL-WIDTH TOP PLAYERS SHOWCASE */}
      {playerStats.length > 0 ? (
        <section aria-label="Top players" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                Individual Leaderboard
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Top Players &amp; Fraggers
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#111115] p-1">
              {(
                [
                  { id: 'elims', label: 'Kills' },
                  { id: 'mvps', label: 'MVPs' },
                  ...(hasAnyDamage ? [{ id: 'damage', label: 'Damage' }] : []),
                  { id: 'kpm', label: 'K/M Avg' },
                ] as { id: PlayerSortKey; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlayerSort(tab.id)}
                  className={`rounded-lg px-3 py-1 font-mono text-[10px] font-bold tracking-wider uppercase transition ${
                    playerSort === tab.id
                      ? 'bg-white text-[#07060B]'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Podium Top 3 Cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {podiumPlayers.map((p, idx) => {
              const rail =
                idx === 0
                  ? 'border-t-amber-400'
                  : idx === 1
                    ? 'border-t-slate-300'
                    : 'border-t-orange-400'
              const rankText =
                idx === 0
                  ? 'text-amber-300'
                  : idx === 1
                    ? 'text-slate-200'
                    : 'text-orange-300'
              const kpm = getPlayerKpm(p).toFixed(2)
              return (
                <div
                  key={`podium-${p.playerId}`}
                  className={`flex min-h-[124px] overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] transition hover:border-white/[0.16] ${rail}`}
                >
                  <div className="relative w-24 shrink-0 overflow-hidden sm:w-28">
                    <Media
                      src={p.playerPhotoUrl}
                      alt={p.playerIgn}
                      fallbackText={p.playerIgn}
                      className="h-full w-full bg-transparent"
                      imgClassName="h-full w-full object-cover object-top"
                      rounded="none"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#111115] to-transparent"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-xs font-bold tabular-nums ${rankText}`}>
                            #{idx + 1}
                          </span>
                          {idx === 0 && (
                            <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                          )}
                          {p.mvps > 0 && (
                            <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300">
                              {p.mvps} MVP
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 truncate font-heading text-lg font-black uppercase tracking-tight text-white">
                          {p.playerSlug ? (
                            <Link
                              href={playerProfileHref(gameSlug, p.playerSlug)}
                              className="hover:text-[#C4B5FD] hover:underline"
                            >
                              {p.playerIgn}
                            </Link>
                          ) : (
                            p.playerIgn
                          )}
                        </h3>
                        <p className="truncate font-mono text-[10px] font-semibold text-[#9CA3AF] uppercase">
                          {p.teamTag || 'Pro Player'}
                        </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className={`font-mono text-2xl font-black leading-none tabular-nums ${rankText}`}>
                        {playerSort === 'mvps'
                          ? p.mvps
                          : playerSort === 'damage'
                            ? Math.round(p.damage).toLocaleString()
                            : playerSort === 'kpm'
                              ? kpm
                              : p.elims}
                      </p>
                      <p className="mt-1 font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                        {playerSort === 'mvps'
                          ? 'MVPs'
                          : playerSort === 'damage'
                            ? 'Damage'
                            : playerSort === 'kpm'
                              ? 'K/M Avg'
                              : 'Kills'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/[0.06] pt-3 font-mono tabular-nums">
                    <div>
                      <p className="text-[9px] text-[#9CA3AF] uppercase">Kills</p>
                      <p className="mt-0.5 text-xs font-bold text-white">{p.elims}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#9CA3AF] uppercase">K/M</p>
                      <p className="mt-0.5 text-xs font-bold text-[#C4B5FD]">{kpm}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#9CA3AF] uppercase">DMG</p>
                      <p className="mt-0.5 text-xs font-bold text-[#D4D4D8]">
                        {p.damage > 0 ? Math.round(p.damage).toLocaleString() : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#9CA3AF] uppercase">MAT</p>
                      <p className="mt-0.5 text-xs font-bold text-[#D4D4D8]">{p.matchesPlayed}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Full-width Ranked Players Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#15151A] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <tr>
                  <th className="w-14 px-4 py-3">#</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3 text-right">Matches</th>
                  <th className="px-4 py-3 text-right">Kills</th>
                  <th className="px-4 py-3 text-right">K/M</th>
                  <th className="px-4 py-3 text-right">Assists</th>
                  {hasAnyDamage && <th className="px-4 py-3 text-right">Damage</th>}
                  <th className="px-4 py-3 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {sortedPlayers.slice(0, 20).map((p, idx) => {
                  const kpm = getPlayerKpm(p)
                  const metricVal =
                    playerSort === 'mvps'
                      ? p.mvps
                      : playerSort === 'damage'
                        ? p.damage
                        : playerSort === 'kpm'
                          ? kpm
                          : p.elims
                  const barPct = Math.max(4, Math.round((metricVal / maxTableMetric) * 100))
                  return (
                    <tr key={p.playerId} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3 font-mono text-xs font-bold tabular-nums text-[#9CA3AF]">
                        #{idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/[0.1] bg-[#15151A]">
                            <Media
                              src={p.playerPhotoUrl}
                              alt={p.playerIgn}
                              fallbackText={p.playerIgn}
                              className="h-full w-full"
                              imgClassName="h-full w-full object-cover object-top"
                              rounded="none"
                            />
                          </div>
                          <div className="min-w-0">
                            {p.playerSlug ? (
                              <Link
                                href={playerProfileHref(gameSlug, p.playerSlug)}
                                className="block truncate font-heading text-sm font-bold text-white hover:text-[#C4B5FD] hover:underline"
                              >
                                {p.playerIgn}
                              </Link>
                            ) : (
                              <span className="block truncate font-heading text-sm font-bold text-white">
                                {p.playerIgn}
                              </span>
                            )}
                            {p.teamTag && (
                              <span className="font-mono text-[10px] font-semibold text-[#9CA3AF] uppercase">
                                {p.teamTag}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                        {p.matchesPlayed}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="ml-auto flex max-w-[110px] items-center justify-end gap-2">
                          <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                            <div
                              className="h-full rounded-full bg-[#C4B5FD]"
                              style={{ width: `${playerSort === 'elims' ? barPct : Math.max(4, Math.round((p.elims / Math.max(1, sortedPlayers[0]?.elims || 1)) * 100))}%` }}
                            />
                          </div>
                          <span className="font-mono text-sm font-bold tabular-nums text-white">
                            {p.elims}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#C4B5FD]">
                        {kpm.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                        {p.assists > 0 ? p.assists : '—'}
                      </td>
                      {hasAnyDamage && (
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                          {p.damage > 0 ? Math.round(p.damage).toLocaleString() : '—'}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums text-amber-300">
                        {p.mvps > 0 ? p.mvps : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : displayedStandings.length > 0 ? (
        /* Full-width Team Firepower Bars when individual player logs aren't posted yet */
        <section
          aria-label="Team firepower leaderboard"
          className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                Team Firepower
              </p>
              <h2 className="mt-0.5 font-heading text-base font-black tracking-tight text-white uppercase sm:text-lg">
                Top Fragging Teams
              </h2>
            </div>
            <span className="font-mono text-[10px] text-[#9CA3AF] uppercase">
              Eliminations · Avg / Match
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
            {sortedTopFragTeams.map((t, idx) => {
              const kills = t.rawElims ?? t.elimPoints
              const pct = Math.max(8, Math.round((kills / maxTeamElims) * 100))
              const avgK =
                t.matchesPlayed > 0 ? (kills / t.matchesPlayed).toFixed(1) : '0.0'
              return (
                <div
                  key={`firepower-${t.teamId}`}
                  className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                              ? 'text-slate-200'
                              : idx === 2
                                ? 'text-orange-300'
                                : 'text-[#9CA3AF]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-black p-1">
                        <Media
                          src={t.teamLogoUrl}
                          alt={t.teamName}
                          fallbackText={t.teamTag || t.teamName}
                          className="h-full w-full bg-transparent"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <span className="truncate font-heading text-xs font-bold text-white">
                        {t.teamName}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-black text-white tabular-nums">
                      {kills}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full ${
                        idx === 0
                          ? 'bg-amber-400'
                          : idx === 1
                            ? 'bg-slate-300'
                            : idx === 2
                              ? 'bg-orange-400'
                              : 'bg-[#C4B5FD]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#9CA3AF] tabular-nums">
                    <span>{avgK} kills / match</span>
                    <span className="text-amber-300">{t.wwcd} WWCD</span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ) : null}
    </div>
  )
}
