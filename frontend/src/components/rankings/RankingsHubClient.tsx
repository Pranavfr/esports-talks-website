'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  ChevronDown,
  Crown,
  Edit3,
  Search,
  Shield,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Media } from '@/components/ui/Media'
import { RankDelta } from '@/components/ui/RankDelta'
import { getGameCardTheme } from '@/lib/game-theme'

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
    border: 'border-[#F5C84B]/45 hover:border-[#F5C84B]/80',
    rail: 'from-transparent via-[#F5C84B] to-transparent',
    bg: 'from-[#F5C84B]/[0.14] via-[#0D0D12] to-[#0B0B10]',
    badge: 'bg-[#F5C84B] text-[#07060B]',
    points: 'text-[#F5C84B]',
    bar: 'bg-[#F5C84B]',
    label: '#1 LEADER',
  },
  {
    border: 'border-zinc-300/30 hover:border-zinc-200/60',
    rail: 'from-transparent via-zinc-300 to-transparent',
    bg: 'from-zinc-300/[0.1] via-[#0D0D12] to-[#0B0B10]',
    badge: 'bg-zinc-200 text-[#07060B]',
    points: 'text-zinc-100',
    bar: 'bg-zinc-300',
    label: '#2 CONTENDER',
  },
  {
    border: 'border-orange-400/30 hover:border-orange-300/60',
    rail: 'from-transparent via-orange-400 to-transparent',
    bg: 'from-orange-500/[0.1] via-[#0D0D12] to-[#0B0B10]',
    badge: 'bg-orange-400 text-[#07060B]',
    points: 'text-orange-300',
    bar: 'bg-orange-400',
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
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [activeBoard, setActiveBoard] = useState<'teams' | 'players'>(board)
  const [visibleCount, setVisibleCount] = useState(30)
  const [onlyFollowed, setOnlyFollowed] = useState(false)
  const [followedIds, setFollowedIds] = useState<string[]>([])
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const theme = getGameCardTheme(gameSlug)
  const activeGameTab = useMemo(
    () => games.find((g) => g.slug === gameSlug) ?? null,
    [games, gameSlug]
  )
  const storageKey = `et_rank_favs_${gameSlug}_${activeBoard}`

  useEffect(() => {
    setActiveBoard(board)
    setVisibleCount(30)
  }, [board, gameSlug])

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type')
    if (t === 'players') setActiveBoard('players')
  }, [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey)
      const parsed = raw ? JSON.parse(raw) : []
      setFollowedIds(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [])
    } catch {
      setFollowedIds([])
    }
  }, [storageKey])

  const toggleFollow = (id: string) => {
    setFollowedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }

  const activeRows = activeBoard === 'players' ? playerRows : teamRows
  const followedSet = useMemo(() => new Set(followedIds), [followedIds])
  const maxPoints = useMemo(
    () => Math.max(1, ...activeRows.map((r) => r.points)),
    [activeRows]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return activeRows.filter((r) => {
      if (onlyFollowed && !followedSet.has(r.id)) return false
      if (q) {
        const hay = `${r.name} ${r.tag ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [activeRows, query, onlyFollowed, followedSet])

  const showPodium = !query.trim() && !onlyFollowed && filtered.length >= 3
  const podium = showPodium ? filtered.slice(0, 3) : []
  const isSearching = query.trim().length > 0 || onlyFollowed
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
    <div className="space-y-5">
      {/* GAME-PERSONALIZED POWER INDEX HERO */}
      <header
        className={`relative overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] bg-[#0B0B10] text-white ${theme.topRailClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.backdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(100deg, rgba(11,11,16,0.97) 0%, rgba(11,11,16,0.86) 55%, ${theme.washRgba} 100%)`,
          }}
        />

        <div className="relative z-10 p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-4">
              {activeGameTab?.logoUrl && (
                <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/[0.12] bg-black/55 p-2 backdrop-blur-sm sm:flex sm:h-16 sm:w-16">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeGameTab.logoUrl}
                    alt={gameName}
                    className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                  />
                </div>
              )}
              <div>
                <p className={`flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Power Index · Updated {updatedOn}
                </p>
                <h1 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
                  {gameName} Power Rankings
                </h1>
                <p className="mt-1.5 max-w-2xl text-xs text-[#9CA3AF] sm:text-sm">
                  Official {activeBoard === 'players' ? 'player' : 'team'} standings ranked by verified placements and snapshot movement. Star your favorites to track them across updates.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-xl border border-white/[0.09] bg-black/55 px-3.5 py-2 backdrop-blur-sm">
                <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                  Teams
                </p>
                <p className="font-mono text-lg font-black text-white tabular-nums">
                  {teamRows.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.09] bg-black/55 px-3.5 py-2 backdrop-blur-sm">
                <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                  Players
                </p>
                <p className={`font-mono text-lg font-black tabular-nums ${theme.textClass}`}>
                  {playerRows.length}
                </p>
              </div>
              <Link
                href="/submit"
                className="inline-flex h-[54px] items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#15151A]/90 px-3.5 font-mono text-[10px] font-bold text-zinc-200 uppercase transition hover:border-white/25 hover:text-white"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                <span className="hidden sm:inline">Suggest Data</span>
              </Link>
            </div>
          </div>

          {/* Bundled Game Switcher Controls (No 150-logo wall!) */}
          {showGameSwitcher && games.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/[0.09] pt-4">
              <Link
                href="/rankings"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-black/55 px-3.5 font-mono text-[11px] font-bold text-zinc-200 uppercase transition hover:border-white/25 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                All Games
              </Link>

              <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
                <select
                  value={gameSlug}
                  aria-label="Switch ranked game"
                  onChange={(e) => {
                    const nextSlug = e.target.value
                    const nextHref =
                      activeBoard === 'players'
                        ? `/rankings?game=${encodeURIComponent(nextSlug)}&type=players`
                        : `/rankings?game=${encodeURIComponent(nextSlug)}`
                    router.push(nextHref)
                  }}
                  className="h-10 w-full appearance-none rounded-xl border border-white/[0.14] bg-[#15151A] pr-9 pl-3.5 font-mono text-xs font-bold text-white uppercase focus:border-[#C4B5FD]/60 focus:outline-none"
                >
                  {games.map((g) => (
                    <option key={g.slug} value={g.slug} className="bg-[#111115] text-white">
                      {g.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                  aria-hidden="true"
                />
              </div>

              <span className="font-mono text-[10px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
                {games.length} Games Available
              </span>
            </div>
          )}
        </div>
      </header>

      {/* BOARD TOGGLE, PERSONALIZATION FILTER & SEARCH */}
      <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildBoardHref('teams')}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 font-mono text-[11px] font-bold uppercase transition ${
              activeBoard === 'teams'
                ? 'border-white/30 bg-white text-[#07060B]'
                : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Teams ({teamRows.length})
          </Link>
          <Link
            href={buildBoardHref('players')}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 font-mono text-[11px] font-bold uppercase transition ${
              activeBoard === 'players'
                ? 'border-white/30 bg-white text-[#07060B]'
                : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Players ({playerRows.length})
          </Link>

          <button
            type="button"
            onClick={() => setOnlyFollowed((v) => !v)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 font-mono text-[11px] font-bold uppercase transition ${
              onlyFollowed
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-amber-400/35 hover:text-amber-200'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${onlyFollowed ? 'fill-amber-300 text-amber-300' : ''}`}
              aria-hidden="true"
            />
            Following ({followedIds.length})
          </button>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ranked ${activeBoard}...`}
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-9 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {/* WIDE TOP 3 PODIUM CARDS */}
      {podium.length === 3 && (
        <section aria-label="Top 3 rankings" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {podium.map((entry, idx) => {
            const style = PODIUM_STYLES[idx]
            const isPlayer = activeBoard === 'players'
            const isFav = followedSet.has(entry.id)
            const sharePct = Math.max(8, Math.round((entry.points / maxPoints) * 100))

            return (
              <div
                key={entry.id}
                className={`group relative flex min-h-[188px] overflow-hidden rounded-2xl border bg-gradient-to-br text-white transition-all duration-300 hover:-translate-y-0.5 ${style.border} ${style.bg}`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r ${style.rail}`}
                />

                {/* Subtle watermark for teams */}
                {!isPlayer && entry.logoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={entry.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 object-contain opacity-[0.06] transition duration-500 group-hover:opacity-[0.12]"
                  />
                )}

                {/* Left Visual Stage */}
                <Link
                  href={entry.href}
                  aria-label={entry.name}
                  className={`relative z-10 flex shrink-0 items-center justify-center overflow-hidden ${
                    isPlayer ? 'w-[126px] sm:w-[144px]' : 'w-[112px] p-4 sm:w-[124px]'
                  }`}
                >
                  <Media
                    src={entry.logoUrl}
                    alt={entry.name}
                    fallbackText={entry.tag || entry.name}
                    className="h-full w-full"
                    imgClassName={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${
                      isPlayer ? 'object-cover object-top' : 'object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]'
                    }`}
                    rounded="none"
                  />
                  {isPlayer && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0D0D12] to-transparent"
                    />
                  )}
                </Link>

                {/* Right Content Pane */}
                <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[9px] font-black tracking-wider uppercase ${style.badge}`}
                      >
                        {idx === 0 ? (
                          <Crown className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Award className="h-3 w-3" aria-hidden="true" />
                        )}
                        {style.label}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <RankDelta rank={entry.rank} previousRank={entry.previousRank} />
                        <button
                          type="button"
                          onClick={() => toggleFollow(entry.id)}
                          aria-label={isFav ? `Unfollow ${entry.name}` : `Follow ${entry.name}`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                            isFav
                              ? 'border-amber-400/45 bg-amber-400/15 text-amber-300'
                              : 'border-white/[0.1] bg-[#15151A] text-zinc-400 hover:border-amber-400/35 hover:text-amber-200'
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-300' : ''}`} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <Link href={entry.href} className="mt-3 block min-w-0">
                      <h2 className="truncate font-heading text-xl font-black tracking-tight text-white uppercase transition group-hover:text-amber-100 sm:text-2xl">
                        {entry.name}
                      </h2>
                      {entry.tag && (
                        <p className={`mt-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                          {entry.tag}
                        </p>
                      )}
                    </Link>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3">
                    <div className="flex items-end justify-between gap-2">
                      <span className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                        Power Rating
                      </span>
                      <span className={`font-mono text-xl font-black tabular-nums ${style.points}`}>
                        {entry.points.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full ${style.bar}`}
                        style={{ width: `${sharePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* WIDE RANKING CARDS LIST */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
          <TrendingUp className="mx-auto h-9 w-9 text-[#9CA3AF]/60" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
            {onlyFollowed
              ? `No followed ${activeBoard} yet`
              : activeRows.length === 0
                ? `No ${activeBoard} rankings published for ${gameName} yet`
                : `No ${activeBoard} match "${query}"`}
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {onlyFollowed
              ? `Star any ${activeBoard === 'players' ? 'player' : 'team'} to pin them to your watchlist.`
              : activeRows.length === 0
                ? 'Rankings will appear once a snapshot is published in the CMS.'
                : 'Try a different name or clear your search filter.'}
          </p>
          {onlyFollowed ? (
            <button
              type="button"
              onClick={() => setOnlyFollowed(false)}
              className="mt-4 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/25"
            >
              Show All Rankings
            </button>
          ) : activeRows.length === 0 ? (
            <Link
              href={`/${gameSlug}/${activeBoard === 'players' ? 'players' : 'teams'}`}
              className="mt-4 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/25"
            >
              Browse {gameName} {activeBoard}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/25"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleRows.map((r) => {
            const isPlayer = activeBoard === 'players'
            const isFav = followedSet.has(r.id)
            const sharePct = Math.max(4, Math.round((r.points / maxPoints) * 100))

            return (
              <div
                key={r.id}
                className={`group flex min-h-[76px] items-center justify-between gap-3 overflow-hidden rounded-2xl border bg-[#111115] pr-3 text-white transition duration-200 hover:bg-[#16161E] sm:gap-4 sm:pr-5 ${
                  r.rank === 1
                    ? 'border-[#F5C84B]/35'
                    : r.rank === 2
                      ? 'border-zinc-300/25'
                      : r.rank === 3
                        ? 'border-orange-400/25'
                        : isFav
                          ? 'border-amber-400/35'
                          : 'border-white/[0.08] hover:border-white/[0.2]'
                }`}
              >
                {/* Rank Column + Visual */}
                <Link
                  href={r.href}
                  className="flex min-w-0 flex-1 items-center gap-3 self-stretch sm:gap-4"
                >
                  <div className="flex w-12 shrink-0 items-center justify-center self-stretch border-r border-white/[0.06] bg-[#0B0B10] sm:w-16">
                    <span
                      className={`font-mono text-sm font-black tabular-nums sm:text-base ${
                        r.rank === 1
                          ? 'text-[#F5C84B]'
                          : r.rank === 2
                            ? 'text-zinc-200'
                            : r.rank === 3
                              ? 'text-orange-300'
                              : 'text-zinc-400'
                      }`}
                    >
                      #{r.rank}
                    </span>
                  </div>

                  {/* Frameless Larger Portrait / Crisp Emblem */}
                  <div
                    className={`relative shrink-0 overflow-hidden self-stretch flex items-center justify-center ${
                      isPlayer ? 'w-14 sm:w-[70px]' : 'w-12 py-2 sm:w-14'
                    }`}
                  >
                    <Media
                      src={r.logoUrl}
                      alt={r.name}
                      fallbackText={r.tag || r.name}
                      className="h-full w-full"
                      imgClassName={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
                        isPlayer
                          ? 'object-cover object-top'
                          : 'object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]'
                      }`}
                      rounded="none"
                    />
                  </div>

                  {/* Name + Tag + Relative Power Bar */}
                  <div className="min-w-0 flex-1 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-heading text-sm font-black tracking-tight text-white uppercase transition group-hover:text-amber-100 sm:text-base">
                        {r.name}
                      </span>
                      {r.tag && (
                        <span className="hidden rounded-md border border-white/[0.08] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#9CA3AF] uppercase sm:inline-flex">
                          {r.tag}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 hidden max-w-xs items-center gap-2 sm:flex">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${sharePct}%`,
                            backgroundColor:
                              r.rank === 1 ? '#F5C84B' : theme.accentHex,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[9px] font-semibold text-[#71717A] tabular-nums">
                        {sharePct}%
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Right Metrics & Favorite Toggle */}
                <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
                  <div className="hidden sm:block">
                    <RankDelta rank={r.rank} previousRank={r.previousRank} />
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-mono text-sm font-black tabular-nums sm:text-base ${
                        r.rank === 1 ? 'text-[#F5C84B]' : 'text-emerald-400'
                      }`}
                    >
                      {r.points.toLocaleString()}
                    </p>
                    <p className="font-mono text-[8px] font-bold tracking-wider text-[#71717A] uppercase sm:text-[9px]">
                      PTS
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFollow(r.id)}
                    aria-label={isFav ? `Unfollow ${r.name}` : `Follow ${r.name}`}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                      isFav
                        ? 'border-amber-400/45 bg-amber-400/15 text-amber-300'
                        : 'border-white/[0.09] bg-[#15151A] text-zinc-400 hover:border-amber-400/35 hover:text-amber-200'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-300' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  <Link
                    href={r.href}
                    aria-label={`View ${r.name}`}
                    className="hidden h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-[#15151A] text-zinc-400 transition hover:border-white/25 hover:text-white md:inline-flex"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )
          })}

          {hasMoreRows && (
            <div ref={sentinelRef} className="flex items-center justify-center pt-3">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 30)}
                className="rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-[#C4B5FD] uppercase transition hover:border-white/30 hover:text-white"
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
