'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, ArrowRight } from 'lucide-react'

interface SearchHit {
  id: string
  title: string
  subtitle?: string
  href: string
  group: 'Games' | 'Players' | 'Teams' | 'Orgs' | 'Tournaments' | 'Articles'
}

export function openCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('esportstalks:open-search'))
  }
}

export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchHit[]>([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((v) => !v)
      } else if (e.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    function onOpenEvent() {
      setOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('esportstalks:open-search', onOpenEvent)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('esportstalks:open-search', onOpenEvent)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => inputRef.current?.focus(), 20)
    return () => clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const trimmed = query.trim()
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        )
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchHit[] }
          setResults(data.results ?? [])
          setActiveIndex(0)
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false)
      }
    }, 150)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, open])

  const grouped = useMemo(() => {
    const groups: Record<string, SearchHit[]> = {}
    for (const item of results) {
      if (!groups[item.group]) groups[item.group] = []
      groups[item.group].push(item)
    }
    return Object.entries(groups)
  }, [results])

  const flatList = useMemo(() => grouped.flatMap(([, items]) => items), [grouped])

  function navigateTo(href: string) {
    setOpen(false)
    setQuery('')
    router.push(href)
  }

  function handleKeyNavigation(e: React.KeyboardEvent) {
    if (flatList.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % flatList.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev - 1 + flatList.length) % flatList.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = flatList[activeIndex]
      if (selected) navigateTo(selected.href)
    }
  }

  if (!open) return null

  let runningIndex = -1

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search EsportsTalks"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-3 pt-6 sm:px-4 sm:pt-20"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E4DCF4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyNavigation}
      >
        <div className="flex items-center gap-3 border-b border-[#E4DCF4] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[#5B2FA3]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a player, team, org, tournament, game or article…"
            aria-label="Search query"
            className="h-10 w-full bg-transparent text-base text-[#1E1633] placeholder:text-[#5F5875] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#5F5875] hover:bg-[#F6F3FC] hover:text-[#1E1633]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {loading && results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-[#5F5875]">
              Searching…
            </p>
          ) : flatList.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm text-[#5F5875]">
                {query.trim()
                  ? `No matches for "${query.trim()}".`
                  : 'Type to search across games, players, teams, orgs, tournaments, and news.'}
              </p>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    navigateTo(`/submit?name=${encodeURIComponent(query.trim())}`)
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#3B1D6E]"
                >
                  <span>Missing from EsportsTalks? Submit &ldquo;{query.trim()}&rdquo;</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {grouped.map(([group, items]) => (
                <div key={group}>
                  <p className="px-3 pb-1 text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                    {group}
                  </p>
                  <ul className="space-y-1">
                    {items.map((hit) => {
                      runningIndex += 1
                      const idx = runningIndex
                      const isActive = idx === activeIndex
                      return (
                        <li key={`${hit.group}-${hit.id}`}>
                          <button
                            type="button"
                            onClick={() => navigateTo(hit.href)}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                              isActive
                                ? 'bg-[#F3EDFC] text-[#2A1556]'
                                : 'text-[#1E1633] hover:bg-[#F6F3FC]'
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">
                                {hit.title}
                              </span>
                              {hit.subtitle && (
                                <span className="block truncate text-xs text-[#5F5875]">
                                  {hit.subtitle}
                                </span>
                              )}
                            </span>
                            <ArrowRight
                              className="ml-3 h-4 w-4 shrink-0 text-[#5B2FA3]"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E4DCF4] bg-[#F6F3FC] px-4 py-2 text-xs text-[#5F5875]">
          <span>↑↓ to navigate · Enter to open · Esc to close</span>
          <kbd className="rounded border border-[#E4DCF4] bg-white px-1.5 py-0.5 font-mono text-[11px]">
            ⌘K
          </kbd>
        </div>
      </div>
    </div>
  )
}
