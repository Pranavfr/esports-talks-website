'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Play,
  Trophy,
  X,
} from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Term } from '@/components/ui/Term'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref } from '@/lib/profile-hrefs'
import type {
  TournamentMatchItem,
  TournamentPlayerStatItem,
} from './BattleRoyaleEngine'

interface SeriesBracketEngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
  playerStats?: TournamentPlayerStatItem[]
  teamLogos?: Record<string, string | null>
}

type FilterKey = 'all' | 'groups' | 'playoffs' | 'swiss' | 'play_in'

function inferSide(m: TournamentMatchItem): NonNullable<NonNullable<TournamentMatchItem['fixture']>['bracketSide']> {
  if (m.fixture?.bracketSide) return m.fixture.bracketSide
  const txt = `${m.stageName || ''} ${m.fixture?.round || ''} ${m.title || ''}`.toLowerCase()
  if (/grand final/.test(txt)) return 'grand_final'
  if (/3rd place|third place/.test(txt)) return 'third_place'
  if (/lower|consolation|middle/.test(txt)) return 'lower'
  if (/upper/.test(txt)) return 'upper'
  if (/swiss/.test(txt)) return 'swiss'
  if (/play-?in/.test(txt)) return 'play_in'
  if (/group|opening|elimination|decider|winner'?s|week \d|regular/.test(txt)) return 'group'
  return 'single_elim'
}

function getBestOfLabel(m: TournamentMatchItem): string {
  const sA = m.teamAScore ?? 0
  const sB = m.teamBScore ?? 0
  const maxS = Math.max(sA, sB)
  if (m.seriesMaps.length >= 4 || maxS >= 3) return 'BO5'
  if (m.seriesMaps.length === 2 || maxS === 2) return 'BO3'
  if (m.seriesMaps.length === 1 || (maxS === 1 && sA + sB === 1)) return 'BO1'
  return /final/i.test(`${m.fixture?.round || ''} ${m.title}`) ? 'BO5' : 'BO3'
}

function TeamBadge({
  logoUrl,
  tag,
  name,
}: {
  logoUrl?: string | null
  tag?: string | null
  name?: string | null
}) {
  const label = (tag || name || 'TBD').slice(0, 3).toUpperCase()
  return (
    <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/15 bg-[#120926] p-0.5">
      {logoUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={logoUrl}
          alt={name || label}
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="font-mono text-[9px] font-bold text-[#C4A8FF]">
          {label}
        </span>
      )}
    </div>
  )
}

function FixtureMatchCard({
  match,
  gameSlug,
  teamLogos,
  isGrandFinal = false,
  qualifiedTeamIds,
  onSelect,
}: {
  match: TournamentMatchItem
  gameSlug: string
  teamLogos: Record<string, string | null>
  isGrandFinal?: boolean
  qualifiedTeamIds?: Set<string>
  onSelect: (m: TournamentMatchItem) => void
}) {
  const sA = match.teamAScore ?? 0
  const sB = match.teamBScore ?? 0
  const isCompleted = match.status.toLowerCase() === 'completed'
  const isLive = match.status.toLowerCase() === 'live'
  const aWon = isCompleted && sA > sB
  const bWon = isCompleted && sB > sA

  const logoA =
    match.teamALogoUrl ??
    (match.teamAName ? teamLogos[match.teamAName.toLowerCase()] : null) ??
    null
  const logoB =
    match.teamBLogoUrl ??
    (match.teamBName ? teamLogos[match.teamBName.toLowerCase()] : null) ??
    null

  const aQual =
    qualifiedTeamIds &&
    match.teamAId &&
    qualifiedTeamIds.has(match.teamAId)
  const bQual =
    qualifiedTeamIds &&
    match.teamBId &&
    qualifiedTeamIds.has(match.teamBId)

  const roundLabel =
    match.fixture?.round || match.title || `Match ${match.matchNumber}`

  return (
    <button
      type="button"
      onClick={() => onSelect(match)}
      className={`group relative w-full cursor-pointer overflow-hidden rounded-xl border text-left transition duration-150 hover:-translate-y-0.5 ${
        isGrandFinal
          ? 'border-amber-400/50 bg-gradient-to-br from-[#23153F] via-[#120B24] to-[#231926] shadow-[0_0_24px_rgba(251,191,36,0.12)] hover:border-amber-300/80'
          : isLive
            ? 'border-rose-400/50 bg-[#170D24] shadow-[0_0_16px_rgba(244,63,94,0.15)] hover:border-rose-300'
            : 'border-white/15 bg-[#0D0919]/90 hover:border-[#8E5CF6]/70 hover:bg-[#140E26]'
      }`}
    >
      {/* Top micro header */}
      <div
        className={`flex items-center justify-between gap-2 border-b px-2.5 py-1.5 font-mono text-[10px] tracking-wide uppercase ${
          isGrandFinal
            ? 'border-amber-400/25 bg-amber-400/10 text-amber-200'
            : 'border-white/10 bg-white/[0.03] text-white/55'
        }`}
      >
        <span className="flex min-w-0 items-center gap-1 truncate font-bold">
          {isGrandFinal && <Trophy className="h-3 w-3 shrink-0 text-amber-300" />}
          <span className="truncate">{roundLabel}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {match.streamUrl && (
            <Play className="h-2.5 w-2.5 text-rose-400" aria-label="VOD" />
          )}
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-white/80">
            {getBestOfLabel(match)}
          </span>
        </span>
      </div>

      {/* Team A Row */}
      <div
        className={`flex items-center justify-between gap-2 border-b border-white/[0.06] px-2.5 py-2 ${
          aWon
            ? isGrandFinal
              ? 'bg-amber-400/15'
              : 'bg-emerald-500/12'
            : isCompleted && bWon
              ? 'opacity-65'
              : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <TeamBadge
            logoUrl={logoA}
            tag={match.teamATag}
            name={match.teamAName}
          />
          <span
            className={`truncate text-xs ${
              aWon ? 'font-extrabold text-white' : 'font-semibold text-white/85'
            }`}
          >
            {match.teamAName ?? 'TBD'}
          </span>
          {aQual && (
            <span className="rounded bg-emerald-500/25 px-1 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
              Q
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {aWon && (
            <CheckCircle2
              className={`h-3 w-3 ${isGrandFinal ? 'text-amber-300' : 'text-emerald-400'}`}
            />
          )}
          <span
            className={`min-w-[18px] text-right font-mono text-xs font-black tabular-nums ${
              aWon
                ? isGrandFinal
                  ? 'text-amber-300'
                  : 'text-emerald-300'
                : 'text-white/75'
            }`}
          >
            {isCompleted || isLive ? sA : '–'}
          </span>
        </div>
      </div>

      {/* Team B Row */}
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-2 ${
          bWon
            ? isGrandFinal
              ? 'bg-amber-400/15'
              : 'bg-emerald-500/12'
            : isCompleted && aWon
              ? 'opacity-65'
              : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <TeamBadge
            logoUrl={logoB}
            tag={match.teamBTag}
            name={match.teamBName}
          />
          <span
            className={`truncate text-xs ${
              bWon ? 'font-extrabold text-white' : 'font-semibold text-white/85'
            }`}
          >
            {match.teamBName ?? 'TBD'}
          </span>
          {bQual && (
            <span className="rounded bg-emerald-500/25 px-1 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
              Q
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {bWon && (
            <CheckCircle2
              className={`h-3 w-3 ${isGrandFinal ? 'text-amber-300' : 'text-emerald-400'}`}
            />
          )}
          <span
            className={`min-w-[18px] text-right font-mono text-xs font-black tabular-nums ${
              bWon
                ? isGrandFinal
                  ? 'text-amber-300'
                  : 'text-emerald-300'
                : 'text-white/75'
            }`}
          >
            {isCompleted || isLive ? sB : '–'}
          </span>
        </div>
      </div>

      {/* Subtle hint for per-map scores */}
      {match.seriesMaps.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.06] bg-white/[0.02] px-2.5 py-1 font-mono text-[9px] text-white/55">
          {match.seriesMaps.slice(0, 5).map((mp, idx) => (
            <span key={idx} className="shrink-0 whitespace-nowrap">
              {mp.map} <strong className="text-white/80">{mp.teamA}-{mp.teamB}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Keep Link import accessible cleanly via modal */}
      <span className="sr-only">{gameSlug}</span>
    </button>
  )
}

function BracketColumns({
  title,
  accent,
  roundColumns,
  gameSlug,
  teamLogos,
  onSelect,
}: {
  title: string
  accent: 'purple' | 'amber' | 'rose' | 'emerald'
  roundColumns: { key: string; label: string; matches: TournamentMatchItem[] }[]
  gameSlug: string
  teamLogos: Record<string, string | null>
  onSelect: (m: TournamentMatchItem) => void
}) {
  if (roundColumns.length === 0) return null

  const badgeCls =
    accent === 'amber'
      ? 'border-amber-400/35 bg-amber-400/10 text-amber-200'
      : accent === 'rose'
        ? 'border-rose-400/35 bg-rose-500/10 text-rose-200'
        : accent === 'emerald'
          ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
          : 'border-[#8E5CF6]/40 bg-[#5B2FA3]/25 text-[#C4A8FF]'

  const lineColor =
    accent === 'amber'
      ? 'bg-amber-400/35'
      : accent === 'rose'
        ? 'bg-rose-400/35'
        : 'bg-[#8E5CF6]/40'

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-bold tracking-wider uppercase ${badgeCls}`}
        >
          <GitBranch className="h-3 w-3" />
          {title}
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      {/* Horizontal scrollable bracket tree with skeleton connector rails */}
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-2">
        <div className="flex min-w-max items-stretch gap-0">
          {roundColumns.map((col, colIdx) => {
            const isLast = colIdx === roundColumns.length - 1
            const hasPairMerge =
              !isLast &&
              col.matches.length >= 2 &&
              roundColumns[colIdx + 1]!.matches.length === Math.ceil(col.matches.length / 2)

            return (
              <div key={col.key} className="flex items-stretch">
                {/* Round column */}
                <div className="flex w-[240px] flex-col sm:w-[258px]">
                  <div className="mb-3 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-center font-mono text-[10px] font-bold tracking-wider text-white/75 uppercase">
                    {col.label}
                  </div>
                  <div className="flex flex-1 flex-col justify-around gap-3 py-1">
                    {col.matches.map((m) => (
                      <div key={m.id} className="relative flex items-center">
                        <div className="w-full">
                          <FixtureMatchCard
                            match={m}
                            gameSlug={gameSlug}
                            teamLogos={teamLogos}
                            isGrandFinal={inferSide(m) === 'grand_final'}
                            onSelect={onSelect}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skeleton connector rails between adjacent rounds */}
                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="flex w-8 shrink-0 flex-col pt-9 sm:w-10"
                  >
                    {hasPairMerge ? (
                      Array.from({
                        length: roundColumns[colIdx + 1]!.matches.length,
                      }).map((_, pairIdx) => (
                        <div
                          key={pairIdx}
                          className="relative flex flex-1 items-center"
                        >
                          {/* Top & bottom prongs feeding into vertical spine */}
                          <div
                            className={`absolute left-0 top-1/4 h-px w-1/2 ${lineColor}`}
                          />
                          <div
                            className={`absolute bottom-1/4 left-0 h-px w-1/2 ${lineColor}`}
                          />
                          {/* Vertical spine connecting pair */}
                          <div
                            className={`absolute left-1/2 top-1/4 bottom-1/4 w-px ${lineColor}`}
                          />
                          {/* Outgoing stem into next round match */}
                          <div
                            className={`absolute right-0 top-1/2 h-px w-1/2 ${lineColor}`}
                          />
                        </div>
                      ))
                    ) : (
                      col.matches.map((_, mIdx) => (
                        <div
                          key={mIdx}
                          className="relative flex flex-1 items-center"
                        >
                          <div className={`h-px w-full ${lineColor}`} />
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function groupByRounds(
  list: TournamentMatchItem[]
): { key: string; label: string; matches: TournamentMatchItem[] }[] {
  const map = new Map<
    string,
    { order: number; label: string; matches: TournamentMatchItem[] }
  >()
  for (const m of list) {
    const label = m.fixture?.round || m.stageName || m.title || 'Round'
    const order = m.fixture?.roundOrder ?? 50
    const key = `${order}::${label.toLowerCase()}`
    if (!map.has(key)) map.set(key, { order, label, matches: [] })
    map.get(key)!.matches.push(m)
  }
  return [...map.entries()]
    .sort((a, b) => a[1].order - b[1].order || a[1].label.localeCompare(b[1].label))
    .map(([key, v]) => ({
      key,
      label: v.label,
      matches: v.matches.sort(
        (a, b) =>
          (a.fixture?.slotOrder ?? 999) - (b.fixture?.slotOrder ?? 999) ||
          a.matchNumber - b.matchNumber
      ),
    }))
}

export function SeriesBracketEngine({
  gameSlug,
  matches,
  playerStats = [],
  teamLogos = {},
}: SeriesBracketEngineProps) {
  const [filter, setFilter] = useState<FilterKey>('all')
  const [selectedMatch, setSelectedMatch] =
    useState<TournamentMatchItem | null>(null)

  const classified = useMemo(() => {
    const upper: TournamentMatchItem[] = []
    const lower: TournamentMatchItem[] = []
    const grandFinal: TournamentMatchItem[] = []
    const singleElim: TournamentMatchItem[] = []
    const thirdPlace: TournamentMatchItem[] = []
    const groups: TournamentMatchItem[] = []
    const swiss: TournamentMatchItem[] = []
    const playIn: TournamentMatchItem[] = []

    for (const m of matches) {
      const side = inferSide(m)
      if (side === 'upper') upper.push(m)
      else if (side === 'lower') lower.push(m)
      else if (side === 'grand_final') grandFinal.push(m)
      else if (side === 'third_place') thirdPlace.push(m)
      else if (side === 'single_elim') singleElim.push(m)
      else if (side === 'swiss') swiss.push(m)
      else if (side === 'play_in') playIn.push(m)
      else groups.push(m)
    }

    // Group stage GSL sub-groups (Group A, B, C, D...)
    const gslGroups = new Map<string, TournamentMatchItem[]>()
    for (const m of groups) {
      const g =
        m.fixture?.group ||
        m.groupName ||
        (m.title.match(/\(([A-Z0-9]+)\)/i)?.[1] ?? '') ||
        'ALL'
      const key = g.toUpperCase()
      if (!gslGroups.has(key)) gslGroups.set(key, [])
      gslGroups.get(key)!.push(m)
    }

    // Identify teams advancing out of each GSL group (won Winner's or Decider!)
    const qualifiedByGroup = new Map<string, Set<string>>()
    for (const [gKey, gMatches] of gslGroups.entries()) {
      const qSet = new Set<string>()
      for (const m of gMatches) {
        if (m.status !== 'completed') continue
        const rl = (m.fixture?.round || m.title || '').toLowerCase()
        if (!/winner'?s?|decider/.test(rl)) continue
        const sA = m.teamAScore ?? 0
        const sB = m.teamBScore ?? 0
        if (sA > sB && m.teamAId) qSet.add(m.teamAId)
        else if (sB > sA && m.teamBId) qSet.add(m.teamBId)
      }
      qualifiedByGroup.set(gKey, qSet)
    }

    const gf = grandFinal[0] ?? null
    const champion =
      gf && gf.status === 'completed'
        ? (gf.teamAScore ?? 0) > (gf.teamBScore ?? 0)
          ? {
              name: gf.teamAName,
              logo: gf.teamALogoUrl,
              slug: gf.teamASlug,
              score: `${gf.teamAScore}–${gf.teamBScore}`,
              opponent: gf.teamBName,
            }
          : {
              name: gf.teamBName,
              logo: gf.teamBLogoUrl,
              slug: gf.teamBSlug,
              score: `${gf.teamBScore}–${gf.teamAScore}`,
              opponent: gf.teamAName,
            }
        : null

    return {
      upper,
      lower,
      grandFinal,
      singleElim,
      thirdPlace,
      groups,
      gslGroups,
      qualifiedByGroup,
      swiss,
      playIn,
      champion,
      hasPlayoffs:
        upper.length > 0 ||
        lower.length > 0 ||
        singleElim.length > 0 ||
        grandFinal.length > 0,
      hasGroups: groups.length > 0,
      hasSwiss: swiss.length > 0,
      hasPlayIn: playIn.length > 0,
    }
  }, [matches])

  if (matches.length === 0) {
    return (
      <EmptyState
        title="Fixture bracket not announced yet"
        description="Full round-by-round matchups and scores will appear here once scheduled or generated in the CMS."
        actionLabel="All tournaments"
        actionHref={`/${gameSlug}/tournaments`}
      />
    )
  }

  const upperCols = groupByRounds(classified.upper)
  const lowerCols = groupByRounds(classified.lower)
  const singleCols = groupByRounds(classified.singleElim)
  const gfCols = groupByRounds(classified.grandFinal)
  const swissCols = groupByRounds(classified.swiss)
  const playInCols = groupByRounds(classified.playIn)
  const isDoubleElim = classified.upper.length > 0 || classified.lower.length > 0

  // Append Grand Final column smoothly to Upper Bracket (or Single Elim) for unified tree flow!
  const upperPlusGf = isDoubleElim ? [...upperCols, ...gfCols] : []
  const singlePlusGf = !isDoubleElim ? [...singleCols, ...gfCols] : []

  const completedCount = matches.filter(
    (m) => m.status.toLowerCase() === 'completed'
  ).length

  const tabs: { key: FilterKey; label: string; count: number; show: boolean }[] = (
    [
      { key: 'all', label: 'All Fixtures', count: matches.length, show: true },
      {
        key: 'playoffs',
        label: 'Playoffs Bracket',
        count:
          classified.upper.length +
          classified.lower.length +
          classified.singleElim.length +
          classified.grandFinal.length +
          classified.thirdPlace.length,
        show: classified.hasPlayoffs,
      },
      {
        key: 'groups',
        label: 'Group Stage',
        count: classified.groups.length,
        show: classified.hasGroups,
      },
      {
        key: 'swiss',
        label: 'Swiss Stage',
        count: classified.swiss.length,
        show: classified.hasSwiss,
      },
      {
        key: 'play_in',
        label: 'Play-In',
        count: classified.playIn.length,
        show: classified.hasPlayIn,
      },
    ] as { key: FilterKey; label: string; count: number; show: boolean }[]
  ).filter((t) => t.show)

  return (
    <div className="space-y-6">
      {/* Champion Banner */}
      {classified.champion?.name && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-[#1C1233] to-[#120926] p-4 sm:p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/15">
              {classified.champion.logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={classified.champion.logo}
                  alt={classified.champion.name}
                  className="h-9 w-9 object-contain"
                />
              ) : (
                <Trophy className="h-6 w-6 text-amber-300" />
              )}
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                Tournament Champion
              </p>
              <p className="font-heading text-lg font-extrabold text-white sm:text-xl">
                {classified.champion.slug ? (
                  <Link
                    href={teamProfileHref(gameSlug, classified.champion.slug)}
                    className="hover:text-amber-200 hover:underline"
                  >
                    {classified.champion.name}
                  </Link>
                ) : (
                  classified.champion.name
                )}
              </p>
              {classified.champion.opponent && (
                <p className="text-xs text-white/65">
                  Defeated {classified.champion.opponent}{' '}
                  <span className="font-mono font-bold text-amber-300">
                    {classified.champion.score}
                  </span>{' '}
                  in the Grand Final
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3 font-mono text-xs">
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
              <p className="text-[10px] text-white/50 uppercase">Series</p>
              <p className="font-bold text-white">
                {completedCount}/{matches.length}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
              <p className="text-[10px] text-white/50 uppercase">Format</p>
              <p className="font-bold text-[#C4A8FF]">
                {isDoubleElim ? 'Double Elim' : 'Bracket'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header + Section Switcher */}
      <section aria-label="Tournament fixture bracket" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-white">
              Tournament Fixture
            </h2>
            <p className="text-xs text-white/60">
              Click any match to inspect scores, maps, and VODs. Series format:{' '}
              <Term term="BO1 / BO3 / BO5 / BO7">BO1–BO5</Term>
            </p>
          </div>
          {tabs.length > 2 && (
            <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-1">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                    filter === tab.key
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                      : 'border-white/12 bg-white/[0.04] text-white/70 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* PLAY-IN */}
        {(filter === 'all' || filter === 'play_in') &&
          playInCols.length > 0 && (
            <div className="rounded-3xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl sm:p-5">
              <BracketColumns
                title="Play-In Stage"
                accent="emerald"
                roundColumns={playInCols}
                gameSlug={gameSlug}
                teamLogos={teamLogos}
                onSelect={setSelectedMatch}
              />
            </div>
          )}

        {/* PLAYOFFS BRACKET TREE */}
        {(filter === 'all' || filter === 'playoffs') &&
          classified.hasPlayoffs && (
            <div className="space-y-6 rounded-3xl border border-white/12 bg-[#0B0814]/80 p-4 backdrop-blur-xl sm:p-6">
              {isDoubleElim ? (
                <>
                  <BracketColumns
                    title="Upper Bracket & Grand Final"
                    accent="purple"
                    roundColumns={upperPlusGf}
                    gameSlug={gameSlug}
                    teamLogos={teamLogos}
                    onSelect={setSelectedMatch}
                  />
                  {lowerCols.length > 0 && (
                    <BracketColumns
                      title="Lower Bracket"
                      accent="rose"
                      roundColumns={lowerCols}
                      gameSlug={gameSlug}
                      teamLogos={teamLogos}
                      onSelect={setSelectedMatch}
                    />
                  )}
                </>
              ) : (
                <BracketColumns
                  title="Playoffs Knockout Bracket"
                  accent="purple"
                  roundColumns={singlePlusGf}
                  gameSlug={gameSlug}
                  teamLogos={teamLogos}
                  onSelect={setSelectedMatch}
                />
              )}
              {classified.thirdPlace.length > 0 && (
                <div className="max-w-[280px] space-y-2 border-t border-white/10 pt-4">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                    3rd Place Decider
                  </p>
                  {classified.thirdPlace.map((m) => (
                    <FixtureMatchCard
                      key={m.id}
                      match={m}
                      gameSlug={gameSlug}
                      teamLogos={teamLogos}
                      onSelect={setSelectedMatch}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

        {/* SWISS STAGE */}
        {(filter === 'all' || filter === 'swiss') &&
          swissCols.length > 0 && (
            <div className="rounded-3xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl sm:p-5">
              <BracketColumns
                title="Swiss Stage"
                accent="emerald"
                roundColumns={swissCols}
                gameSlug={gameSlug}
                teamLogos={teamLogos}
                onSelect={setSelectedMatch}
              />
            </div>
          )}

        {/* GROUP STAGE / GSL MINI-TREES */}
        {(filter === 'all' || filter === 'groups') &&
          classified.hasGroups && (
            <div className="space-y-4 rounded-3xl border border-white/12 bg-[#0B0814]/75 p-4 backdrop-blur-xl sm:p-5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-emerald-200 uppercase">
                  Group Stage / League Matches
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {Array.from(classified.gslGroups.entries())
                  .sort((a, b) => a[0].localeCompare(b[0]))
                  .map(([gKey, gMatches]) => {
                    const gRounds = groupByRounds(gMatches)
                    const qSet = classified.qualifiedByGroup.get(gKey)
                    const isGsl =
                      gMatches.length <= 6 &&
                      gMatches.some((m) =>
                        /opening|elimination|decider/i.test(
                          m.fixture?.round || m.title
                        )
                      )

                    return (
                      <div
                        key={gKey}
                        className="rounded-2xl border border-white/10 bg-white/[0.025] p-3.5 sm:p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="font-mono text-xs font-extrabold tracking-wider text-[#C4A8FF] uppercase">
                            {gKey === 'ALL' ? 'Group Matches' : `Group ${gKey}`}
                          </h3>
                          <span className="font-mono text-[10px] text-white/50">
                            {gMatches.length} series
                          </span>
                        </div>
                        {isGsl ? (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            {gRounds.map((col) => (
                              <div key={col.key} className="space-y-2">
                                <p className="rounded bg-white/[0.05] px-2 py-1 text-center font-mono text-[9px] font-bold tracking-wider text-white/65 uppercase">
                                  {col.label}
                                </p>
                                <div className="space-y-2">
                                  {col.matches.map((m) => (
                                    <FixtureMatchCard
                                      key={m.id}
                                      match={m}
                                      gameSlug={gameSlug}
                                      teamLogos={teamLogos}
                                      qualifiedTeamIds={qSet}
                                      onSelect={setSelectedMatch}
                                    />
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {gMatches.map((m) => (
                              <FixtureMatchCard
                                key={m.id}
                                match={m}
                                gameSlug={gameSlug}
                                teamLogos={teamLogos}
                                onSelect={setSelectedMatch}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>
            </div>
          )}
      </section>

      {/* TOP PERFORMERS TABLE (player_tournament_stats) */}
      {playerStats.length > 0 && (
        <section aria-label="Tournament top performers" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold text-white">
              Top Performers ({playerStats.length})
            </h2>
          </div>
          <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white backdrop-blur-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">Maps</th>
                  <th className="px-4 py-3 text-right">Kills</th>
                  <th className="px-4 py-3 text-right">Assists</th>
                  <th className="px-4 py-3 text-right">Damage</th>
                  <th className="px-4 py-3 text-right">MVP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {playerStats.slice(0, 20).map((p, idx) => (
                  <tr key={p.playerId} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-2.5 font-mono text-xs text-white/55">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={playerProfileHref(gameSlug, p.playerSlug)}
                        className="flex items-center gap-2.5 font-heading font-bold text-white hover:text-[#C4A8FF]"
                      >
                        <Media
                          src={p.playerPhotoUrl}
                          alt={p.playerIgn}
                          fallbackText={p.playerIgn}
                          className="h-7 w-7 shrink-0 border border-white/15 bg-[#120926]"
                          rounded="full"
                        />
                        <span className="truncate">{p.playerIgn}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-white/70">
                      {p.teamTag || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-white/75">
                      {p.matchesPlayed}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                      {p.elims}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-white/75">
                      {p.assists}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-white/65">
                      {p.damage > 0 ? p.damage.toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {p.mvps > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          <Trophy className="h-3 w-3" /> MVP
                        </span>
                      ) : (
                        <span className="text-white/30">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MATCH DETAILS MODAL */}
      {selectedMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMatch(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/20 bg-[#120A24] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-5 py-3.5">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  {[
                    selectedMatch.stageName,
                    selectedMatch.fixture?.round || selectedMatch.title,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusPill status={selectedMatch.status} />
                  <span className="font-mono text-[10px] text-white/55">
                    {getBestOfLabel(selectedMatch)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/70 hover:text-white"
                aria-label="Close match details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Scoreboard */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  <TeamBadge
                    logoUrl={
                      selectedMatch.teamALogoUrl ??
                      (selectedMatch.teamAName
                        ? teamLogos[selectedMatch.teamAName.toLowerCase()]
                        : null)
                    }
                    tag={selectedMatch.teamATag}
                    name={selectedMatch.teamAName}
                  />
                  {selectedMatch.teamASlug ? (
                    <Link
                      href={teamProfileHref(gameSlug, selectedMatch.teamASlug)}
                      className="font-heading text-sm font-extrabold text-white hover:text-[#C4A8FF] hover:underline"
                    >
                      {selectedMatch.teamAName}
                    </Link>
                  ) : (
                    <span className="font-heading text-sm font-extrabold text-white">
                      {selectedMatch.teamAName ?? 'TBD'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-[#8E5CF6]/40 bg-[#1B1035] px-4 py-2 font-mono text-2xl font-black tabular-nums">
                  <span>{selectedMatch.teamAScore ?? 0}</span>
                  <span className="text-xs text-[#C4A8FF]">:</span>
                  <span>{selectedMatch.teamBScore ?? 0}</span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  <TeamBadge
                    logoUrl={
                      selectedMatch.teamBLogoUrl ??
                      (selectedMatch.teamBName
                        ? teamLogos[selectedMatch.teamBName.toLowerCase()]
                        : null)
                    }
                    tag={selectedMatch.teamBTag}
                    name={selectedMatch.teamBName}
                  />
                  {selectedMatch.teamBSlug ? (
                    <Link
                      href={teamProfileHref(gameSlug, selectedMatch.teamBSlug)}
                      className="font-heading text-sm font-extrabold text-white hover:text-[#C4A8FF] hover:underline"
                    >
                      {selectedMatch.teamBName}
                    </Link>
                  ) : (
                    <span className="font-heading text-sm font-extrabold text-white">
                      {selectedMatch.teamBName ?? 'TBD'}
                    </span>
                  )}
                </div>
              </div>

              {/* Per-map breakdown */}
              {selectedMatch.seriesMaps.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                    Map Breakdown
                  </p>
                  <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/12 bg-white/[0.03]">
                    {selectedMatch.seriesMaps.map((sm, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-4 py-2.5 text-sm"
                      >
                        <span className="font-mono text-xs text-white/60">
                          Map {idx + 1} ·{' '}
                          <strong className="font-sans text-white">
                            {sm.map}
                          </strong>
                        </span>
                        <span className="font-mono text-xs font-extrabold tabular-nums text-[#C4A8FF]">
                          {sm.teamA} – {sm.teamB}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center text-xs text-white/60">
                  Per-map scores have not been logged for this series yet.
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2.5">
                {selectedMatch.streamUrl && (
                  <a
                    href={selectedMatch.streamUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Watch VOD
                  </a>
                )}
                {selectedMatch.fixture?.matchUrl && (
                  <a
                    href={selectedMatch.fixture.matchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/10"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Match Stats Source
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
