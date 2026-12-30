'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Term } from '@/components/ui/Term'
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
    pill: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
    bar: 'border-l-2 border-l-emerald-400',
    dot: 'bg-emerald-400',
  },
  amber: {
    pill: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
    bar: 'border-l-2 border-l-amber-400',
    dot: 'bg-amber-400',
  },
  rose: {
    pill: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
    bar: 'border-l-2 border-l-rose-400',
    dot: 'bg-rose-400',
  },
  purple: {
    pill: 'border-[#8E5CF6]/45 bg-[#5B2FA3]/25 text-[#D8C5FF]',
    bar: 'border-l-2 border-l-[#8E5CF6]',
    dot: 'bg-[#8E5CF6]',
  },
  sky: {
    pill: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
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

  return (
    <div className="space-y-6">
      <HowItWorks title="How Battle Royale scoring works">
        Teams earn <Term term="Placement Points">placement points</Term> based on
        their final rank in each lobby plus{' '}
        <Term term="Finish Points">finish points</Term> for every elimination.
        A 1st-place match win is called a <Term term="WWCD">WWCD</Term>.
      </HowItWorks>

      {/* Standings table */}
      <section aria-label="Overall standings" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-heading text-xl font-bold text-white">
              Event Leaderboard
              {selectedMap !== 'overall' && (
                <span className="ml-2 font-mono text-xs font-semibold text-[#C4A8FF]">
                  · {selectedMap}
                </span>
              )}
            </h2>

            {/* Customized ET Standings Card Download */}
            {displayedStandings.length > 0 && (
              <DownloadStandingsButton
                gameSlug={gameSlug}
                standings={displayedStandings}
                stageName={activeStageName}
              />
            )}

            {/* SUMMARY | PER MATCH toggle */}
            {matchMatrix.scoredMatches.length > 0 && (
              <div className="inline-flex rounded-xl border border-white/15 bg-[#0B0814]/80 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('summary')}
                  className={`rounded-lg px-3 py-1 font-mono text-[10px] font-extrabold tracking-wider uppercase transition ${
                    viewMode === 'summary'
                      ? 'bg-[#FFC93C] text-[#0B0814] shadow-sm'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('per_match')}
                  className={`rounded-lg px-3 py-1 font-mono text-[10px] font-extrabold tracking-wider uppercase transition ${
                    viewMode === 'per_match'
                      ? 'bg-[#FFC93C] text-[#0B0814] shadow-sm'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Per Match
                </button>
              </div>
            )}
          </div>

          {/* Map-wise filter pills */}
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
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                  selectedMap === 'overall'
                    ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                    : 'border-white/15 bg-[#0B0814]/70 text-white/75 hover:border-[#8E5CF6]/60 hover:text-white'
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
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                    selectedMap === map
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                      : 'border-white/15 bg-[#0B0814]/70 text-white/75 hover:border-[#8E5CF6]/60 hover:text-white'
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
            {/* Mobile Compact Standings (all #1–#16 fit cleanly in a single phone screen!) */}
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/80 text-white backdrop-blur-xl sm:hidden">
              <div className="grid grid-cols-[24px_minmax(0,1fr)_28px_34px_38px] items-center gap-1 border-b border-white/10 bg-white/[0.05] px-2.5 py-1.5 font-mono text-[9px] font-bold tracking-wider text-white/65 uppercase">
                <span>#</span>
                <span>Team</span>
                <span className="text-center">W</span>
                <span className="text-right">K</span>
                <span className="text-right text-amber-300">Pts</span>
              </div>
              <div className="divide-y divide-white/[0.08]">
                {displayedStandings.map((row) => {
                  const zone = getZoneForRank(row.rank, zones)
                  const zStyle = zone ? ZONE_STYLE[zone.color] : null
                  return (
                    <div
                      key={`m-${row.teamId}`}
                      className={`grid h-[30px] grid-cols-[24px_minmax(0,1fr)_28px_34px_38px] items-center gap-1 px-2.5 text-[11px] leading-none ${
                        row.rank === 1
                          ? 'bg-gradient-to-r from-amber-500/25 via-amber-400/10 to-transparent'
                          : row.rank === 2
                            ? 'bg-gradient-to-r from-slate-300/18 via-slate-300/8 to-transparent'
                            : row.rank === 3
                              ? 'bg-gradient-to-r from-orange-500/20 via-orange-400/8 to-transparent'
                              : zStyle?.bar ?? ''
                      }`}
                    >
                      <span
                        className={`font-mono text-[10px] font-extrabold tabular-nums ${
                          row.rank === 1
                            ? 'text-amber-300'
                            : row.rank === 2
                              ? 'text-slate-200'
                              : row.rank === 3
                                ? 'text-orange-300'
                                : 'text-white/60'
                        }`}
                      >
                        {row.rank}
                      </span>
                      <div className="flex min-w-0 items-center gap-1.5">
                        <div className="h-[18px] w-[18px] shrink-0 overflow-hidden rounded border border-white/15 bg-[#120926] p-px">
                          <Media
                            src={row.teamLogoUrl}
                            alt={row.teamName}
                            fallbackText={row.teamTag || row.teamName}
                            className="h-full w-full"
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
                      <span className="text-right font-mono text-[10px] tabular-nums text-white/75">
                        {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                      </span>
                      <span
                        className={`text-right font-mono text-[11px] font-extrabold tabular-nums ${
                          row.rank === 1 ? 'text-amber-300' : 'text-[#C4A8FF]'
                        }`}
                      >
                        {row.totalPoints}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* PER MATCH MATRIX VIEW (Desktop + Mobile scroll) */}
            {viewMode === 'per_match' && matchMatrix.scoredMatches.length > 0 ? (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  playerStats.length > 0 ? 'xl:grid-cols-[minmax(0,1fr)_310px] xl:items-start' : ''
                }`}
              >
                <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/85 text-white backdrop-blur-xl">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                      <tr>
                        <th className="sticky left-0 z-10 bg-[#0E0A19] px-3 py-3">#</th>
                        <th className="sticky left-[34px] z-10 min-w-[165px] bg-[#0E0A19] px-3 py-3">
                          Team
                        </th>
                        <th className="px-2.5 py-3 text-right">Kills</th>
                        <th className="border-r border-white/10 px-2.5 py-3 text-right text-amber-300">
                          Total
                        </th>
                        {matchMatrix.scoredMatches.map((m, idx) => (
                          <th
                            key={m.id}
                            colSpan={3}
                            className="border-r border-white/10 px-2 py-2 text-center last:border-r-0"
                          >
                            <div className="text-[10px] font-extrabold text-white">
                              MATCH {String(m.matchNumber || idx + 1).padStart(2, '0')}
                            </div>
                            <div className="text-[9px] font-semibold text-[#C4A8FF]">
                              {m.mapName || 'LOBBY'}
                            </div>
                          </th>
                        ))}
                      </tr>
                      <tr className="border-t border-white/10 text-[9px] text-white/45">
                        <th className="sticky left-0 z-10 bg-[#0E0A19]" />
                        <th className="sticky left-[34px] z-10 bg-[#0E0A19]" />
                        <th />
                        <th className="border-r border-white/10" />
                        {matchMatrix.scoredMatches.map((m) => (
                          <th
                            key={`sub-${m.id}`}
                            colSpan={3}
                            className="border-r border-white/10 px-1 py-1 last:border-r-0"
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
                    <tbody className="divide-y divide-white/10">
                      {displayedStandings.map((row) => {
                        const teamMap = matchMatrix.byTeam.get(row.teamId)
                        return (
                          <tr key={`pm-${row.teamId}`} className="transition hover:bg-white/[0.03]">
                            <td className="sticky left-0 z-10 bg-[#0B0814] px-3 py-2.5 font-mono font-bold tabular-nums text-white/60">
                              #{row.rank}
                            </td>
                            <td className="sticky left-[34px] z-10 bg-[#0B0814] px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 shrink-0 overflow-hidden rounded border border-white/15 bg-[#120926] p-0.5">
                                  <Media
                                    src={row.teamLogoUrl}
                                    alt={row.teamName}
                                    fallbackText={row.teamTag || row.teamName}
                                    className="h-full w-full"
                                    imgClassName="h-full w-full object-contain"
                                    rounded="none"
                                  />
                                </div>
                                <span className="max-w-[130px] truncate font-heading text-xs font-bold text-white">
                                  {row.teamName}
                                </span>
                              </div>
                            </td>
                            <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-white/80">
                              {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                            </td>
                            <td className="border-r border-white/10 px-2.5 py-2.5 text-right font-mono font-extrabold tabular-nums text-amber-300">
                              {row.totalPoints}
                            </td>
                            {matchMatrix.scoredMatches.map((m) => {
                              const cell = teamMap?.get(m.id)
                              const cellBg = !cell
                                ? ''
                                : cell.placement === 1
                                  ? 'bg-gradient-to-r from-amber-500/25 via-amber-400/20 to-amber-500/15 text-amber-100 font-bold'
                                  : cell.placement === 2
                                    ? 'bg-gradient-to-r from-slate-300/20 to-slate-400/10 text-slate-100 font-semibold'
                                    : cell.placement === 3
                                      ? 'bg-gradient-to-r from-orange-500/20 to-orange-400/10 text-orange-100 font-semibold'
                                      : 'text-white/75'
                              return (
                                <td
                                  key={`${row.teamId}-${m.id}`}
                                  colSpan={3}
                                  className={`min-w-[96px] border-r border-white/10 px-1.5 py-2 last:border-r-0 ${cellBg}`}
                                >
                                  {cell ? (
                                    <div className="grid grid-cols-3 text-center font-mono text-[11px] tabular-nums">
                                      <span>{cell.elims}</span>
                                      <span
                                        className={
                                          cell.placement === 1
                                            ? 'font-extrabold text-amber-300'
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
              /* SUMMARY VIEW: Always 2-col on desktop — #1–#16 Leaderboard (left) + Tournament MVPs (right) */
              <div className="hidden gap-4 sm:grid lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
                <div className="w-full overflow-x-auto rounded-2xl border border-white/15 bg-[#0B0814]/85 text-white backdrop-blur-xl">
                  <table className="w-full min-w-[480px] border-collapse text-left">
                    <thead className="border-b border-white/10 bg-white/[0.05] font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                      <tr>
                        {zones.length > 0 && <th className="w-7 px-0 py-1.5" aria-label="Qualification bracket" />}
                        <th className="w-11 px-3 py-1.5">#</th>
                        <th className="px-3 py-1.5">Team</th>
                        <th className="w-14 px-2 py-1.5 text-center">WWCD</th>
                        <th className="w-14 px-2 py-1.5 text-right">MAT</th>
                        <th className="w-20 px-2 py-1.5 text-right">Rank Pts</th>
                        <th className="w-16 px-2 py-1.5 text-right">Kills</th>
                        <th className="w-20 px-3 py-1.5 text-right text-amber-300">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.08]">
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
                            ? 'bg-gradient-to-r from-amber-500/30 via-amber-400/12 to-transparent'
                            : row.rank === 2
                              ? 'bg-gradient-to-r from-slate-300/22 via-slate-300/8 to-transparent'
                              : row.rank === 3
                                ? 'bg-gradient-to-r from-orange-500/25 via-orange-400/10 to-transparent'
                                : ''
                        return (
                          <tr
                            key={row.teamId}
                            className={`h-[31px] leading-none transition hover:bg-white/[0.06] ${podiumClass}`}
                          >
                            {isZoneStart && (
                              <td
                                rowSpan={zoneSpan}
                                className={`w-7 border-b border-white/15 p-0 align-middle ${
                                  zone && zStyle ? `${zStyle.bar} bg-white/[0.02]` : ''
                                }`}
                              >
                                {zone && zStyle && (
                                  <div className="flex h-full items-center justify-center py-1">
                                    <span
                                      className={`font-mono text-[9px] font-extrabold tracking-widest uppercase [writing-mode:vertical-rl] rotate-180 ${
                                        zone.color === 'emerald'
                                          ? 'text-emerald-300'
                                          : zone.color === 'amber'
                                            ? 'text-amber-300'
                                            : zone.color === 'rose'
                                              ? 'text-rose-300'
                                              : zone.color === 'sky'
                                                ? 'text-sky-300'
                                                : 'text-[#C4A8FF]'
                                      }`}
                                    >
                                      {zone.label}
                                    </span>
                                  </div>
                                )}
                              </td>
                            )}
                            <td className="px-3 py-1">
                              <span
                                className={`font-mono text-xs font-extrabold tabular-nums ${
                                  row.rank === 1
                                    ? 'text-amber-300'
                                    : row.rank === 2
                                      ? 'text-slate-200'
                                      : row.rank === 3
                                        ? 'text-orange-300'
                                        : 'text-white/60'
                                }`}
                              >
                                #{row.rank}
                              </span>
                            </td>
                            <td className="px-3 py-1">
                              <div className="flex min-w-0 items-center gap-2">
                                <div className="h-[22px] w-[22px] shrink-0 overflow-hidden rounded border border-white/15 bg-[#120926] p-px">
                                  <Media
                                    src={row.teamLogoUrl}
                                    alt={row.teamName}
                                    fallbackText={row.teamTag || row.teamName}
                                    className="h-full w-full"
                                    imgClassName="h-full w-full object-contain"
                                    rounded="none"
                                  />
                                </div>
                                <span className="truncate font-heading text-xs font-bold text-white sm:text-[13px]">
                                  {row.teamName}
                                </span>
                              </div>
                            </td>
                            <td className="px-2 py-1 text-center font-mono text-xs font-bold tabular-nums text-amber-300">
                              {row.wwcd > 0 ? row.wwcd : '—'}
                            </td>
                            <td className="px-2 py-1 text-right font-mono text-xs tabular-nums text-white/75">
                              {row.matchesPlayed}
                            </td>
                            <td className="px-2 py-1 text-right font-mono text-xs tabular-nums text-white/80">
                              {row.placementPoints}
                            </td>
                            <td className="px-2 py-1 text-right font-mono text-xs tabular-nums text-white/90">
                              {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                            </td>
                            <td className="px-3 py-1 text-right">
                              <span
                                className={`font-mono text-sm font-extrabold tabular-nums ${
                                  row.rank === 1
                                    ? 'text-amber-300'
                                    : row.rank === 2
                                      ? 'text-slate-100'
                                      : row.rank === 3
                                        ? 'text-orange-200'
                                        : 'text-[#C4A8FF]'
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

                <div className="space-y-3">
                  {playerStats.length > 0 ? (
                    <>
                      <BrPerformanceRadar
                        gameSlug={gameSlug}
                        playerStats={playerStats}
                        stageLabel={activeStageName}
                      />
                      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/85 text-white backdrop-blur-xl">
                        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-2">
                          <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                            Tournament MVPs
                          </span>
                          <span className="font-mono text-[9px] text-white/50 uppercase">
                            K / DMG
                          </span>
                        </div>
                        <div className="divide-y divide-white/[0.08]">
                          {[...playerStats]
                            .sort((a, b) => b.mvps - a.mvps || b.elims - a.elims || b.damage - a.damage)
                            .slice(0, 5)
                            .map((p, idx) => (
                              <div
                                key={`mvp-${p.playerId}`}
                                className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={`w-4 font-mono text-[10px] font-extrabold tabular-nums ${
                                      idx === 0 ? 'text-amber-300' : 'text-white/50'
                                    }`}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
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
                                    <p className="truncate font-heading text-xs font-bold text-white">
                                      {p.playerSlug ? (
                                        <Link
                                          href={playerProfileHref(gameSlug, p.playerSlug)}
                                          className="hover:text-[#C4A8FF] hover:underline"
                                        >
                                          {p.playerIgn}
                                        </Link>
                                      ) : (
                                        p.playerIgn
                                      )}
                                    </p>
                                    {p.teamTag && (
                                      <p className="truncate font-mono text-[9px] text-white/50">
                                        {p.teamTag}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="shrink-0 text-right font-mono tabular-nums">
                                  <span className="text-xs font-extrabold text-[#C4A8FF]">
                                    {p.elims}
                                  </span>
                                  {p.damage > 0 && (
                                    <span className="ml-1.5 text-[10px] text-white/55">
                                      {Math.round(p.damage).toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/85 text-white backdrop-blur-xl">
                        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                          <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                            Tournament MVPs
                          </span>
                          <span className="font-mono text-[9px] text-white/45 uppercase">
                            {activeStageName || 'Overall'}
                          </span>
                        </div>
                        <p className="px-3.5 py-4 text-xs leading-relaxed text-white/55">
                          Individual MVP &amp; player stats aren&apos;t logged for this stage yet.
                        </p>
                      </div>

                      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/85 text-white backdrop-blur-xl">
                        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-2">
                          <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                            Top Frag Teams
                          </span>
                          <span className="font-mono text-[9px] text-white/50 uppercase">
                            Kills / WWCD
                          </span>
                        </div>
                        <div className="divide-y divide-white/[0.08]">
                          {[...displayedStandings]
                            .sort(
                              (a, b) =>
                                (b.rawElims ?? b.elimPoints) - (a.rawElims ?? a.elimPoints) ||
                                b.wwcd - a.wwcd
                            )
                            .slice(0, 6)
                            .map((t, idx) => (
                              <div
                                key={`frag-${t.teamId}`}
                                className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={`w-4 font-mono text-[10px] font-extrabold tabular-nums ${
                                      idx === 0 ? 'text-amber-300' : 'text-white/50'
                                    }`}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <div className="h-5 w-5 shrink-0 overflow-hidden rounded border border-white/15 bg-[#120926] p-px">
                                    <Media
                                      src={t.teamLogoUrl}
                                      alt={t.teamName}
                                      fallbackText={t.teamTag || t.teamName}
                                      className="h-full w-full"
                                      imgClassName="h-full w-full object-contain"
                                      rounded="none"
                                    />
                                  </div>
                                  <span className="truncate font-heading text-xs font-bold text-white">
                                    {t.teamName}
                                  </span>
                                </div>
                                <div className="shrink-0 font-mono tabular-nums">
                                  <span className="text-xs font-extrabold text-[#C4A8FF]">
                                    {t.rawElims ?? t.elimPoints}
                                  </span>
                                  <span className="ml-1.5 text-[10px] text-amber-300/85">
                                    {t.wwcd}W
                                  </span>
                                </div>
                              </div>
                            ))}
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
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-white/12 bg-[#0B0814]/65 px-4 py-3 text-xs text-white/80">
                <span className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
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
                      <span className="font-mono font-bold text-white">
                        #{z.fromRank}–#{z.toRank}
                      </span>
                      <span className="text-white/70">→ {z.label}</span>
                    </span>
                  )
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* Top players */}
      {playerStats.length > 0 && (
        <section aria-label="Top players" className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-white">
            Top Players
          </h2>
          <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Player</th>
                  <th className="px-4 py-3.5 text-right">Matches</th>
                  <th className="px-4 py-3.5 text-right">Kills</th>
                  <th className="px-4 py-3.5 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {playerStats.slice(0, 10).map((p) => (
                  <tr key={p.playerId} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
                          <Media
                            src={p.playerPhotoUrl}
                            alt={p.playerIgn}
                            fallbackText={p.playerIgn}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover object-top"
                            rounded="none"
                          />
                        </div>
                        <div>
                          {p.playerSlug ? (
                            <Link
                              href={playerProfileHref(gameSlug, p.playerSlug)}
                              className="font-heading font-bold text-white hover:text-[#C4A8FF] hover:underline"
                            >
                              {p.playerIgn}
                            </Link>
                          ) : (
                            <span className="font-heading font-bold text-white">
                              {p.playerIgn}
                            </span>
                          )}
                          {p.teamTag && (
                            <span className="ml-2 font-mono text-xs text-white/55">
                              {p.teamTag}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/75">
                      {p.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                      {p.elims}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                      {p.mvps}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
