'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Crown,
  ExternalLink,
  Flame,
  GitBranch,
  Layers,
  Play,
  ShieldCheck,
  Swords,
  Trophy,
  X,
} from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Term } from '@/components/ui/Term'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref } from '@/lib/profile-hrefs'
import { getGameCardTheme } from '@/lib/game-theme'
import { normalizeBracketMetadata } from '@esportstalks/backend/brackets'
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

function inferSide(
  m: TournamentMatchItem
): NonNullable<NonNullable<TournamentMatchItem['fixture']>['bracketSide']> {
  return normalizeBracketMetadata({
    title: m.title,
    stageName: m.stageName,
    stageType: m.stageType,
    round: m.fixture?.round,
    bracketSide: m.fixture?.bracketSide,
  }).bracketSide
}

function getBestOfLabel(m: TournamentMatchItem): string {
  if (m.bestOf && m.bestOf > 0) return `BO${m.bestOf}`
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
  size = 'sm',
}: {
  logoUrl?: string | null
  tag?: string | null
  name?: string | null
  size?: 'sm' | 'md'
}) {
  const label = (tag || name || 'TBD').slice(0, 3).toUpperCase()
  const dim = size === 'md' ? 'h-10 w-10' : 'h-6 w-6'
  return (
    <div className={`flex ${dim} shrink-0 items-center justify-center`}>
      {logoUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={logoUrl}
          alt={name || label}
          className="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-md border border-white/[0.1] bg-[#15151A] font-mono text-[9px] font-bold text-[#C4B5FD]">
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
    qualifiedTeamIds && match.teamAId && qualifiedTeamIds.has(match.teamAId)
  const bQual =
    qualifiedTeamIds && match.teamBId && qualifiedTeamIds.has(match.teamBId)

  const theme = getGameCardTheme(gameSlug)
  const roundLabel =
    match.fixture?.round || match.title || `Match ${match.matchNumber}`

  const ribbonBg = isGrandFinal
    ? 'bg-gradient-to-b from-amber-500/30 to-amber-500/10'
    : isLive
      ? 'bg-gradient-to-b from-rose-500/30 to-rose-500/10'
      : 'bg-[#171720]'
  const ribbonText = isGrandFinal
    ? 'text-amber-300'
    : isLive
      ? 'text-rose-300'
      : 'text-zinc-400'
  const ribbonLabel = isLive
    ? 'LIVE'
    : isGrandFinal
      ? 'FINAL'
      : getBestOfLabel(match)

  return (
    <button
      type="button"
      onClick={() => onSelect(match)}
      className={`group relative flex w-full cursor-pointer overflow-hidden rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 ${
        isGrandFinal
          ? 'border-amber-400/45 bg-gradient-to-br from-[#1B1710] via-[#131218] to-[#0E0E13] shadow-[0_12px_32px_-12px_rgba(245,158,11,0.3)] hover:border-amber-300/80'
          : isLive
            ? 'border-rose-500/45 bg-gradient-to-br from-[#1D1216] via-[#131218] to-[#0E0E13] shadow-[0_10px_28px_-12px_rgba(244,63,94,0.32)] hover:border-rose-400/80'
            : 'border-white/[0.09] bg-[#121218] hover:border-white/[0.24] hover:bg-[#16161E]'
      }`}
    >
      {/* Top Precision Accent Line */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
        style={{
          background: isGrandFinal
            ? 'linear-gradient(90deg, transparent, #F5C84B, transparent)'
            : isLive
              ? 'linear-gradient(90deg, transparent, #F43F5E, transparent)'
              : `linear-gradient(90deg, ${theme.accentHex}88, transparent)`,
        }}
      />

      {/* Signature Broadcast Vertical Left Ribbon */}
      <div className={`relative flex w-7 shrink-0 items-center justify-center border-r border-white/[0.07] ${ribbonBg}`}>
        {isLive && (
          <span
            aria-hidden="true"
            className="absolute top-2 h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400"
          />
        )}
        <span className={`-rotate-90 whitespace-nowrap font-mono text-[9px] font-black tracking-[0.18em] uppercase ${ribbonText}`}>
          {ribbonLabel}
        </span>
      </div>

      {/* Main Match Body */}
      <div className="min-w-0 flex-1">
        {/* Micro round label strip */}
        <div
          className={`flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-1.5 font-mono text-[9px] font-bold tracking-[0.12em] uppercase ${
            isGrandFinal
              ? 'bg-amber-400/[0.07] text-amber-300'
              : isLive
                ? 'bg-rose-500/[0.08] text-rose-300'
                : 'bg-white/[0.025] text-[#9CA3AF]'
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            {isGrandFinal && (
              <Crown className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />
            )}
            <span className="truncate">{roundLabel}</span>
          </span>
          {match.streamUrl && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[8px] text-rose-300">
              <Play className="h-2.5 w-2.5 fill-rose-400 text-rose-400" aria-label="VOD" />
            </span>
          )}
        </div>

        {/* Team A Row */}
        <div
          className={`flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2.5 transition-colors ${
            aWon
              ? isGrandFinal
                ? 'bg-gradient-to-r from-amber-400/[0.12] to-transparent'
                : 'bg-gradient-to-r from-emerald-500/[0.1] to-transparent'
              : isCompleted && bWon
                ? 'opacity-50'
                : ''
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <TeamBadge logoUrl={logoA} tag={match.teamATag} name={match.teamAName} />
            <span
              className={`truncate font-heading text-xs tracking-tight uppercase ${
                aWon ? 'font-black text-white' : 'font-bold text-zinc-200'
              }`}
            >
              {match.teamAName ?? match.fixture?.teamATbdLabel ?? 'TBD'}
            </span>
            {aQual && (
              <span className="shrink-0 rounded border border-emerald-400/35 bg-emerald-500/15 px-1 py-0.5 font-mono text-[8px] font-bold text-emerald-300">
                Q
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {aWon && (
              <CheckCircle2
                className={`h-3.5 w-3.5 ${isGrandFinal ? 'text-amber-300' : 'text-emerald-400'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 font-mono text-xs font-black tabular-nums ${
                aWon
                  ? isGrandFinal
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/[0.04] text-[#9CA3AF]'
              }`}
            >
              {isCompleted || isLive ? sA : '–'}
            </span>
          </div>
        </div>

        {/* Team B Row */}
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
            bWon
              ? isGrandFinal
                ? 'bg-gradient-to-r from-amber-400/[0.12] to-transparent'
                : 'bg-gradient-to-r from-emerald-500/[0.1] to-transparent'
              : isCompleted && aWon
                ? 'opacity-50'
                : ''
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <TeamBadge logoUrl={logoB} tag={match.teamBTag} name={match.teamBName} />
            <span
              className={`truncate font-heading text-xs tracking-tight uppercase ${
                bWon ? 'font-black text-white' : 'font-bold text-zinc-200'
              }`}
            >
              {match.teamBName ?? match.fixture?.teamBTbdLabel ?? 'TBD'}
            </span>
            {bQual && (
              <span className="shrink-0 rounded border border-emerald-400/35 bg-emerald-500/15 px-1 py-0.5 font-mono text-[8px] font-bold text-emerald-300">
                Q
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {bWon && (
              <CheckCircle2
                className={`h-3.5 w-3.5 ${isGrandFinal ? 'text-amber-300' : 'text-emerald-400'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 font-mono text-xs font-black tabular-nums ${
                bWon
                  ? isGrandFinal
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/[0.04] text-[#9CA3AF]'
              }`}
            >
              {isCompleted || isLive ? sB : '–'}
            </span>
          </div>
        </div>

        {/* Per-map score chips */}
        {match.seriesMaps.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.06] bg-[#0C0C11] px-2.5 py-1.5 font-mono text-[9px] text-[#9CA3AF]">
            {match.seriesMaps.slice(0, 5).map((mp, idx) => (
              <span
                key={idx}
                className="shrink-0 whitespace-nowrap rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5"
              >
                {mp.map}{' '}
                <strong className="text-zinc-100 tabular-nums">
                  {mp.teamA}-{mp.teamB}
                </strong>
              </span>
            ))}
          </div>
        )}
      </div>

      <span className="sr-only">{gameSlug}</span>
    </button>
  )
}

function BracketColumns({
  title,
  accent,
  icon = 'branch',
  roundColumns,
  gameSlug,
  teamLogos,
  onSelect,
}: {
  title: string
  accent: 'purple' | 'amber' | 'rose' | 'emerald'
  icon?: 'branch' | 'flame' | 'shield' | 'layers'
  roundColumns: { key: string; label: string; matches: TournamentMatchItem[] }[]
  gameSlug: string
  teamLogos: Record<string, string | null>
  onSelect: (m: TournamentMatchItem) => void
}) {
  if (roundColumns.length === 0) return null

  const badgeCls =
    accent === 'amber'
      ? 'border-amber-400/35 bg-amber-400/10 text-amber-300'
      : accent === 'rose'
        ? 'border-rose-400/35 bg-rose-500/10 text-rose-300'
        : accent === 'emerald'
          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
          : 'border-[#C4B5FD]/35 bg-[#C4B5FD]/10 text-[#C4B5FD]'

  const lineColor =
    accent === 'amber'
      ? 'bg-amber-400/40'
      : accent === 'rose'
        ? 'bg-rose-400/35'
        : accent === 'emerald'
          ? 'bg-emerald-400/35'
          : 'bg-white/[0.16]'

  const theme = getGameCardTheme(gameSlug)
  const IconEl =
    icon === 'flame'
      ? Flame
      : icon === 'shield'
        ? ShieldCheck
        : icon === 'layers'
          ? Layers
          : GitBranch

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-4 sm:p-5"
      style={{
        backgroundImage: `radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), radial-gradient(circle at 85% 15%, ${theme.washRgba}, transparent 55%)`,
        backgroundSize: '20px 20px, 100% 100%',
      }}
    >
      <div className="mb-4 flex items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.14em] uppercase ${badgeCls}`}
        >
          <IconEl className="h-3.5 w-3.5" aria-hidden="true" />
          {title}
        </span>
        <div className="h-px flex-1 bg-white/[0.08]" />
        <span className="hidden font-mono text-[9px] font-bold tracking-[0.14em] text-[#71717A] uppercase sm:inline">
          {roundColumns.length} {roundColumns.length === 1 ? 'Round' : 'Rounds'}
        </span>
      </div>

      {/* Horizontal scrollable broadcast bracket tree with crisp connector rails */}
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-2">
        <div className="flex min-w-max items-stretch gap-0">
          {roundColumns.map((col, colIdx) => {
            const isLast = colIdx === roundColumns.length - 1
            const hasPairMerge =
              !isLast &&
              col.matches.length >= 2 &&
              roundColumns[colIdx + 1]!.matches.length ===
                Math.ceil(col.matches.length / 2)
            const isFinalCol = col.matches.some((m) => inferSide(m) === 'grand_final')

            return (
              <div key={col.key} className="flex items-stretch">
                {/* Round column */}
                <div className="flex w-[262px] flex-col sm:w-[286px]">
                  <div
                    className={`mb-3.5 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${
                      isFinalCol
                        ? 'border-amber-400/35 bg-gradient-to-r from-amber-400/[0.12] to-transparent text-amber-300'
                        : 'border-white/[0.09] bg-[#14141B] text-zinc-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-heading text-[11px] font-black tracking-wider uppercase">
                      {isFinalCol && (
                        <Trophy
                          className="h-3.5 w-3.5 text-amber-300"
                          aria-hidden="true"
                        />
                      )}
                      {col.label}
                    </span>
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#9CA3AF] tabular-nums">
                      {col.matches.length}M
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-around gap-4 py-1">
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

                {/* Crisp connector rails between adjacent rounds */}
                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="flex w-8 shrink-0 flex-col pt-10 sm:w-10"
                  >
                    {hasPairMerge
                      ? Array.from({
                          length: roundColumns[colIdx + 1]!.matches.length,
                        }).map((_, pairIdx) => (
                          <div
                            key={pairIdx}
                            className="relative flex flex-1 items-center"
                          >
                            <div
                              className={`absolute left-0 top-1/4 h-[1.5px] w-1/2 ${lineColor}`}
                            />
                            <div
                              className={`absolute bottom-1/4 left-0 h-[1.5px] w-1/2 ${lineColor}`}
                            />
                            <div
                              className={`absolute left-1/2 top-1/4 bottom-1/4 w-[1.5px] ${lineColor}`}
                            />
                            <div
                              className={`absolute right-0 top-1/2 h-[1.5px] w-1/2 ${lineColor}`}
                            />
                          </div>
                        ))
                      : col.matches.map((_, mIdx) => (
                          <div
                            key={mIdx}
                            className="relative flex flex-1 items-center"
                          >
                            <div className={`h-[1.5px] w-full ${lineColor}`} />
                          </div>
                        ))}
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
    const metadata = normalizeBracketMetadata({
      title: m.title,
      stageName: m.stageName,
      stageType: m.stageType,
      round: m.fixture?.round,
      bracketSide: m.fixture?.bracketSide,
      roundOrder: m.fixture?.roundOrder,
      slotOrder: m.fixture?.slotOrder,
    })
    const label = metadata.round
    const order = metadata.roundOrder
    const key = `${order}::${label.toLowerCase()}`
    if (!map.has(key)) map.set(key, { order, label, matches: [] })
    map.get(key)!.matches.push(m)
  }
  return [...map.entries()]
    .sort((a, b) => a[1].order - b[1].order || a[1].label.localeCompare(b[1].label))
    .map(([key, v]) => ({
      key,
      label: v.label,
      matches: v.matches
        .map((match) => ({
          match,
          slotOrder:
            normalizeBracketMetadata({
              title: match.title,
              stageName: match.stageName,
              stageType: match.stageType,
              round: match.fixture?.round,
              slotOrder: match.fixture?.slotOrder,
            }).slotOrder ?? Math.max(0, match.matchNumber - 1),
        }))
        .sort(
          (a, b) =>
            a.slotOrder - b.slotOrder ||
            a.match.matchNumber - b.match.matchNumber
        )
        .map(({ match }) => match),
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

  const upperPlusGf = isDoubleElim ? [...upperCols, ...gfCols] : []
  const singlePlusGf = !isDoubleElim ? [...singleCols, ...gfCols] : []

  const completedCount = matches.filter(
    (m) => m.status.toLowerCase() === 'completed'
  ).length
  const liveCount = matches.filter(
    (m) => m.status.toLowerCase() === 'live'
  ).length

  const maxKills = Math.max(1, ...playerStats.map((p) => p.elims))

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
      {/* Matte Champion Showcase Banner */}
      {classified.champion?.name && (
        <div className="flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] border-t-amber-400 bg-[#111115] p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 p-2">
              {classified.champion.logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={classified.champion.logo}
                  alt={classified.champion.name}
                  className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                />
              ) : (
                <Trophy className="h-7 w-7 text-amber-300" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                Tournament Champion
              </p>
              <p className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                {classified.champion.slug ? (
                  <Link
                    href={teamProfileHref(gameSlug, classified.champion.slug)}
                    className="transition hover:text-amber-200 hover:underline"
                  >
                    {classified.champion.name}
                  </Link>
                ) : (
                  classified.champion.name
                )}
              </p>
              {classified.champion.opponent && (
                <p className="mt-0.5 text-xs text-[#9CA3AF]">
                  Defeated <span className="font-semibold text-zinc-200">{classified.champion.opponent}</span>{' '}
                  <span className="font-mono font-bold text-amber-300 tabular-nums">
                    {classified.champion.score}
                  </span>{' '}
                  in the Grand Final
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-2.5 font-mono text-xs">
            <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-center">
              <p className="text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                Series
              </p>
              <p className="mt-0.5 font-black text-white tabular-nums">
                {completedCount}/{matches.length}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 text-center">
              <p className="text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                Format
              </p>
              <p className="mt-0.5 font-black text-[#C4B5FD]">
                {isDoubleElim ? 'Double Elim' : 'Bracket'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header + Section Switcher */}
      <section aria-label="Tournament fixture bracket" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              Fixtures &amp; Brackets
            </p>
            <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
              Tournament Bracket
            </h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              Click any series to view scores, maps, and VODs · Format:{' '}
              <Term term="BO1 / BO3 / BO5 / BO7">BO1–BO5</Term>
              {liveCount > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 font-mono font-bold text-emerald-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {liveCount} Live
                </span>
              )}
            </p>
          </div>
          {tabs.length > 2 && (
            <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111115] p-1">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider uppercase transition ${
                    filter === tab.key
                      ? 'bg-white text-[#07060B]'
                      : 'text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* PLAY-IN */}
        {(filter === 'all' || filter === 'play_in') && playInCols.length > 0 && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-4 sm:p-5">
            <BracketColumns
              title="Play-In Stage"
              accent="emerald"
              icon="layers"
              roundColumns={playInCols}
              gameSlug={gameSlug}
              teamLogos={teamLogos}
              onSelect={setSelectedMatch}
            />
          </div>
        )}

        {/* PLAYOFFS BRACKET TREE */}
        {(filter === 'all' || filter === 'playoffs') && classified.hasPlayoffs && (
          <div className="space-y-6 rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-4 sm:p-6">
            {isDoubleElim ? (
              <>
                <BracketColumns
                  title="Upper Bracket & Grand Final"
                  accent="purple"
                  icon="branch"
                  roundColumns={upperPlusGf}
                  gameSlug={gameSlug}
                  teamLogos={teamLogos}
                  onSelect={setSelectedMatch}
                />
                {lowerCols.length > 0 && (
                  <div className="border-t border-white/[0.07] pt-6">
                    <BracketColumns
                      title="Lower Bracket"
                      accent="rose"
                      icon="flame"
                      roundColumns={lowerCols}
                      gameSlug={gameSlug}
                      teamLogos={teamLogos}
                      onSelect={setSelectedMatch}
                    />
                  </div>
                )}
              </>
            ) : (
              <BracketColumns
                title="Playoffs Knockout Bracket"
                accent="purple"
                icon="branch"
                roundColumns={singlePlusGf}
                gameSlug={gameSlug}
                teamLogos={teamLogos}
                onSelect={setSelectedMatch}
              />
            )}
            {classified.thirdPlace.length > 0 && (
              <div className="max-w-[280px] space-y-2.5 border-t border-white/[0.07] pt-5">
                <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#9CA3AF] uppercase">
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
        {(filter === 'all' || filter === 'swiss') && swissCols.length > 0 && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-4 sm:p-5">
            <BracketColumns
              title="Swiss Stage"
              accent="emerald"
              icon="layers"
              roundColumns={swissCols}
              gameSlug={gameSlug}
              teamLogos={teamLogos}
              onSelect={setSelectedMatch}
            />
          </div>
        )}

        {/* GROUP STAGE / GSL MINI-TREES */}
        {(filter === 'all' || filter === 'groups') && classified.hasGroups && (
          <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Group Stage
              </span>
              <div className="h-px flex-1 bg-white/[0.08]" />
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
                      className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]"
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
                        <h3 className="font-heading text-xs font-black tracking-wider text-white uppercase">
                          {gKey === 'ALL' ? 'Group Matches' : `Group ${gKey}`}
                        </h3>
                        <span className="font-mono text-[10px] font-bold text-[#9CA3AF] tabular-nums uppercase">
                          {gMatches.length} {gMatches.length === 1 ? 'Series' : 'Series'}
                        </span>
                      </div>
                      <div className="p-3.5 sm:p-4">
                        {isGsl ? (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            {gRounds.map((col) => (
                              <div key={col.key} className="space-y-2">
                                <p className="rounded-md border border-white/[0.07] bg-[#15151A] px-2 py-1 text-center font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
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
                    </div>
                  )
                })}
            </div>
          </div>
        )}
      </section>

      {/* TOP PERFORMERS TABLE */}
      {playerStats.length > 0 && (
        <section aria-label="Tournament top performers" className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                Individual Leaderboard
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase">
                Top Performers ({playerStats.length})
              </h2>
            </div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#15151A] font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <tr>
                  <th className="w-12 px-4 py-3">#</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">Maps</th>
                  <th className="px-4 py-3 text-right">Kills</th>
                  <th className="px-4 py-3 text-right">Assists</th>
                  <th className="px-4 py-3 text-right">Damage</th>
                  <th className="px-4 py-3 text-right">MVP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {playerStats.slice(0, 20).map((p, idx) => {
                  const pct = Math.max(4, Math.round((p.elims / maxKills) * 100))
                  return (
                    <tr key={p.playerId} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-2.5 font-mono text-xs font-bold tabular-nums text-[#9CA3AF]">
                        #{idx + 1}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          href={playerProfileHref(gameSlug, p.playerSlug)}
                          className="flex items-center gap-3 font-heading font-bold text-white transition hover:text-[#C4B5FD]"
                        >
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/[0.1] bg-[#15151A]">
                            <Media
                              src={p.playerPhotoUrl}
                              alt={p.playerIgn}
                              fallbackText={p.playerIgn}
                              className="h-full w-full"
                              imgClassName="h-full w-full object-cover object-top"
                              rounded="none"
                            />
                          </div>
                          <span className="truncate">{p.playerIgn}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#9CA3AF] uppercase">
                        {p.teamTag || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                        {p.matchesPlayed}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="ml-auto flex max-w-[100px] items-center justify-end gap-2">
                          <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                            <div
                              className="h-full rounded-full bg-[#C4B5FD]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-sm font-bold tabular-nums text-white">
                            {p.elims}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#D4D4D8]">
                        {p.assists}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#9CA3AF]">
                        {p.damage > 0 ? Math.round(p.damage).toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {p.mvps > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            <Trophy className="h-3 w-3" aria-hidden="true" /> MVP
                          </span>
                        ) : (
                          <span className="text-white/25">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MATTE MATCH DETAILS MODAL */}
      {selectedMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMatch(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111115] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-5 py-3.5">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#C4B5FD] uppercase">
                  {[
                    selectedMatch.stageName,
                    selectedMatch.fixture?.round || selectedMatch.title,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusPill status={selectedMatch.status} />
                  <span className="font-mono text-[10px] font-bold text-[#9CA3AF]">
                    {getBestOfLabel(selectedMatch)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0B0B10] text-[#9CA3AF] transition hover:border-white/[0.2] hover:text-white"
                aria-label="Close match details"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Scoreboard */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  <TeamBadge
                    size="md"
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
                      className="font-heading text-sm font-black text-white uppercase hover:text-[#C4B5FD] hover:underline"
                    >
                      {selectedMatch.teamAName}
                    </Link>
                  ) : (
                    <span className="font-heading text-sm font-black text-white uppercase">
                      {selectedMatch.teamAName ?? 'TBD'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-[#0B0B10] px-4 py-2 font-mono text-2xl font-black tabular-nums">
                  <span>{selectedMatch.teamAScore ?? 0}</span>
                  <span className="text-xs text-[#9CA3AF]">:</span>
                  <span>{selectedMatch.teamBScore ?? 0}</span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  <TeamBadge
                    size="md"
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
                      className="font-heading text-sm font-black text-white uppercase hover:text-[#C4B5FD] hover:underline"
                    >
                      {selectedMatch.teamBName}
                    </Link>
                  ) : (
                    <span className="font-heading text-sm font-black text-white uppercase">
                      {selectedMatch.teamBName ?? 'TBD'}
                    </span>
                  )}
                </div>
              </div>

              {/* Per-map breakdown */}
              {selectedMatch.seriesMaps.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#9CA3AF] uppercase">
                    Map Breakdown
                  </p>
                  <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B10]">
                    {selectedMatch.seriesMaps.map((sm, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-4 py-2.5 text-sm"
                      >
                        <span className="font-mono text-xs text-[#9CA3AF]">
                          Map {idx + 1} ·{' '}
                          <strong className="font-sans text-white">
                            {sm.map}
                          </strong>
                        </span>
                        <span className="font-mono text-xs font-black tabular-nums text-[#C4B5FD]">
                          {sm.teamA} – {sm.teamB}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-white/[0.08] bg-[#0B0B10] px-4 py-3 text-center text-xs text-[#9CA3AF]">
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
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Watch VOD
                  </a>
                )}
                {selectedMatch.fixture?.matchUrl && (
                  <a
                    href={selectedMatch.fixture.matchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2.5 text-xs font-bold text-white transition hover:border-white/[0.22]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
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
