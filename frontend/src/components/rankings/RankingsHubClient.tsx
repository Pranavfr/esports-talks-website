'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Award,
  Crown,
  Edit3,
  Search,
  Shield,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { RankDelta } from '@/components/ui/RankDelta'

export interface RankingEntryItem {
  id: string
  rank: number
  previousRank: number | null
  name: string
  tag?: string | null
  logoUrl?: string | null
  points: number
  href: string
}

export interface RankingGameTab {
  slug: string
  name: string
  logoUrl?: string | null
}

interface RankingsHubClientProps {
  gameSlug: string
  gameName: string
  updatedOn: string
  board: 'teams' | 'players'
  teamRows: RankingEntryItem[]
  playerRows: RankingEntryItem[]
  games?: RankingGameTab[]
  showGameSwitcher?: boolean
}

const PODIUM_STYLES = [
  {
    border: 'border-amber-400/45',
    bg: 'from-amber-500/20 via-[#0B0814]/85 to-[#0B0B10]/95',
    badge: 'bg-amber-400 text-[#190D33]',
    label: '#1 LEADER',
  },
  {
    border: 'border-slate-300/35',
    bg: 'from-slate-300/15 via-[#0B0814]/85 to-[#0B0B10]/95',
    badge: 'bg-slate-200 text-[#190D33]',
    label: '#2 CONTENDER',
  },
  {
    border: 'border-orange-400/35',
    bg: 'from-orange-500/15 via-[#0B0814]/85 to-[#0B0B10]/95',
    badge: 'bg-orange-300 text-[#190D33]',
    label: '#3 CHALLENGER',
  },
] as const

export function RankingsHubClient({
  gameSlug,
  gameName,
  updatedOn,
  board,
  teamRows,
  playerRows,
  games = [],
  showGameSwitcher = false,
}: RankingsHubClientProps) {
  const [query, setQuery] = useState('')
  const [activeBoard, setActiveBoard] = useState<'teams' | 'players'>(board)
  const [visibleCount, setVisibleCount] = useState(30)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setActiveBoard(board)
    setVisibleCount(30)
  }, [board, gameSlug])

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type')
    if (t === 'players') setActiveBoard('players')
  }, [])

  const activeRows = activeBoard === 'players' ? playerRows : teamRows

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return activeRows
    return activeRows.filter((r) => {
      const hay = `${r.name} ${r.tag ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [activeRows, query])

  const podium = !query.trim() && filtered.length >= 3 ? filtered.slice(0, 3) : []
  const isSearching = query.trim().length > 0
  const visibleRows = isSearching ? filtered : filtered.slice(0, visibleCount)
  const hasMoreRows = !isSearching && visibleRows.length < filtered.length

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMoreRows) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(filtered.length, c + 30))
        }
      },
      { rootMargin: '320px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [hasMoreRows, filtered.length])
  const baseHref = showGameSwitcher ? '/rankings' : `/${gameSlug}/rankings`
  const buildBoardHref = (targetBoard: 'teams' | 'players') => {
    const p = new URLSearchParams()
    if (showGameSwitcher) p.set('game', gameSlug)
    if (targetBoard === 'players') p.set('type', 'players')
    const qs = p.toString()
    return qs ? `${baseHref}?${qs}` : baseHref
  }

  return (
    <div className="space-y-6">
      {/* HERO */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              {showGameSwitcher ? 'Global Power Index' : `${gameName} Power Index`}
            </span>
            <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {gameName} Power Rankings
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/70">
              Official standings based on recent tournament placements and snapshot movement. Updated {updatedOn}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showGameSwitcher && (
              <Link
                href="/rankings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-white transition hover:border-white/30 hover:bg-white/10"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                All Games
              </Link>
            )}
            <Link
              href="/submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4B5FD]/30 bg-[#15151A] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5B2FA3]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Suggest Missing Data
            </Link>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-2">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Teams
              </p>
              <p className="font-heading text-lg font-extrabold text-white">
                {teamRows.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-2">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Players
              </p>
              <p className="font-heading text-lg font-extrabold text-[#C4A8FF]">
                {playerRows.length}
              </p>
            </div>
          </div>
        </div>

        {/* GAME SWITCHER */}
        {showGameSwitcher && games.length > 0 && (
          <div className="no-scrollbar relative mt-5 flex items-center gap-2 overflow-x-auto border-t border-white/10 pt-4 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {games.map((g) => {
              const active = g.slug === gameSlug
              const href =
                activeBoard === 'players'
                  ? `/rankings?game=${g.slug}&type=players`
                  : `/rankings?game=${g.slug}`
              return (
                <Link
                  key={g.slug}
                  href={href}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                      : 'border-white/[0.08] bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {g.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={g.logoUrl}
                      alt=""
                      className="h-4 w-4 rounded-xs object-contain"
                    />
                  )}
                  {g.name}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {/* BOARD TOGGLE & SEARCH */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Link
            href={buildBoardHref('teams')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-5 py-1.5 text-xs font-bold transition ${
              activeBoard === 'teams'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                : 'border-white/[0.08] bg-white/[0.05] text-white/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Teams
          </Link>
          <Link
            href={buildBoardHref('players')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-5 py-1.5 text-xs font-bold transition ${
              activeBoard === 'players'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                : 'border-white/[0.08] bg-white/[0.05] text-white/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Players
          </Link>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ranked ${activeBoard}...`}
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.05] py-2 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* TOP 3 PODIUM */}
      {podium.length === 3 && (
        <section aria-label="Top 3 rankings" className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {podium.map((entry, idx) => {
            const style = PODIUM_STYLES[idx]
            return (
              <Link
                key={entry.id}
                href={entry.href}
                className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-5 text-white shadow-xl transition hover:-translate-y-0.5 hover:border-[#A855F7] ${style.border} ${style.bg}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wider uppercase ${style.badge}`}
                  >
                    {idx === 0 ? (
                      <Crown className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Award className="h-3 w-3" aria-hidden="true" />
                    )}
                    {style.label}
                  </span>
                  <RankDelta rank={entry.rank} previousRank={entry.previousRank} />
                </div>

                <div className="mt-4 flex items-center gap-3.5">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926] p-1.5">
                    <Media
                      src={entry.logoUrl}
                      alt={entry.name}
                      fallbackText={entry.tag || entry.name}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-contain"
                      rounded="none"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-heading text-lg font-extrabold text-white transition group-hover:text-[#C4A8FF]">
                      {entry.name}
                    </h2>
                    {entry.tag && (
                      <p className="font-mono text-xs font-semibold text-white/55 uppercase">
                        [{entry.tag}]
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-mono text-[11px] font-semibold text-white/55 uppercase">
                    Power Points
                  </span>
                  <span className="font-mono text-lg font-extrabold tabular-nums text-emerald-300">
                    {entry.points}
                  </span>
                </div>
              </Link>
            )
          })}
        </section>
      )}

      {/* FULL LEADERBOARD TABLE */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-10 text-center text-white">
          <TrendingUp className="mx-auto h-9 w-9 text-[#C4A8FF]/70" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-extrabold text-white">
            {activeRows.length === 0
              ? `No ${activeBoard} rankings published for ${gameName} yet`
              : `No ${activeBoard} match "${query}"`}
          </h2>
          <p className="mt-1 text-sm text-white/65">
            {activeRows.length === 0
              ? 'Rankings will appear once a snapshot is published in the CMS.'
              : 'Try a different name or clear the search filter.'}
          </p>
          {activeRows.length === 0 ? (
            <Link
              href={`/${gameSlug}/${activeBoard === 'players' ? 'players' : 'teams'}`}
              className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              Browse {gameName} {activeBoard}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-xl">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              <tr>
                <th className="px-4 py-3.5 sm:px-5">Rank</th>
                <th className="px-4 py-3.5 sm:px-5">
                  {activeBoard === 'players' ? 'Player' : 'Team'}
                </th>
                <th className="px-4 py-3.5 text-right sm:px-5">Points</th>
                <th className="px-4 py-3.5 text-right sm:px-5">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visibleRows.map((r) => (
                <tr key={r.id} className="transition hover:bg-white/[0.04]">
                  <td className="px-4 py-3.5 font-mono font-extrabold tabular-nums sm:px-5">
                    <span
                      className={`inline-flex h-7 min-w-8 items-center justify-center rounded-lg px-2 text-xs ${
                        r.rank === 1
                          ? 'bg-amber-400 text-[#190D33]'
                          : r.rank === 2
                            ? 'bg-slate-200 text-[#190D33]'
                            : r.rank === 3
                              ? 'bg-orange-300 text-[#190D33]'
                              : 'border border-white/10 bg-white/[0.04] text-white/75'
                      }`}
                    >
                      #{r.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <Link
                      href={r.href}
                      className="group flex items-center gap-3 font-heading font-bold text-white"
                    >
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#120926] p-1">
                        <Media
                          src={r.logoUrl}
                          alt={r.name}
                          fallbackText={r.tag || r.name}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="truncate transition group-hover:text-[#C4A8FF]">
                          {r.name}
                        </span>
                        {r.tag && (
                          <span className="ml-2 font-mono text-[11px] font-semibold text-white/45 uppercase">
                            [{r.tag}]
                          </span>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-extrabold tabular-nums text-emerald-300 sm:px-5">
                    {r.points}
                  </td>
                  <td className="px-4 py-3.5 text-right sm:px-5">
                    <RankDelta rank={r.rank} previousRank={r.previousRank} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {hasMoreRows && (
            <div ref={sentinelRef} className="flex items-center justify-center border-t border-white/[0.08] py-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 30)}
                className="rounded-lg border border-white/[0.12] bg-[#15151A] px-4 py-1.5 font-mono text-[11px] font-semibold text-[#C4B5FD] transition hover:border-[#8E5CF6] hover:text-white"
              >
                Loading more rankings… ({filtered.length - visibleRows.length} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
