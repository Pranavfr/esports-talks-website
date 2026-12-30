'use client'

import { useMemo, useState } from 'react'
import { Gamepad2, Search, X } from 'lucide-react'
import type { GameData } from '@esportstalks/backend'
import { GameCard } from '@/components/home/GameCard'

export function GamesDirectoryClient({ games }: { games: GameData[] }) {
  const [query, setQuery] = useState('')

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
            placeholder="Search games (BGMI, Valorant, CS2, MLBB, Free Fire…)"
            aria-label="Search games"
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
        <span className="font-mono text-xs text-white/60">
          {filtered.length} of {games.length} titles
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Gamepad2 className="mx-auto h-8 w-8 text-white/35" aria-hidden="true" />
          <p className="mt-2.5 text-sm text-white/70">
            No games match &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  )
}
