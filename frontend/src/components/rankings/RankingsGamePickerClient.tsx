'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search, Trophy, X } from 'lucide-react'
import { getGameCardTheme } from '@/lib/game-theme'

export interface RankingsPickerGame {
  id: string
  slug: string
  name: string
  shortName?: string | null
  logoUrl?: string | null
}

const TOP_GAME_SLUGS = [
  'bgmi',
  'valorant',
  'cs2',
  'lol',
  'dota2',
  'free-fire',
  'pubgm',
  'pubg',
  'mlbb',
  'codm',
  'r6',
  'rocket-league',
  'apex',
]
const RANK_IDX = new Map(TOP_GAME_SLUGS.map((s, i) => [s, i]))

const INITIAL_VISIBLE = 15
const PAGE_STEP = 20

export function RankingsGamePickerClient({ games }: { games: RankingsPickerGame[] }) {
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const ordered = useMemo(
    () =>
      [...games].sort((a, b) => {
        const ra = RANK_IDX.get(a.slug) ?? 999
        const rb = RANK_IDX.get(b.slug) ?? 999
        return ra - rb
      }),
    [games]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ordered
    return ordered.filter((g) => {
      const hay = `${g.name} ${g.shortName ?? ''} ${g.slug}`.toLowerCase()
      return hay.includes(q)
    })
  }, [ordered, query])

  const isSearching = query.trim().length > 0
  const visibleGames = isSearching ? filtered : filtered.slice(0, visibleCount)
  const hasMore = !isSearching && visibleGames.length < filtered.length

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(filtered.length, c + PAGE_STEP))
        }
      },
      { rootMargin: '320px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [hasMore, filtered.length])

  return (
    <section aria-label="Choose a game for rankings" className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
            <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Power Rankings Directory
          </p>
          <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
            Select a Game
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games..."
              aria-label="Search games in rankings"
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-9 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="shrink-0 rounded-lg border border-white/[0.08] bg-[#15151A] px-3 py-1.5 font-mono text-[11px] font-bold text-[#C4B5FD] tabular-nums uppercase">
            {filtered.length} Titles
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] px-6 py-10 text-center text-sm text-[#9CA3AF]">
          No games match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visibleGames.map((g) => {
            const theme = getGameCardTheme(g.slug)
            return (
              <Link
                key={g.id}
                href={`/rankings?game=${g.slug}`}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.22] ${theme.topRailClass}`}
              >
                <div className="relative h-24 w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={theme.backdrop}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    aria-hidden="true"
                    className="h-full w-full object-cover object-center opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-80"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(120deg, rgba(11,11,16,0.85) 0%, ${theme.washRgba} 100%)`,
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-between px-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center">
                      {g.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={g.logoUrl}
                          alt={g.name}
                          className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]"
                        />
                      ) : (
                        <span className={`font-mono text-sm font-black ${theme.textClass}`}>
                          {g.shortName || g.name.slice(0, 3).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-[#0B0B10]/80 text-[#D4D4D8] transition group-hover:bg-white group-hover:text-[#07060B]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="truncate font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                    {g.name}
                  </h3>
                  <p className={`mt-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                    Team &amp; Player Rankings
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {hasMore && (
        <div ref={sentinelRef} className="flex flex-col items-center gap-2 pt-3">
          <p className="font-mono text-[11px] text-[#9CA3AF]">
            Loading more games… ({filtered.length - visibleGames.length} remaining)
          </p>
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-[11px] font-bold text-white transition hover:border-[#8E5CF6] hover:bg-[#1E1B2E]"
          >
            Load More
          </button>
        </div>
      )}
    </section>
  )
}
