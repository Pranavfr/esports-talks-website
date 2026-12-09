'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'

interface SearchItem {
  title: string
  subtitle: string
  href: string
}

interface SearchResults {
  orgs?: SearchItem[]
  creators?: SearchItem[]
  teams: SearchItem[]
  players: SearchItem[]
  tournaments: SearchItem[]
  articles: SearchItem[]
}

export function CommandSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const router = useRouter()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        )
        if (res.ok) {
          setResults((await res.json()) as SearchResults)
        }
      } catch {
        // Ignore aborted requests
      }
    }, 140)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, query])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex shrink-0 items-center gap-2 rounded-xl border border-purple-500/25 bg-[#120825] px-3 py-1.5 text-xs text-purple-200/80 transition hover:border-purple-400/50 hover:text-white"
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-purple-400" />
        <span className="hidden whitespace-nowrap sm:inline xl:hidden">
          Search...
        </span>
        <span className="hidden whitespace-nowrap xl:inline">
          Search players, orgs, news...
        </span>
        <kbd className="hidden shrink-0 rounded border border-purple-500/30 bg-purple-950/60 px-1.5 py-0.5 font-mono text-[10px] text-purple-300 md:inline">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-20 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-purple-500/30 bg-[#0D061A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-purple-500/20 px-4 py-3">
              <Search className="h-4 w-4 text-purple-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teams, players, tournaments, or news..."
                className="w-full bg-transparent text-sm text-white placeholder:text-purple-300/40 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-purple-300/60 hover:bg-purple-900/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 space-y-4 overflow-y-auto p-4 text-sm">
              {!results ? (
                <p className="text-center text-xs text-purple-300/60">
                  Loading index...
                </p>
              ) : (
                <>
                  {(
                    [
                      ['Organizations', results.orgs ?? []],
                      ['Creators', results.creators ?? []],
                      ['Tournaments', results.tournaments],
                      ['Teams', results.teams],
                      ['Players', results.players],
                      ['Articles', results.articles],
                    ] as const
                  ).map(
                    ([group, items]) =>
                      items.length > 0 && (
                        <div key={group}>
                          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-400">
                            {group}
                          </p>
                          <div className="space-y-1">
                            {items.map((item) => (
                              <button
                                key={item.href}
                                type="button"
                                onClick={() => go(item.href)}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-purple-900/35"
                              >
                                <span className="font-medium text-white">
                                  {item.title}
                                </span>
                                <span className="text-xs text-purple-300/70">
                                  {item.subtitle}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
