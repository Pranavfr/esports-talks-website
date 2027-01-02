'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, ArrowRight, Sparkles } from 'lucide-react'

interface SearchHit {
  id: string
  title: string
  subtitle?: string
  href: string
  group: 'Pages' | 'Games' | 'Players' | 'Teams' | 'Orgs' | 'Tournaments' | 'Articles'
}

const QUICK_ROUTES: Array<SearchHit & { keywords: string[] }> = [
  { id: 'rt-live', title: 'Live Streams', subtitle: '/live · Watch live broadcasts', href: '/live', group: 'Pages', keywords: ['live', 'stream', 'youtube', 'watch', 'broadcast', 'matchday'] },
  { id: 'rt-tournaments', title: 'Tournaments', subtitle: '/tournaments · Brackets & standings', href: '/tournaments', group: 'Pages', keywords: ['tournaments', 'events', 'standings', 'brackets', 'results'] },
  { id: 'rt-games', title: 'All Games', subtitle: '/games · Full esports directory', href: '/games', group: 'Pages', keywords: ['games', 'directory', 'titles', 'all games'] },
  { id: 'rt-bgmi-maps', title: 'BGMI Map Studio', subtitle: '/bgmi/maps · 8K drop & rotation analyst', href: '/bgmi/maps', group: 'Pages', keywords: ['bgmi', 'maps', 'studio', 'erangel', 'miramar', 'rondo', 'taego', 'vikendi', 'sanhok', 'drop', 'route', 'rotation'] },
  { id: 'rt-pubg-maps', title: 'PUBG PC Map Studio', subtitle: '/pubg/maps · 8K drop & rotation analyst', href: '/pubg/maps', group: 'Pages', keywords: ['pubg', 'pc', 'maps', 'studio', 'erangel', 'miramar', 'rondo', 'taego', 'vikendi', 'sanhok', 'drop', 'route'] },
  { id: 'rt-pubgm-maps', title: 'PUBGM Map Studio', subtitle: '/pubgm/maps · 8K drop & rotation analyst', href: '/pubgm/maps', group: 'Pages', keywords: ['pubgm', 'pubg mobile', 'maps', 'studio', 'drop', 'route'] },
  { id: 'rt-codex', title: 'Codex', subtitle: '/codex · Maps, agents, weapons & lore', href: '/codex', group: 'Pages', keywords: ['codex', 'wiki', 'maps', 'agents', 'weapons', 'heroes'] },
  { id: 'rt-ewc', title: 'Esports World Cup (EWC)', subtitle: '/ewc · Club Championship & per-game hubs', href: '/ewc', group: 'Pages', keywords: ['ewc', 'esports world cup', 'riyadh', 'club championship'] },
  { id: 'rt-rankings', title: 'Rankings', subtitle: '/rankings · Global & regional power rankings', href: '/rankings', group: 'Pages', keywords: ['rankings', 'leaderboard', 'power rankings', 'top teams'] },
  { id: 'rt-transfers', title: 'Rostermania / Transfers', subtitle: '/transfers · Signings, releases & moves', href: '/transfers', group: 'Pages', keywords: ['rostermania', 'transfers', 'signings', 'roster', 'moves'] },
  { id: 'rt-orgs', title: 'Organizations', subtitle: '/orgs · Esports org directory', href: '/orgs', group: 'Pages', keywords: ['orgs', 'organizations', 'clubs', 'teams'] },
  { id: 'rt-players', title: 'Players', subtitle: '/players · Pro player profiles & stats', href: '/players', group: 'Pages', keywords: ['players', 'pro', 'roster', 'stats', 'mvp'] },
  { id: 'rt-creators', title: 'Creators & Talent', subtitle: '/creators · Streamers, casters & analysts', href: '/creators', group: 'Pages', keywords: ['creators', 'streamers', 'casters', 'youtubers', 'talent'] },
  { id: 'rt-news', title: 'News', subtitle: '/news · Esports news & patch breakdowns', href: '/news', group: 'Pages', keywords: ['news', 'articles', 'editorial', 'recap', 'patch'] },
  { id: 'rt-predictions', title: 'Predictions / Pick’Em', subtitle: '/predictions · Match predictions & leaderboard', href: '/predictions', group: 'Pages', keywords: ['predictions', 'pickem', 'picks', 'fantasy'] },
  { id: 'rt-contribute', title: 'Contribute', subtitle: '/contribute · Join EsportsTalks editors', href: '/contribute', group: 'Pages', keywords: ['contribute', 'apply', 'editor', 'volunteer', 'join'] },
  { id: 'rt-contributors', title: 'Contributors', subtitle: '/contributors · Community leaderboard', href: '/contributors', group: 'Pages', keywords: ['contributors', 'editors', 'community', 'badges'] },
  { id: 'rt-submit', title: 'Submit Missing Data', subtitle: '/submit · Suggest an edit or entity', href: '/submit', group: 'Pages', keywords: ['submit', 'suggest', 'edit', 'report', 'missing'] },
]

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
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState<{
    answer: string
    links: Array<{ label: string; href: string; type: string }>
  } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function askAi(qText: string) {
    const trimmed = qText.trim()
    if (trimmed.length < 3 || aiLoading) return
    setAiLoading(true)
    setAiResult(null)
    try {
      const res = await fetch('/api/ai-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      })
      if (res.ok) {
        const data = (await res.json()) as {
          answer?: string
          links?: Array<{ label: string; href: string; type: string }>
        }
        if (data.answer) {
          setAiResult({ answer: data.answer, links: data.links ?? [] })
        }
      }
    } catch {
      setAiResult({ answer: 'Could not reach AI search right now. Please try again.', links: [] })
    } finally {
      setAiLoading(false)
    }
  }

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

  const matchingRoutes = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return QUICK_ROUTES.slice(0, 6)
    return QUICK_ROUTES.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.href.toLowerCase().includes(q) ||
        (r.subtitle ?? '').toLowerCase().includes(q) ||
        r.keywords.some((k) => k.includes(q))
    ).slice(0, 6)
  }, [query])

  const grouped = useMemo(() => {
    const groups: Record<string, SearchHit[]> = {}
    if (matchingRoutes.length > 0) {
      groups['Pages'] = matchingRoutes
    }
    for (const item of results) {
      if (!groups[item.group]) groups[item.group] = []
      groups[item.group].push(item)
    }
    return Object.entries(groups)
  }, [results, matchingRoutes])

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
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-3 pt-6 backdrop-blur-sm sm:px-4 sm:pt-20"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-2xl backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyNavigation}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#C4A8FF]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a player, team, org, tournament, game or article…"
            aria-label="Search query"
            className="h-10 w-full bg-transparent text-base text-white placeholder:text-white/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {/* Smart Grounded AI Search Prompt */}
          {query.trim().length >= 3 && (
            <div className="mb-3 rounded-xl border border-[#C4B5FD]/25 bg-[#15151C] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  EsportsTalks Quick Answer
                </span>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => askAi(query)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#5B2FA3] px-3 py-1 font-mono text-[10px] font-bold text-white uppercase transition hover:bg-[#6E3BC2] disabled:opacity-60"
                >
                  {aiLoading ? 'Thinking…' : aiResult ? 'Ask Again' : 'Ask AI'}
                </button>
              </div>
              {aiResult && (
                <div className="mt-2.5 space-y-2 border-t border-white/[0.08] pt-2.5">
                  <p className="text-xs leading-relaxed text-zinc-200">
                    {aiResult.answer}
                  </p>
                  {aiResult.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {aiResult.links.map((lk) => (
                        <button
                          key={`${lk.href}-${lk.label}`}
                          type="button"
                          onClick={() => navigateTo(lk.href)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#0B0B10] px-2 py-1 font-mono text-[10px] font-bold text-[#C4B5FD] transition hover:border-white/25 hover:text-white"
                        >
                          {lk.label}
                          <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {loading && results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-white/60">
              Searching…
            </p>
          ) : flatList.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm text-white/65">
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
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#6E3BC2]"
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
                  <p className="px-3 pb-1.5 font-mono text-[11px] font-bold tracking-wider text-[#C4A8FF] uppercase">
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
                            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                              isActive
                                ? 'bg-[#15151A] text-white'
                                : 'text-white/85 hover:bg-white/[0.06]'
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block truncate font-heading text-sm font-semibold text-white">
                                {hit.title}
                              </span>
                              {hit.subtitle && (
                                <span className="block truncate text-xs text-white/55">
                                  {hit.subtitle}
                                </span>
                              )}
                            </span>
                            <ArrowRight
                              className="ml-3 h-4 w-4 shrink-0 text-[#C4A8FF]"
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

        <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-white/55">
          <span>↑↓ to navigate · Enter to open · Esc to close</span>
          <kbd className="rounded border border-white/[0.08] bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-white/80">
            ⌘K
          </kbd>
        </div>
      </div>
    </div>
  )
}
