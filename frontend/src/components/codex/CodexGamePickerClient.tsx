'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search, X } from 'lucide-react'
import { getGameCardTheme } from '@/lib/game-theme'

export interface CodexGameItem {
  id: string
  slug: string
  name: string
  shortName: string
  logoUrl?: string | null
}

export function CodexGamePickerClient({ games }: { games: CodexGameItem[] }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return games
    return games.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.shortName.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q)
    )
  }, [games, query])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games (BGMI, PUBG, MLBB, Valorant…)"
            aria-label="Search games in Codex"
            className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#111115] pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-white/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <span className="font-mono text-xs text-white/55">
          {filtered.length} of {games.length} titles
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-8 text-center text-sm text-white/65">
          No games match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {filtered.map((g) => {
            const theme = getGameCardTheme(g.slug)
            return (
              <Link
                key={g.id}
                href={`/codex?game=${g.slug}`}
                prefetch={false}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] bg-[#111115] p-4 text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.22] sm:p-5 ${theme.topRailClass}`}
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
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/75 to-[#09090D]/40"
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-black/50 p-1.5 backdrop-blur-sm sm:h-14 sm:w-14">
                    {g.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={g.logoUrl}
                        alt={g.name}
                        className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
                      />
                    ) : (
                      <span className="font-mono text-xs font-extrabold text-[#C4B5FD]">
                        {g.shortName || g.name.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-black/50 text-white/75 backdrop-blur-sm transition group-hover:border-white/30 group-hover:bg-white/15 group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="relative z-10 mt-6">
                  <p className={`font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                    {g.shortName || g.slug}
                  </p>
                  <h3 className="mt-0.5 line-clamp-1 font-heading text-base font-black tracking-tight text-white uppercase group-hover:text-amber-100 sm:text-lg">
                    {g.name}
                  </h3>
                  <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-zinc-300 uppercase">
                    Open Codex →
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
