'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Search, X } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'

export interface PlayerSearchItem {
  id: string
  slug: string
  gameSlug: string
  ign: string
  realName?: string | null
  teamName?: string | null
  role: string
  photoUrl?: string | null
}

export function PlayerSearchBar({
  players,
  initialQuery = '',
  game = '',
}: {
  players: PlayerSearchItem[]
  initialQuery?: string
  game?: string
}) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQuery)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [remoteHits, setRemoteHits] = useState<PlayerSearchItem[] | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setRemoteHits(null)
      return
    }
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: trimmed })
        if (game) params.set('game', game)
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: ctrl.signal,
        })
        if (!res.ok) return
        const data = (await res.json()) as {
          results?: Array<{
            id: string
            title: string
            subtitle?: string
            href: string
            group: string
            slug?: string
            gameSlug?: string
            teamName?: string | null
            role?: string
            realName?: string | null
            photoUrl?: string | null
          }>
        }
        const playerHits: PlayerSearchItem[] = (data.results ?? [])
          .filter((r) => r.group === 'Players')
          .map((r) => {
            const parsed = new URL(r.href, 'https://esportstalks.com')
            const parts = parsed.pathname.split('/').filter(Boolean)
            const derivedGame =
              r.gameSlug ||
              parsed.searchParams.get('game') ||
              (parts.length >= 3 && parts[1] === 'players' ? parts[0] : '') ||
              game ||
              'bgmi'
            const derivedSlug = r.slug || decodeURIComponent(parts[parts.length - 1] ?? r.id)
            const subParts = (r.subtitle ?? '').split(' · ')
            return {
              id: r.id,
              slug: derivedSlug,
              gameSlug: derivedGame,
              ign: r.title,
              realName: r.realName ?? null,
              teamName: r.teamName !== undefined ? r.teamName : (subParts.length >= 3 ? subParts[0] : null),
              role: r.role ?? (subParts.length >= 2 ? subParts[subParts.length - 2] : ''),
              photoUrl: r.photoUrl ?? null,
            }
          })
        setRemoteHits(playerHits)
      } catch {
        // Ignore aborted or offline searches
      }
    }, 180)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [query, game])

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length >= 2 && remoteHits !== null) {
      return (game
        ? remoteHits.filter((p) => p.gameSlug.toLowerCase() === game.toLowerCase())
        : remoteHits
      ).slice(0, 8)
    }
    const pool = game
      ? players.filter((p) => p.gameSlug.toLowerCase() === game.toLowerCase())
      : players

    if (!q) {
      return pool.slice(0, 6)
    }

    return pool
      .filter(
        (p) =>
          p.ign.toLowerCase().includes(q) ||
          (p.realName ?? '').toLowerCase().includes(q) ||
          (p.teamName ?? '').toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [players, query, game, remoteHits])

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      )
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      const hit = suggestions[activeIndex]
      if (hit) {
        setOpen(false)
        router.push(playerProfileHref(hit.gameSlug, hit.slug))
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative sm:col-span-6">
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
        aria-hidden="true"
      />
      <input
        type="search"
        name="q"
        value={query}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value)
          setActiveIndex(-1)
          setOpen(true)
        }}
        onKeyDown={handleKeyDown}
        placeholder="Search by IGN, real name, or team…"
        aria-label="Search players"
        aria-expanded={open}
        aria-autocomplete="list"
        className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery('')
            setActiveIndex(-1)
          }}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-white/50 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div className="absolute right-0 left-0 z-40 mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/95 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2">
            <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              {query.trim() ? 'Matching Players' : 'Featured Pros'}
            </span>
            <span className="font-mono text-[10px] text-white/45">
              ↑↓ · Enter
            </span>
          </div>

          {suggestions.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-white/60">
              No players match &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <ul className="max-h-72 divide-y divide-white/5 overflow-y-auto p-1.5">
              {suggestions.map((p, idx) => {
                const isActive = idx === activeIndex
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        setOpen(false)
                        router.push(playerProfileHref(p.gameSlug, p.slug))
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition ${
                        isActive
                          ? 'bg-[#5B2FA3]/40 text-white'
                          : 'text-white/85 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
                          <Media
                            src={p.photoUrl}
                            alt={p.ign}
                            fallbackText={p.ign}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover object-top"
                            rounded="none"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-heading text-sm font-bold text-white">
                              {p.ign}
                            </span>
                            <span className="shrink-0 rounded bg-[#5B2FA3]/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                              {p.gameSlug}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-white/55">
                            {p.teamName ?? 'Free Agent'}
                            {p.role ? ` · ${p.role}` : ''}
                            {p.realName ? ` · ${p.realName}` : ''}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[#C4A8FF]"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
