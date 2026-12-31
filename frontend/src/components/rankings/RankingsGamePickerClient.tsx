'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search, X } from 'lucide-react'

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

export function RankingsGamePickerClient({ games }: { games: RankingsPickerGame[] }) {
  const [query, setQuery] = useState('')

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

  return (
    <section aria-label="Choose a game for rankings" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
            Select a Game to View Rankings
          </h2>
          <p className="mt-0.5 text-xs text-white/65 sm:text-sm">
            Pick any title below to open its Team &amp; Player Power Rankings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games..."
              aria-label="Search games in rankings"
              className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0814]/80 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] font-bold text-[#C4A8FF]">
            {filtered.length} {filtered.length === 1 ? 'Title' : 'Titles'}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/12 bg-[#0B0814]/65 px-6 py-10 text-center text-sm text-white/60">
          No games match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((g) => (
            <Link
              key={g.id}
              href={`/rankings?game=${g.slug}`}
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
                <h3 className="truncate font-heading text-base font-bold text-white transition group-hover:text-[#DDD6FE]">
                  {g.name}
                </h3>
                <p className="mt-0.5 font-mono text-[10px] font-semibold tracking-wider text-white/50 uppercase">
                  Team &amp; Player Rankings
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
