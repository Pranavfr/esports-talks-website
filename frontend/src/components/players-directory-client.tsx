'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, UserCheck } from 'lucide-react'
import type { DemoGame, DemoPlayer } from '@esportstalks/backend'

export function PlayersDirectoryClient({
  players,
  games,
}: {
  players: DemoPlayer[]
  games: DemoGame[]
}) {
  const [search, setSearch] = useState('')
  const [gameFilter, setGameFilter] = useState('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return players.filter((p) => {
      if (gameFilter !== 'all' && p.gameSlug !== gameFilter) return false
      if (!q) return true
      return (
        p.ign.toLowerCase().includes(q) ||
        (p.realName ?? '').toLowerCase().includes(q) ||
        (p.teamName ?? '').toLowerCase().includes(q) ||
        (p.teamTag ?? '').toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q)
      )
    })
  }, [players, search, gameFilter])

  const gameLabelMap = useMemo(
    () => new Map(games.map((g) => [g.slug, g.shortName])),
    [games]
  )

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Search + Vertical Game Filter */}
      <aside className="lg:col-span-3">
        <div className="space-y-5 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 lg:sticky lg:top-20">
          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-300/60" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Player, team or role"
                className="h-10 w-full rounded-xl border border-purple-500/25 bg-[#080312] pl-9 pr-3 text-xs text-white placeholder-purple-300/50 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
              Game
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setGameFilter('all')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  gameFilter === 'all'
                    ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-sm shadow-purple-950/60'
                    : 'text-purple-200/80 hover:bg-purple-950/50 hover:text-white'
                }`}
              >
                <span>All games ({players.length})</span>
              </button>

              {games.map((g) => {
                const active = gameFilter === g.slug
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGameFilter(g.slug)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-gradient-to-r from-purple-600 to-violet-600 font-bold text-white shadow-sm shadow-purple-950/60'
                        : 'text-purple-200/75 hover:bg-purple-950/50 hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {g.logoUrl ? (
                        <img
                          src={g.logoUrl}
                          alt={g.shortName}
                          className="h-4 w-4 shrink-0 rounded object-cover"
                        />
                      ) : (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: g.accentColor }}
                        />
                      )}
                      <span className="truncate">{g.shortName}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right Players Grid */}
      <div className="lg:col-span-9">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-12 text-center">
            <UserCheck className="mx-auto h-8 w-8 text-purple-400/60" />
            <p className="mt-3 font-display text-lg font-bold text-white">
              No players found
            </p>
            <p className="mt-1 text-xs text-purple-200/70">
              {players.length === 0
                ? 'No players published yet. Add players inside the CMS.'
                : 'Try adjusting your search or game filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => {
              const hasTeam = Boolean(p.teamName)
              const gameBadge =
                gameLabelMap.get(p.gameSlug) ?? p.gameSlug.toUpperCase()
              return (
                <Link
                  key={p.id}
                  href={`/${p.gameSlug}/players/${p.slug}`}
                  className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-[#120826]"
                >
                  <div className="space-y-3.5">
                    {/* Top Row: Monogram/Photo + Role */}
                    <div className="flex items-center justify-between gap-3">
                      {p.photoUrl ? (
                        <img
                          src={p.photoUrl}
                          alt={p.ign}
                          className="h-10 w-10 shrink-0 rounded-xl border border-purple-500/30 bg-black/40 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-900/70 font-display text-xs font-black text-purple-200">
                          {p.ign.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className="truncate text-[10px] font-bold uppercase tracking-widest text-purple-300/75">
                        {p.role}
                      </span>
                    </div>

                    {/* IGN + Real Name */}
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-bold text-white group-hover:text-purple-300">
                        {p.ign}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-purple-200/70">
                        {p.realName ? `${p.realName} · ` : ''}
                        {p.nationality}
                      </p>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-2 gap-4 pt-1">
                      <div>
                        <p className="font-mono text-xl font-black text-white">
                          {p.totalElims.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/65">
                          Finishes
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-xl font-black text-white">
                          {p.matchesPlayed.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/65">
                          Matches
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer: Team + Game Pill */}
                  <div className="flex items-center justify-between gap-2 border-t border-purple-500/15 pt-3 text-xs">
                    <span className="flex min-w-0 items-center gap-1.5 text-purple-200/80">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          hasTeam ? 'bg-emerald-400' : 'bg-purple-400/40'
                        }`}
                      />
                      <span className="truncate">
                        {p.teamName
                          ? `${p.teamName}${p.teamTag ? ` [${p.teamTag}]` : ''}`
                          : 'Free agent'}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-purple-500/25 bg-[#150B2B] px-2.5 py-0.5 text-[10px] font-semibold text-purple-200">
                      {gameBadge}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
