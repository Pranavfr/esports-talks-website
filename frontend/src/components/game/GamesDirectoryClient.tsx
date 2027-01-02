'use client'

import { useMemo, useState } from 'react'
import { Gamepad2, Search, X } from 'lucide-react'
import type { GameData } from '@esportstalks/backend'
import { GameCard } from '@/components/home/GameCard'

export function GamesDirectoryClient({ games }: { games: GameData[] }) {
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(24)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return games
    return games.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.shortName ?? '').toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        (g.regionFocus ?? '').toLowerCase().includes(q)
    )
  }, [games, query])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games (BGMI, Valorant, CS2, MLBB, Free Fire…)"
            aria-label="Search games"
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-9 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#9CA3AF] hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <span className="shrink-0 rounded-lg border border-white/[0.08] bg-[#15151A] px-3 py-1.5 font-mono text-[11px] font-bold text-[#C4B5FD] tabular-nums uppercase">
          {filtered.length} / {games.length} Titles
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
          <Gamepad2 className="mx-auto h-8 w-8 text-[#9CA3AF]/50" aria-hidden="true" />
          <p className="mt-2.5 text-sm text-[#9CA3AF]">
            No games match &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.slice(0, visibleCount).map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
          {visibleCount < filtered.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + 24)}
                className="rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 text-xs font-bold text-white transition hover:border-[#C4B5FD]/40 hover:bg-white/[0.08]"
              >
                Load {Math.min(24, filtered.length - visibleCount)} more games
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
