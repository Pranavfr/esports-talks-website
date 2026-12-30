'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Term } from '@/components/ui/Term'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { Media } from '@/components/ui/Media'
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
          <h2 className="font-heading text-xl font-bold text-white">
            Standings
            {selectedMap !== 'overall' && (
              <span className="ml-2 font-mono text-xs font-semibold text-[#C4A8FF]">
                · {selectedMap}
              </span>
            )}
          </h2>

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
            {/* Mobile Compact Standings (always visible on phones, zero clipping) */}
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl sm:hidden">
              <div className="grid grid-cols-[28px_minmax(0,1fr)_36px_42px_48px] items-center gap-1.5 border-b border-white/10 bg-white/[0.05] px-3 py-2 font-mono text-[9px] font-bold tracking-wider text-white/65 uppercase">
                <span>#</span>
                <span>Team</span>
                <span className="text-center">W</span>
                <span className="text-right">Kills</span>
                <span className="text-right">Pts</span>
              </div>
              <div className="divide-y divide-white/10">
                {displayedStandings.map((row) => {
                  const zone = getZoneForRank(row.rank, zones)
                  const zStyle = zone ? ZONE_STYLE[zone.color] : null
                  return (
                    <div
                      key={`m-${row.teamId}`}
                      className={`grid grid-cols-[28px_minmax(0,1fr)_36px_42px_48px] items-center gap-1.5 px-3 py-2.5 text-xs ${
                        zStyle?.bar ?? ''
                      }`}
                    >
                      <span className="font-mono font-bold tabular-nums text-white/65">
                        {row.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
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
                          <span className="truncate font-heading font-bold text-white">
                            {row.teamName}
                          </span>
                        </div>
                        {zone && zStyle && (
                          <span
                            className={`mt-1 inline-block rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${zStyle.pill}`}
                          >
                            → {zone.label}
                          </span>
                        )}
                      </div>
                      <span className="text-center font-mono text-[11px] font-bold tabular-nums text-amber-300">
                        {row.wwcd}
                      </span>
                      <span className="text-right font-mono text-[11px] tabular-nums text-white/75">
                        {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                      </span>
                      <span className="text-right font-mono text-sm font-extrabold tabular-nums text-[#C4A8FF]">
                        {row.totalPoints}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Desktop Full Broadcast Table */}
            <div className="hidden overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl sm:block">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                  <tr>
                    <th className="px-4 py-3.5">#</th>
                    <th className="px-4 py-3.5">Team</th>
                    <th className="px-4 py-3.5 text-right">Matches</th>
                    <th className="px-4 py-3.5 text-right">WWCD</th>
                    <th className="px-4 py-3.5 text-right">Place Pts</th>
                    <th className="px-4 py-3.5 text-right">Kills</th>
                    <th className="px-4 py-3.5 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {displayedStandings.map((row) => {
                    const zone = getZoneForRank(row.rank, zones)
                    const zStyle = zone ? ZONE_STYLE[zone.color] : null
                    return (
                      <tr
                        key={row.teamId}
                        className={`transition hover:bg-white/[0.04] ${zStyle?.bar ?? ''}`}
                      >
                        <td className="px-4 py-3 font-mono font-bold tabular-nums text-white/55">
                          {row.rank}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#120926] p-0.5">
                              <Media
                                src={row.teamLogoUrl}
                                alt={row.teamName}
                                fallbackText={row.teamTag || row.teamName}
                                className="h-full w-full"
                                imgClassName="h-full w-full object-contain"
                                rounded="none"
                              />
                            </div>
                            <span className="font-heading font-bold text-white">
                              {row.teamName}
                            </span>
                            {zone && zStyle && (
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide uppercase ${zStyle.pill}`}
                              >
                                → {zone.label}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-white/75">
                          {row.matchesPlayed}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                          {row.wwcd}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-white/75">
                          {row.placementPoints}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-white/80">
                          {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-extrabold tabular-nums text-[#C4A8FF]">
                          {row.totalPoints}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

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

      {/* Match / Lobby list */}
      {filteredMatches.length > 0 && (
        <section aria-label="Match lobbies" className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-white">
            Match Lobbies
            {selectedMap !== 'overall' && (
              <span className="ml-2 font-mono text-xs font-semibold text-[#C4A8FF]">
                · {selectedMap} ({filteredMatches.length})
              </span>
            )}
          </h2>
          <div className="space-y-3">
            {filteredMatches.map((m) => (
              <details
                key={m.id}
                className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl"
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-white/[0.04]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-bold text-white">
                      {m.title || `Match ${m.matchNumber}`}
                    </span>
                    {m.mapName && (
                      <span className="rounded-full border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C4A8FF]">
                        {m.mapName}
                      </span>
                    )}
                    {m.stageName && (
                      <span className="text-xs text-white/55">{m.stageName}</span>
                    )}
                  </div>
                  <StatusPill status={m.status} />
                </summary>
                {m.brResults.length > 0 ? (
                  <div className="overflow-x-auto border-t border-white/10">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead className="bg-white/[0.04] font-mono text-[11px] font-bold text-white/60 uppercase">
                        <tr>
                          <th className="px-4 py-2.5">Place</th>
                          <th className="px-4 py-2.5">Team</th>
                          <th className="px-4 py-2.5 text-right">Placement pts</th>
                          <th className="px-4 py-2.5 text-right">Kills</th>
                          <th className="px-4 py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {m.brResults.map((r) => (
                          <tr key={r.teamId} className="hover:bg-white/[0.03]">
                            <td className="px-4 py-2 font-mono font-bold tabular-nums text-white">
                              #{r.placement} {r.isWwcd ? '🏆' : ''}
                            </td>
                            <td className="px-4 py-2 font-semibold text-white/90">
                              {r.teamName}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums text-white/70">
                              {r.placementPoints}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums text-white/75">
                              {r.elims}
                            </td>
                            <td className="px-4 py-2 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                              {r.totalPoints}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="border-t border-white/10 px-5 py-3 text-sm text-white/55">
                    Lobby breakdown not recorded yet.
                  </p>
                )}
              </details>
            ))}
          </div>
        </section>
      )}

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
