'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'

interface NewsFilterBarProps {
  categories: string[]
  games: Array<{ slug: string; name: string; count: number }>
  activeCategory?: string
  activeGame?: string
  activeQuery?: string
  totalStories: number
}

export function NewsFilterBar({
  categories,
  games,
  activeCategory = '',
  activeGame = '',
  activeQuery = '',
  totalStories,
}: NewsFilterBarProps) {
  const router = useRouter()
  const [query, setQuery] = useState(activeQuery)

  const buildUrl = (nextCat: string, nextGame: string, nextQ: string) => {
    const p = new URLSearchParams()
    if (nextCat) p.set('category', nextCat)
    if (nextGame) p.set('game', nextGame)
    if (nextQ.trim()) p.set('q', nextQ.trim())
    const qs = p.toString()
    return qs ? `/news?${qs}` : '/news'
  }

  const hasFilters = Boolean(activeCategory || activeGame || activeQuery)

  return (
    <section
      aria-label="Filter stories"
      className="mb-5 space-y-2 rounded-2xl border border-white/[0.08] bg-[#111115] p-2.5 text-white sm:p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            router.push(buildUrl(activeCategory, activeGame, query))
          }}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories..."
              aria-label="Search stories"
              className="h-9 w-full rounded-xl border border-white/[0.08] bg-white/[0.05] pr-8 pl-8.5 text-xs text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  if (activeQuery) {
                    router.push(buildUrl(activeCategory, activeGame, ''))
                  }
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {games.length > 0 && (
            <select
              value={activeGame}
              onChange={(e) =>
                router.push(buildUrl(activeCategory, e.target.value, query))
              }
              aria-label="Filter by game"
              className="h-9 max-w-[140px] shrink-0 rounded-xl border border-white/[0.08] bg-[#18181F] px-2.5 font-mono text-[11px] font-semibold text-white focus:border-[#8E5CF6] focus:outline-none sm:max-w-none sm:px-3 sm:text-xs"
            >
              <option value="">All Games ({totalStories})</option>
              {games.map((g) => (
                <option key={g.slug} value={g.slug}>
                  {g.name} ({g.count})
                </option>
              ))}
            </select>
          )}
        </form>

        {hasFilters && (
          <Link
            href="/news"
            onClick={() => setQuery('')}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/[0.12] px-3 font-mono text-[11px] font-bold text-[#C4A8FF] transition hover:bg-white/[0.08]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Reset
          </Link>
        )}
      </div>

      {categories.length > 0 && (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.07] pt-2">
          <Link
            href={buildUrl('', activeGame, query)}
            className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-bold transition ${
              !activeCategory
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                : 'border-white/[0.08] bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white'
            }`}
          >
            All Topics
          </Link>
          {categories.map((cat) => {
            const active = activeCategory.toLowerCase() === cat.toLowerCase()
            return (
              <Link
                key={cat}
                href={buildUrl(active ? '' : cat, activeGame, query)}
                className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-bold transition ${
                  active
                    ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                    : 'border-white/[0.08] bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white'
                }`}
              >
                {cat}
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
