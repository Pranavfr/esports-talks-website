'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'

interface SearchHit {
  title: string
  subtitle: string
  href: string
}

interface SearchPayload {
  games?: SearchHit[]
  orgs?: SearchHit[]
  creators?: SearchHit[]
  teams?: SearchHit[]
  players?: SearchHit[]
  tournaments?: SearchHit[]
  articles?: SearchHit[]
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchPayload>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        })
        if (res.ok) {
          setResults((await res.json()) as SearchPayload)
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
  }, [open, query])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const groups: Array<{ label: string; items: SearchHit[] }> = [
    { label: 'Games', items: results.games ?? [] },
    { label: 'Players', items: results.players ?? [] },
    { label: 'Teams', items: results.teams ?? [] },
    { label: 'Organizations', items: results.orgs ?? [] },
    { label: 'Tournaments', items: results.tournaments ?? [] },
    { label: 'Articles', items: results.articles ?? [] },
    { label: 'Creators', items: results.creators ?? [] },
  ].filter((g) => g.items.length > 0)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-[14px] border border-[#232B3D] bg-[#141925] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#232B3D] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[#9AA6BF]" aria-hidden="true" />
          <label htmlFor="command-palette-input" className="sr-only">
            Search games, teams, players, organizations, or articles
          </label>
          <input
            id="command-palette-input"
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games, teams, players, orgs, articles..."
            className="h-11 w-full bg-transparent text-sm text-[#E8ECF4] placeholder-[#9AA6BF] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#2A3142] bg-[#1C2333] text-[#9AA6BF] hover:text-[#E8ECF4]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3">
          {loading ? (
            <p className="px-3 py-8 text-center text-sm text-[#9AA6BF]">
              Searching...
            </p>
          ) : groups.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-[#9AA6BF]">
              No matching results found.
            </p>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item, idx) => (
                      <button
                        key={`${group.label}-${item.href}-${item.title}-${idx}`}
                        type="button"
                        onClick={() => {
                          onClose()
                          router.push(item.href)
                        }}
                        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left transition hover:bg-[#1C2333]"
                      >
                        <span className="truncate text-sm font-medium text-[#E8ECF4]">
                          {item.title}
                        </span>
                        <span className="shrink-0 text-xs text-[#9AA6BF]">
                          {item.subtitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
