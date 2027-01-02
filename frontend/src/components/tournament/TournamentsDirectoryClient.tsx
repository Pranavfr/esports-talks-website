'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  Trophy,
  X,
} from 'lucide-react'
import { Media } from '@/components/ui/Media'

export interface TournamentDirectoryCardItem {
  id: string
  slug: string
  name: string
  shortName: string | null
  status: 'live' | 'upcoming' | 'completed'
  tier: string
  bannerUrl: string | null
  logoUrl: string | null
  prizeLabel: string | null
  dateLabel: string | null
  href: string
  gameSlug?: string
  gameName?: string
  gameLogoUrl?: string | null
}

interface TournamentsDirectoryClientProps {
  gameSlug?: string
  gameName: string
  subtitle?: string
  items: TournamentDirectoryCardItem[]
  initialStatus?: string
  initialGame?: string
  showGameFilter?: boolean
}

const STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Ongoing', value: 'live' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
] as const

function MatteStatusBadge({ status }: { status: 'live' | 'upcoming' | 'completed' }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
        Ongoing
      </span>
    )
  }
  if (status === 'upcoming') {
    return (
      <span className="inline-flex items-center rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
        Upcoming
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-md border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
      Completed
    </span>
  )
}

export function TournamentsDirectoryClient({
  gameName,
  subtitle,
  items,
  initialStatus = '',
  initialGame = '',
  showGameFilter = false,
}: TournamentsDirectoryClientProps) {
  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [tierFilter, setTierFilter] = useState('')
  const [gameFilter, setGameFilter] = useState(initialGame)
  const [query, setQuery] = useState('')
  const [spotlightIndex, setSpotlightIndex] = useState(0)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const s = params.get('status')
    const g = params.get('game')
    if (s && !initialStatus) setStatusFilter(s)
    if (g && !initialGame) setGameFilter(g)
  }, [initialStatus, initialGame])

  const counts = useMemo(() => {
    let live = 0
    let upcoming = 0
    let completed = 0
    for (const item of items) {
      if (item.status === 'live') live += 1
      else if (item.status === 'upcoming') upcoming += 1
      else completed += 1
    }
    return { total: items.length, live, upcoming, completed }
  }, [items])

  const gamesList = useMemo(() => {
    if (!showGameFilter) return []
    const map = new Map<string, { slug: string; name: string; logoUrl: string | null; count: number }>()
    for (const item of items) {
      if (!item.gameSlug) continue
      const existing = map.get(item.gameSlug)
      if (existing) {
        existing.count += 1
      } else {
        map.set(item.gameSlug, {
          slug: item.gameSlug,
          name: item.gameName || item.gameSlug.toUpperCase(),
          logoUrl: item.gameLogoUrl ?? null,
          count: 1,
        })
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [items, showGameFilter])

  const tiers = useMemo(() => {
    const set = new Set<string>()
    for (const item of items) {
      if (item.tier) set.add(item.tier)
    }
    return Array.from(set)
  }, [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false
      if (tierFilter && t.tier !== tierFilter) return false
      if (gameFilter && t.gameSlug !== gameFilter) return false
      if (q) {
        const hay = `${t.name} ${t.shortName ?? ''} ${t.tier} ${t.gameName ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, statusFilter, tierFilter, gameFilter, query])

  const showSpotlight =
    !statusFilter && !tierFilter && !gameFilter && !query.trim() && filtered.length > 0
  const spotlightItems = useMemo(() => {
    if (!showSpotlight) return []
    const live = filtered.filter((t) => t.status === 'live')
    return live.length > 0 ? live : [filtered[0]]
  }, [showSpotlight, filtered])
  const safeSpotlightIndex =
    spotlightItems.length > 0 ? spotlightIndex % spotlightItems.length : 0

  useEffect(() => {
    if (spotlightItems.length <= 1) return
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [spotlightItems.length, spotlightIndex])

  const gridItems = filtered

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* MATTE EDITORIAL HERO */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0B10] p-4 text-white sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
              Competitive Circuit · {gameName}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
              {gameName} Tournaments
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs text-[#9CA3AF] sm:text-sm">
              {subtitle ?? `Live brackets, upcoming qualifiers, prize pools, and final standings across ${gameName}.`}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {[
              { label: 'Total', value: counts.total, filter: '' },
              { label: 'Ongoing', value: counts.live, filter: 'live', accent: 'text-emerald-400' },
              { label: 'Upcoming', value: counts.upcoming, filter: 'upcoming', accent: 'text-amber-300' },
              { label: 'Done', value: counts.completed, filter: 'completed', accent: 'text-zinc-300' },
            ].map((stat) => {
              const active = statusFilter === stat.filter
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setStatusFilter(stat.filter)}
                  className={`rounded-xl border px-2.5 py-2 text-left transition sm:px-4 sm:py-2.5 ${
                    active
                      ? 'border-white/30 bg-white/[0.08]'
                      : 'border-white/[0.08] bg-[#15151A] hover:border-white/20'
                  }`}
                >
                  <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase sm:text-[10px]">
                    {stat.label}
                  </p>
                  <p className={`mt-0.5 font-mono text-lg font-black tabular-nums sm:text-xl ${stat.accent ?? 'text-white'}`}>
                    {stat.value}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* FEATURED SPOTLIGHT CAROUSEL */}
      {spotlightItems.length > 0 && (
        <section
          aria-label="Ongoing tournaments spotlight"
          className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111115] text-white transition hover:border-white/[0.22]"
        >
          {/* Auto-advance progress bar */}
          {spotlightItems.length > 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-white/[0.06]"
            >
              <div
                key={safeSpotlightIndex}
                className="h-full bg-gradient-to-r from-amber-400 via-[#F5C84B] to-emerald-400"
                style={{
                  animation: 'et-spotlight-progress 4s linear forwards',
                }}
              />
            </div>
          )}
          <style>{`@keyframes et-spotlight-progress { from { width: 0%; } to { width: 100%; } }`}</style>
          <div className="grid">
            {spotlightItems.map((spotlight, idx) => {
              const isActive = idx === safeSpotlightIndex
              return (
                <Link
                  key={spotlight.id}
                  href={spotlight.href}
                  aria-hidden={!isActive}
                  tabIndex={isActive ? 0 : -1}
                  className={`group col-start-1 row-start-1 grid transition-all duration-700 ease-out md:grid-cols-[1.15fr_1fr] ${
                    isActive
                      ? 'z-10 translate-x-0 scale-100 opacity-100'
                      : 'pointer-events-none z-0 translate-x-3 scale-[1.01] opacity-0'
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.08] bg-[#0B0B10] md:aspect-auto md:min-h-[260px] md:border-r md:border-b-0">
                    {spotlight.bannerUrl && spotlight.bannerUrl !== '/hero-banner.webp' ? (
                      <Media
                        src={spotlight.bannerUrl}
                        alt={spotlight.name}
                        fallbackText={spotlight.shortName || spotlight.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        rounded="none"
                      />
                    ) : spotlight.logoUrl ? (
                      <div className="flex h-full w-full items-center justify-center bg-[#0F0E14] p-8">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={spotlight.logoUrl}
                          alt={spotlight.name}
                          className="max-h-32 max-w-[70%] object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)] transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#0F0E14] p-8">
                        <Trophy className="h-14 w-14 text-amber-300/40" aria-hidden="true" />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111115]/80 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#111115]/60"
                    />
                  </div>

                  <div className="flex flex-col justify-between p-4 pb-14 sm:p-6 sm:pb-14">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <MatteStatusBadge status={spotlight.status} />
                        {showGameFilter && spotlight.gameName && (
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-zinc-200 uppercase">
                            {spotlight.gameLogoUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={spotlight.gameLogoUrl}
                                alt={spotlight.gameName}
                                className="h-4 w-4 shrink-0 object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                              />
                            )}
                            <span>{spotlight.gameName}</span>
                          </span>
                        )}
                        {spotlight.tier && (
                          <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#C4B5FD] uppercase">
                            · {spotlight.tier}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center gap-3.5">
                        {spotlight.logoUrl && spotlight.bannerUrl && spotlight.bannerUrl !== '/hero-banner.webp' && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={spotlight.logoUrl}
                            alt=""
                            aria-hidden="true"
                            className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] sm:h-12 sm:w-12"
                          />
                        )}
                        <h2 className="font-heading text-xl font-black tracking-tight text-white uppercase transition group-hover:text-amber-200 sm:text-3xl">
                          {spotlight.name}
                        </h2>
                      </div>
                    </div>

                    <div className="mt-5 space-y-3.5">
                      <div className="grid grid-cols-2 divide-x divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#15151A]">
                        <div className="p-3">
                          <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                            Prize Pool
                          </p>
                          <p className="mt-0.5 font-mono text-base font-black text-amber-300 tabular-nums">
                            {spotlight.prizeLabel || 'TBA'}
                          </p>
                        </div>
                        <div className="p-3">
                          <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                            Schedule
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs font-bold text-zinc-200">
                            {spotlight.dateLabel || 'Dates TBA'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[#D4D4D8] uppercase">
                        <span>Open Standings &amp; Matches</span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#15151A] transition group-hover:border-white/30 group-hover:text-white">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {spotlightItems.length > 1 && (
            <div className="absolute right-4 bottom-3.5 z-20 flex items-center gap-3 sm:right-6">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Spotlight slides">
                {spotlightItems.map((item, idx) => {
                  const active = idx === safeSpotlightIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`View featured event ${idx + 1}: ${item.name}`}
                      onClick={() => setSpotlightIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        active
                          ? 'w-6 bg-amber-300'
                          : 'w-1.5 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  )
                })}
              </div>
              <div className="flex items-center gap-1">
                <span className="mr-1 font-mono text-[10px] font-bold text-[#9CA3AF] tabular-nums">
                  {safeSpotlightIndex + 1}/{spotlightItems.length}
                </span>
                <button
                  type="button"
                  aria-label="Previous featured tournament"
                  onClick={() =>
                    setSpotlightIndex(
                      (prev) => (prev - 1 + spotlightItems.length) % spotlightItems.length
                    )
                  }
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.1] bg-[#15151A] text-zinc-300 transition hover:border-white/25 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next featured tournament"
                  onClick={() =>
                    setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length)
                  }
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.1] bg-[#15151A] text-zinc-300 transition hover:border-white/25 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SEARCH & FILTER BAR */}
      <section className="rounded-2xl border border-white/[0.09] bg-[#111115] p-3.5 text-white sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs lg:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${gameName} tournaments...`}
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-9 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {showGameFilter && gamesList.length > 1 && (
              <select
                value={gameFilter}
                onChange={(e) => setGameFilter(e.target.value)}
                aria-label="Filter by game"
                className="h-10 rounded-xl border border-white/[0.1] bg-[#15151A] px-3 pr-8 font-mono text-xs font-bold text-white uppercase focus:border-[#C4B5FD]/60 focus:outline-none"
              >
                <option value="" className="bg-[#111115] text-white">
                  All Games ({gamesList.length})
                </option>
                {gamesList.map((g) => (
                  <option key={g.slug} value={g.slug} className="bg-[#111115] text-white">
                    {g.name} ({g.count})
                  </option>
                ))}
              </select>
            )}

            {tiers.length > 1 && (
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                aria-label="Filter by tier"
                className="h-10 rounded-xl border border-white/[0.1] bg-[#15151A] px-3 pr-8 font-mono text-xs font-bold text-white uppercase focus:border-[#C4B5FD]/60 focus:outline-none"
              >
                <option value="" className="bg-[#111115] text-white">
                  All Tiers
                </option>
                {tiers.map((tier) => (
                  <option key={tier} value={tier} className="bg-[#111115] text-white">
                    {tier}
                  </option>
                ))}
              </select>
            )}

            {(gameFilter || tierFilter || statusFilter || query) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('')
                  setTierFilter('')
                  setGameFilter('')
                  setQuery('')
                }}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-[#15151A] px-3 font-mono text-[10px] font-bold text-[#9CA3AF] uppercase transition hover:border-white/20 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`inline-flex h-9 shrink-0 items-center rounded-lg border px-3.5 font-mono text-[11px] font-bold uppercase transition ${
                    active
                      ? 'border-white/30 bg-white text-[#09090D]'
                      : 'border-white/[0.08] bg-[#15151A] text-[#A1A1AA] hover:border-white/20 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* TOURNAMENT GRID */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.09] bg-[#111115] p-10 text-center text-white">
          <Trophy className="mx-auto h-9 w-9 text-[#9CA3AF]/60" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-black uppercase text-white">
            No tournaments match these filters
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Reset your status, tier, or search query to view all events.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('')
              setTierFilter('')
              setGameFilter('')
              setQuery('')
            }}
            className="mt-4 inline-flex items-center rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#09090D] uppercase transition hover:bg-zinc-200"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {gridItems.map((t) => {
            const hasRealBanner = Boolean(
              t.bannerUrl && t.bannerUrl !== '/hero-banner.webp'
            )
            return (
              <Link
                key={t.id}
                href={t.href}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.22]"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
                    {hasRealBanner ? (
                      <Media
                        src={t.bannerUrl}
                        alt={t.name}
                        fallbackText={t.shortName || t.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        rounded="none"
                      />
                    ) : t.logoUrl ? (
                      <div className="flex h-full w-full items-center justify-center bg-[#0E0D14] p-5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={t.logoUrl}
                          alt={t.name}
                          loading="lazy"
                          decoding="async"
                          className="max-h-full max-w-[72%] object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#0E0D14] p-5">
                        <Trophy className="h-10 w-10 text-white/20" aria-hidden="true" />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#111115]/90 to-transparent"
                    />
                  </div>

                  <div className="p-3.5 pb-2.5">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <MatteStatusBadge status={t.status} />
                      {showGameFilter && t.gameName && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-zinc-200 uppercase">
                          {t.gameLogoUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={t.gameLogoUrl}
                              alt={t.gameName}
                              className="h-3.5 w-3.5 shrink-0 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]"
                            />
                          )}
                          <span>{t.gameName}</span>
                        </span>
                      )}
                      {t.tier && (
                        <span className="font-mono text-[9px] font-bold tracking-[0.12em] text-[#C4B5FD] uppercase">
                          · {t.tier}
                        </span>
                      )}
                    </div>
                    <h2 className="line-clamp-2 font-heading text-sm font-black leading-snug tracking-tight text-white uppercase transition group-hover:text-amber-200 sm:text-[15px]">
                      {t.name}
                    </h2>
                  </div>
                </div>

                <div className="mx-3.5 mb-3.5 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">
                      {t.prizeLabel || 'Prize TBA'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-[10px] text-[#9CA3AF]">
                      <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.dateLabel || 'Schedule TBA'}</span>
                    </p>
                  </div>
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-[#15151A] text-zinc-400 transition group-hover:border-white/25 group-hover:text-white">
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
