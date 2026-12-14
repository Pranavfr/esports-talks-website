'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Gamepad2,
  Monitor,
  Radio,
  Search,
  Smartphone,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import {
  GameTransitionOverlay,
  type ActiveGameTransition,
  type GameTransitionMode,
} from '@/components/game-transition-overlay'
import { Media } from '@/components/ui/media'

export interface HomeGameHighlight {
  label: string
  href: string
  isLive?: boolean
}

export interface HomeGameTile {
  id: string
  slug: string
  name: string
  shortName: string
  logoUrl: string | null
  bannerUrl: string | null
  accentColor: string
  platformType: 'mobile' | 'pc' | 'console' | 'cross_platform'
  regionFocus: string
  transitionAnimation: GameTransitionMode
  transitionVideoUrl: string | null
  transitionDurationMs: number
  tournamentsCount: number
  teamsCount: number
  playersCount: number
  entryCount: number
  highlights: HomeGameHighlight[]
}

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

export function HomeSearchButton({ placeholder }: { placeholder: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(new Event('esportstalks:open-search'))
      }}
      className="group flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[14px] border border-[#2E3A54] bg-[#0B0E14]/90 px-4 text-left text-xs text-[#9AA6BF] shadow-inner transition hover:border-[#C6F135]/70 hover:bg-[#101622] sm:text-sm"
    >
      <span className="flex min-w-0 items-center gap-3">
        <Search className="h-4.5 w-4.5 shrink-0 text-[#C6F135] transition group-hover:scale-110" />
        <span className="truncate">{placeholder}</span>
      </span>
      <kbd className="hidden shrink-0 rounded-md border border-[#232B3D] bg-[#141925] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#9AA6BF] sm:inline-block">
        ⌘K
      </kbd>
    </button>
  )
}

export function HomeGamesExplorer({
  siteName,
  siteLogoUrl,
  tagline,
  liveBanner,
  games,
}: {
  siteName: string
  siteLogoUrl: string | null
  tagline: string
  liveBanner: { label: string; href: string } | null
  games: HomeGameTile[]
}) {
  const router = useRouter()
  const [platform, setPlatform] = useState<'all' | 'mobile' | 'pc' | 'cross_platform'>('all')
  const [selectedScope, setSelectedScope] = useState<string>('')
  const [query, setQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [searchResults, setSearchResults] = useState<SearchPayload>({})
  const [searchLoading, setSearchLoading] = useState(false)
  const [activeTransition, setActiveTransition] = useState<ActiveGameTransition | null>(null)
  const searchBoxRef = useRef<HTMLDivElement | null>(null)

  const counts = useMemo(() => {
    let mobile = 0
    let pc = 0
    let cross = 0
    for (const g of games) {
      if (g.platformType === 'mobile') mobile += 1
      else if (g.platformType === 'pc') pc += 1
      else cross += 1
    }
    return { all: games.length, mobile, pc, cross }
  }, [games])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return games.filter((g) => {
      if (selectedScope && g.slug !== selectedScope) return false
      if (platform !== 'all' && g.platformType !== platform) return false
      if (!q) return true
      return (
        g.name.toLowerCase().includes(q) ||
        g.shortName.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        g.highlights.some((h) => h.label.toLowerCase().includes(q))
      )
    })
  }, [games, platform, selectedScope, query])

  // Live API search dropdown when user types in landing search bar
  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setSearchLoading(true)
      try {
        const params = new URLSearchParams({ q: trimmed })
        if (selectedScope) params.set('game', selectedScope)
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        })
        if (res.ok) {
          setSearchResults((await res.json()) as SearchPayload)
        }
      } catch {
        // abort ignored
      } finally {
        setSearchLoading(false)
      }
    }, 160)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, selectedScope])

  useEffect(() => {
    function handleOutsideClick(e: globalThis.MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const launchGame = useCallback(
    (g: HomeGameTile) => {
      const href = `/${g.slug}`
      router.prefetch(href)

      const hasCustomVideo = Boolean(g.transitionVideoUrl?.trim())
      const durationMs = g.transitionDurationMs ?? 0
      if (g.transitionAnimation === 'none' && !hasCustomVideo && durationMs === 0) {
        router.push(href)
        return
      }

      setActiveTransition({
        slug: g.slug,
        name: g.name,
        shortName: g.shortName,
        logoUrl: g.logoUrl,
        accentColor: g.accentColor,
        mode: g.transitionAnimation || 'warp',
        videoUrl: g.transitionVideoUrl,
        durationMs,
      })
    },
    [router]
  )

  const handleGameLinkClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>, g: HomeGameTile) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return
      }
      e.preventDefault()
      launchGame(g)
    },
    [launchGame]
  )

  const handleTransitionComplete = useCallback(
    (slug: string) => {
      router.push(`/${slug}`)
      window.setTimeout(() => {
        setActiveTransition(null)
      }, 4000)
    },
    [router]
  )

  const dropdownGroups = useMemo(
    () =>
      [
        { label: 'Games', items: searchResults.games ?? [] },
        { label: 'Players', items: searchResults.players ?? [] },
        { label: 'Teams', items: searchResults.teams ?? [] },
        { label: 'Organizations', items: searchResults.orgs ?? [] },
        { label: 'Tournaments', items: searchResults.tournaments ?? [] },
        { label: 'Creators', items: searchResults.creators ?? [] },
        { label: 'News', items: searchResults.articles ?? [] },
      ].filter((grp) => grp.items.length > 0),
    [searchResults]
  )

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (filtered.length === 1 && query.trim()) {
      launchGame(filtered[0])
      return
    }
    if (selectedScope && !query.trim()) {
      const scoped = games.find((g) => g.slug === selectedScope)
      if (scoped) {
        launchGame(scoped)
        return
      }
    }
    const firstHit = dropdownGroups[0]?.items[0]
    if (firstHit) {
      const matchedGame = games.find((g) => firstHit.href === `/${g.slug}`)
      if (matchedGame) {
        launchGame(matchedGame)
      } else {
        router.push(firstHit.href)
      }
    }
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <GameTransitionOverlay
        target={activeTransition}
        onComplete={handleTransitionComplete}
      />

      {/* CENTERED ESPORTSTALKS PORTAL HEADER + SCOPED SEARCH */}
      <section className="relative overflow-visible rounded-[24px] border border-[#232B3D] bg-gradient-to-b from-[#131927]/95 via-[#0E131E] to-[#0B0E14] px-4 py-8 text-center sm:px-8 sm:py-12">
        <div
          aria-hidden="true"
          className="tactical-grid pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-52 w-[420px] -translate-x-1/2 rounded-full bg-[#C6F135]/10 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center space-y-5">
          {liveBanner && (
            <Link
              href={liveBanner.href}
              className="inline-flex items-center gap-2 rounded-full border border-[#FF5A36]/40 bg-[#FF5A36]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FF876C] transition hover:bg-[#FF5A36]/20"
            >
              <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
              <span>LIVE: {liveBanner.label}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}

          {/* Brand Emblem + Wordmark */}
          <div className="flex items-center justify-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C6F135]/40 bg-[#141925] p-1 shadow-[0_0_28px_rgba(198,241,53,0.22)] sm:h-14 sm:w-14">
              <Media
                src={siteLogoUrl}
                alt={siteName}
                slug="esportstalks-portal"
                fallbackText="ET"
                variant="logo"
                className="h-full w-full rounded-xl border-0"
                sizes="56px"
              />
            </div>
            <h1 className="font-graphic text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              <span className="text-gradient-kinetic">{siteName}</span>
            </h1>
          </div>

          <p className="max-w-xl text-sm font-medium text-[#9AA6BF] sm:text-base">
            {tagline || 'Your interactive esports arena. Pick any game to launch rosters, orgs, live standings, videos & Codex.'}
          </p>

          {/* Scoped Omni-Search Bar (Unique Cyber Frame) */}
          <div ref={searchBoxRef} className="relative w-full max-w-2xl text-left">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-2 rounded-2xl border border-[#2D3852] bg-[#0B0E14]/95 p-1.5 shadow-[0_18px_50px_-15px_rgba(0,0,0,0.85)] focus-within:border-[#C6F135]/70 sm:flex-row sm:items-center sm:gap-1.5"
            >
              {/* Game Scope Dropdown */}
              <div className="relative shrink-0 sm:w-44">
                <select
                  aria-label="Filter search by game"
                  value={selectedScope}
                  onChange={(e) => setSelectedScope(e.target.value)}
                  className="min-h-[44px] w-full appearance-none rounded-xl border border-[#232B3D] bg-[#141925] pl-3.5 pr-8 text-xs font-semibold text-[#E8ECF4] focus:border-[#C6F135] focus:outline-none"
                >
                  <option value="">All Games ({games.length})</option>
                  {games.map((g) => (
                    <option key={g.id} value={g.slug}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9AA6BF]" />
              </div>

              {/* Search Input */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA6BF]" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    const nextVal = e.target.value
                    setQuery(nextVal)
                    setSearchFocused(true)
                    if (!nextVal.trim()) {
                      setSearchResults({})
                      setSearchLoading(false)
                    }
                  }}
                  placeholder={
                    selectedScope
                      ? `Search inside ${games.find((g) => g.slug === selectedScope)?.shortName ?? 'game'}...`
                      : 'Search any game, player, org, tournament, or Codex...'
                  }
                  className="min-h-[44px] w-full rounded-xl bg-transparent pl-9 pr-8 text-sm text-[#E8ECF4] placeholder-[#6B7894] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery('')
                      setSearchResults({})
                      setSearchLoading(false)
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#9AA6BF] hover:bg-[#1C2333] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#C6F135] px-5 text-xs font-extrabold uppercase tracking-wider text-[#0B0E14] transition hover:brightness-95 active:scale-[0.98]"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Explore</span>
              </button>
            </form>

            {/* Instant Search Results Dropdown */}
            {searchFocused && query.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-[#2D3852] bg-[#0F1420]/98 p-3 shadow-2xl backdrop-blur-xl">
                {searchLoading && dropdownGroups.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#9AA6BF]">
                    Searching EsportsTalks arena database...
                  </p>
                ) : dropdownGroups.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#9AA6BF]">
                    No direct hits for &ldquo;{query}&rdquo; — filtered game tiles shown below.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {dropdownGroups.map((grp) => (
                      <div key={grp.label}>
                        <p className="px-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#9AA6BF]">
                          {grp.label}
                        </p>
                        <div className="space-y-1">
                          {grp.items.map((item, idx) => {
                            const matchedGame = games.find((g) => item.href === `/${g.slug}`)
                            return (
                              <Link
                                key={`${grp.label}-${item.href}-${idx}`}
                                href={item.href}
                                onClick={(e) => {
                                  setSearchFocused(false)
                                  if (matchedGame) handleGameLinkClick(e, matchedGame)
                                }}
                                className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-[#1C2333]"
                              >
                                <span className="truncate text-xs font-semibold text-[#E8ECF4]">
                                  {item.title}
                                </span>
                                <span className="shrink-0 font-mono text-[11px] text-[#9AA6BF]">
                                  {item.subtitle}
                                </span>
                              </Link>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Platform Filter Pills */}
          <div className="no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pt-1">
            {(
              [
                { key: 'all', label: `All Games (${counts.all})`, icon: Gamepad2 },
                { key: 'mobile', label: `Mobile (${counts.mobile})`, icon: Smartphone },
                { key: 'pc', label: `PC (${counts.pc})`, icon: Monitor },
                { key: 'cross_platform', label: `Cross-Platform (${counts.cross})`, icon: Gamepad2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              const active = platform === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPlatform(tab.key)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                    active
                      ? 'border-transparent bg-[#C6F135] text-[#0B0E14] shadow-sm'
                      : 'border-[#232B3D] bg-[#141925]/85 text-[#9AA6BF] hover:border-[#3A4763] hover:text-[#E8ECF4]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* ALL SUPPORTED GAMES PORTAL CARDS */}
      <section aria-label="All esports games directory" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C6F135]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#E8ECF4] sm:text-base">
              Select a Game Arena
            </h2>
          </div>
          <span className="font-mono text-xs text-[#9AA6BF]">
            Showing {filtered.length} of {games.length} titles
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[18px] border border-[#232B3D] bg-[#141925] p-10 text-center text-sm text-[#9AA6BF]">
            No games matched your current filter.{' '}
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setPlatform('all')
                setSelectedScope('')
              }}
              className="font-semibold text-[#C6F135] hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((g) => {
              const accent = g.accentColor || '#C6F135'
              const PlatformIcon = g.platformType === 'mobile' ? Smartphone : Monitor

              return (
                <article
                  key={g.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#232B3D] bg-[#111622] transition duration-200 hover:-translate-y-0.5 hover:border-[#3E4E70] hover:bg-[#151C2B] hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.85)]"
                >
                  {/* Unique Left Accent Laser Spine */}
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full transition-all duration-200 group-hover:top-0 group-hover:bottom-0"
                    style={{ backgroundColor: accent }}
                  />

                  {/* Clickable Top Game Stage */}
                  <Link
                    href={`/${g.slug}`}
                    onClick={(e) => handleGameLinkClick(e, g)}
                    className="relative block overflow-hidden border-b border-[#1E2638] px-5 py-4"
                  >
                    {/* Ambient radial wash from game accent */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-25 transition group-hover:opacity-40"
                      style={{
                        background: `radial-gradient(circle at 85% 20%, ${accent}55 0%, transparent 65%)`,
                      }}
                    />

                    <div className="relative flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div
                          className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border bg-[#0B0E14] p-1 shadow-md transition group-hover:scale-105"
                          style={{ borderColor: `${accent}66` }}
                        >
                          <Media
                            src={g.logoUrl}
                            alt={g.name}
                            slug={g.slug}
                            fallbackText={g.shortName}
                            variant="logo"
                            className="h-full w-full rounded-xl border-0"
                            sizes="52px"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0B0E14]"
                              style={{ backgroundColor: accent }}
                            >
                              {g.shortName}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded border border-[#232B3D] bg-[#0B0E14]/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#9AA6BF]">
                              <PlatformIcon className="h-2.5 w-2.5" aria-hidden="true" />
                              {g.platformType === 'cross_platform' ? 'CROSS' : g.platformType}
                            </span>
                          </div>
                          <h3 className="mt-1.5 truncate font-display text-lg font-extrabold tracking-tight text-white group-hover:text-[#C6F135]">
                            {g.name}
                          </h3>
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* Middle Telemetry + Highlights */}
                  <div className="flex flex-1 flex-col justify-between gap-3 px-5 py-3.5">
                    {g.highlights.length > 0 ? (
                      <ul className="space-y-1.5">
                        {g.highlights.map((item, idx) => (
                          <li key={`${g.slug}-${item.href}-${idx}`}>
                            <Link
                              href={item.href}
                              className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs font-medium text-[#B8C4DA] transition hover:bg-[#1B2335] hover:text-white"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                    item.isLive ? 'bg-[#FF5A36] animate-pulse' : 'bg-[#38BDF8]'
                                  }`}
                                />
                                <span className="truncate">{item.label}</span>
                              </span>
                              <ArrowRight className="h-3 w-3 shrink-0 opacity-40" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <Link
                        href={`/${g.slug}`}
                        onClick={(e) => handleGameLinkClick(e, g)}
                        className="rounded-xl border border-dashed border-[#232B3D] bg-[#0B0E14]/50 px-3 py-2.5 text-xs text-[#9AA6BF] transition hover:border-[#3A4763] hover:text-[#E8ECF4]"
                      >
                        Enter {g.shortName} hub for tournaments, orgs, players, creators &amp; Codex specs.
                      </Link>
                    )}

                    {/* Mini Live Counts Strip */}
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#0B0E14]/70 px-2.5 py-2 text-center font-mono text-[11px]">
                      <div>
                        <span className="block font-bold text-[#E8ECF4]">
                          {g.tournamentsCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#7E8BA6]">
                          <Trophy className="h-2.5 w-2.5" /> Events
                        </span>
                      </div>
                      <div className="border-x border-[#1E2638]">
                        <span className="block font-bold text-[#C6F135]">
                          {g.playersCount + g.teamsCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#7E8BA6]">
                          <Users className="h-2.5 w-2.5" /> Roster
                        </span>
                      </div>
                      <div>
                        <span className="block font-bold text-[#38BDF8]">
                          {g.entryCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#7E8BA6]">
                          <BookOpen className="h-2.5 w-2.5" /> Codex
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Launcher */}
                  <div className="flex items-center justify-between border-t border-[#1E2638] bg-[#0D111A] px-5 py-2.5 text-xs">
                    <Link
                      href={`/${g.slug}/codex`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 font-mono text-[11px] font-semibold text-[#38BDF8] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{g.entryCount} Codex</span>
                    </Link>

                    <Link
                      href={`/${g.slug}`}
                      onClick={(e) => handleGameLinkClick(e, g)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#1A2233] px-3 text-xs font-bold text-[#E8ECF4] transition group-hover:bg-[#C6F135] group-hover:text-[#0B0E14]"
                    >
                      <span>Enter Arena</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
