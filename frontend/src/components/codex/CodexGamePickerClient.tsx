'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search, X } from 'lucide-react'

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
            className="h-11 w-full rounded-xl border border-white/15 bg-[#0B0814]/85 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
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
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B0814]/65 p-8 text-center text-sm text-white/65">
          No games match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {filtered.map((g) => (
            <Link
              key={g.id}
              href={`/codex?game=${g.slug}`}
              prefetch={false}
              className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#0B0814]/75 p-4 text-white shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#8E5CF6] hover:bg-[#120926]/90 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/95 p-1.5 shadow-md sm:h-14 sm:w-14">
                  {g.logoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={g.logoUrl}
                      alt={g.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="font-mono text-xs font-extrabold text-[#190D33]">
                      {g.shortName || g.name.slice(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/65 transition group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-4">
                <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  {g.shortName || g.slug}
                </p>
                <h3 className="mt-0.5 line-clamp-1 font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF] sm:text-lg">
                  {g.name}
                </h3>
                <p className="mt-2 font-mono text-[11px] font-semibold text-white/55">
                  Open Codex →
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
