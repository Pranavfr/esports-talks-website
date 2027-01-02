'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Gamepad2, Globe2, Search, X } from 'lucide-react'
import type { GameData } from '@esportstalks/backend'
import { getGameCardTheme } from '@/lib/game-theme'

const INITIAL_COUNT = 24
const STEP_COUNT = 24

export function GamesDirectoryClient({ games }: { games: GameData[] }) {
  const [query, setQuery] = useState('')
  const [regionFilter, setRegionFilter] = useState('')
  const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const regions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const g of games) {
      const r = (g.regionFocus ?? '').trim()
      if (!r) continue
      counts.set(r, (counts.get(r) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([name]) => name)
  }, [games])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return games.filter((g) => {
      if (regionFilter && (g.regionFocus ?? '').trim().toLowerCase() !== regionFilter.toLowerCase()) {
        return false
      }
      if (!q) return true
      return (
        g.name.toLowerCase().includes(q) ||
        (g.shortName ?? '').toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        (g.regionFocus ?? '').toLowerCase().includes(q)
      )
    })
  }, [games, query, regionFilter])

  const hasMore = visibleCount < filtered.length

  useEffect(() => {
    if (!hasMore) return
    const node = sentinelRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => prev + STEP_COUNT)
        }
      },
      { rootMargin: '280px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, filtered.length])

  const resetFilters = () => {
    setQuery('')
    setRegionFilter('')
    setVisibleCount(INITIAL_COUNT)
  }

  return (
    <div className="space-y-5">
      {/* SEARCH & REGION FILTER BAR */}
      <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setVisibleCount(INITIAL_COUNT)
              }}
              placeholder="Search games (BGMI, Valorant, CS2, MLBB, Free Fire…)"
              aria-label="Search games"
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-9 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setVisibleCount(INITIAL_COUNT)
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#9CA3AF] hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <span className="inline-flex w-fit shrink-0 items-center rounded-lg border border-white/[0.08] bg-[#15151A] px-3 py-2 font-mono text-[10px] font-bold text-[#C4B5FD] tabular-nums uppercase">
            {filtered.length} / {games.length} Titles
          </span>
        </div>

        {regions.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => {
                setRegionFilter('')
                setVisibleCount(INITIAL_COUNT)
              }}
              className={`inline-flex h-9 shrink-0 items-center rounded-lg border px-3 font-mono text-[10px] font-bold uppercase transition ${
                !regionFilter
                  ? 'border-white/30 bg-white text-[#07060B]'
                  : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
              }`}
            >
              All Regions
            </button>
            {regions.map((region) => {
              const active = regionFilter.toLowerCase() === region.toLowerCase()
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => {
                    setRegionFilter(active ? '' : region)
                    setVisibleCount(INITIAL_COUNT)
                  }}
                  className={`inline-flex h-9 shrink-0 items-center rounded-lg border px-3 font-mono text-[10px] font-bold uppercase transition ${
                    active
                      ? 'border-white/30 bg-white text-[#07060B]'
                      : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
                  }`}
                >
                  {region}
                </button>
              )
            })}
          </div>
        )}
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
          <Gamepad2 className="mx-auto h-9 w-9 text-[#9CA3AF]/50" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
            No games match these filters
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Try another title or clear your region filter.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/30"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {filtered.slice(0, visibleCount).map((game) => {
              const theme = getGameCardTheme(game.slug)
              const shortLabel = game.shortName || game.slug.toUpperCase()
              return (
                <Link
                  key={game.id}
                  href={`/${game.slug}`}
                  className={`group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] bg-[#111115] p-4 text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.22] sm:min-h-[184px] sm:p-5 ${theme.topRailClass}`}
                >
                  {/* Downloaded Game Banner Backdrop */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={theme.backdrop}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-500 ease-out group-hover:scale-105 group-hover:opacity-50"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/75 to-[#09090D]/35"
                  />

                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-black/50 p-1.5 backdrop-blur-sm sm:h-14 sm:w-14">
                      {game.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={game.logoUrl}
                          alt={game.name}
                          className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
                        />
                      ) : (
                        <span className={`font-mono text-xs font-black uppercase ${theme.textClass}`}>
                          {shortLabel.slice(0, 4)}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-black/50 text-white/75 backdrop-blur-sm transition group-hover:border-white/30 group-hover:bg-white/15 group-hover:text-white">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="relative z-10 mt-5">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                        {shortLabel}
                      </span>
                      {game.regionFocus && (
                        <span className="inline-flex items-center gap-1 truncate font-mono text-[9px] font-semibold text-zinc-400 uppercase">
                          <Globe2 className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                          {game.regionFocus}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 line-clamp-2 font-heading text-base font-black leading-tight tracking-tight text-white uppercase transition group-hover:text-amber-100 sm:text-lg">
                      {game.name}
                    </h2>
                    <p className="mt-2 font-mono text-[10px] font-bold tracking-wider text-zinc-300 uppercase">
                      Open Hub →
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="flex justify-center pt-3">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + STEP_COUNT)}
                className="rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-white uppercase transition hover:border-white/30 hover:bg-[#1E1E26]"
              >
                Load {Math.min(STEP_COUNT, filtered.length - visibleCount)} More Games
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
