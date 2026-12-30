'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, Search, X } from 'lucide-react'

export interface SwitcherGame {
  id: string
  slug: string
  name: string
  shortName: string
  logoUrl?: string | null
}

const PINNED_SLUGS = ['bgmi', 'pubg', 'pubgm', 'valorant', 'mlbb', 'cs2', 'free-fire', 'dota2', 'lol', 'codm']

export function CodexGameSwitcherClient({
  games,
  activeSlug,
}: {
  games: SwitcherGame[]
  activeSlug: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const quickGames = useMemo(() => {
    const bySlug = new Map(games.map((g) => [g.slug, g]))
    const list: SwitcherGame[] = []
    const seen = new Set<string>()
    const add = (g?: SwitcherGame) => {
      if (!g || seen.has(g.slug)) return
      seen.add(g.slug)
      list.push(g)
    }
    // Always keep active game visible first if not in pinned top list
    const activeGame = bySlug.get(activeSlug)
    if (activeGame && !PINNED_SLUGS.slice(0, 7).includes(activeSlug)) {
      add(activeGame)
    }
    for (const s of PINNED_SLUGS) {
      if (list.length >= 7) break
      add(bySlug.get(s))
    }
    for (const g of games) {
      if (list.length >= 7) break
      add(g)
    }
    return list
  }, [games, activeSlug])

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return games
    return games.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.shortName.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q)
    )
  }, [games, query])

  const extraCount = Math.max(0, games.length - quickGames.length)

  return (
    <div
      ref={containerRef}
      className="relative mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5"
    >
      {/* Single-row quick switcher — never wraps into a wall */}
      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
        {quickGames.map((g) => {
          const active = g.slug === activeSlug
          return (
            <Link
              key={g.id}
              href={`/codex?game=${g.slug}`}
              prefetch={false}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                active
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                  : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
              }`}
            >
              {g.logoUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={g.logoUrl}
                  alt=""
                  className="h-3.5 w-3.5 rounded-xs object-contain"
                />
              )}
              {g.shortName || g.name}
            </Link>
          )
        })}
      </div>

      {/* Compact searchable dropdown for all titles */}
      {extraCount > 0 && (
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap transition hover:border-[#8E5CF6]/60 hover:bg-[#5B2FA3]/30"
          >
            <Search className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
            <span>Switch Game</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#C4A8FF]">
              {games.length}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-white/60 transition ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {open && (
            <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-white/15 bg-[#100A1F]/98 shadow-2xl backdrop-blur-xl sm:w-80">
              <div className="relative border-b border-white/10 p-2.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-5 h-3.5 w-3.5 -translate-y-1/2 text-white/45"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search all titles…"
                  className="h-9 w-full rounded-xl border border-white/15 bg-white/[0.05] pr-8 pl-8 text-xs text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-4 -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {filteredGames.length === 0 ? (
                  <p className="px-3 py-5 text-center text-xs text-white/55">
                    No games match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  filteredGames.map((g) => {
                    const active = g.slug === activeSlug
                    return (
                      <Link
                        key={g.id}
                        href={`/codex?game=${g.slug}`}
                        prefetch={false}
                        onClick={() => {
                          setOpen(false)
                          setQuery('')
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                          active
                            ? 'bg-[#5B2FA3]/70 font-bold text-white'
                            : 'text-white/80 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/15 bg-white/95 p-0.5">
                            {g.logoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={g.logoUrl}
                                alt=""
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="font-mono text-[8px] font-extrabold text-[#190D33]">
                                {(g.shortName || g.name).slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </span>
                          <span className="truncate font-semibold">{g.name}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#C4A8FF]" />}
                      </Link>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
