'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  Calendar,
  Radio,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'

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
  { label: 'Live', value: 'live' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
] as const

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
  const spotlight = showSpotlight ? filtered[0] : null
  const gridItems = spotlight ? filtered.slice(1) : filtered

  return (
    <div className="space-y-6">
      {/* HERO CIRCUIT HEADER */}
      <header className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <Trophy className="h-3 w-3" aria-hidden="true" />
              Competitive Circuit · {gameName}
            </span>
            <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {gameName} Tournaments
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/70">
              {subtitle ?? `Live brackets, upcoming qualifiers, prize pools, and final standings across ${gameName}.`}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {[
              { label: 'Total', value: counts.total, filter: '' },
              { label: 'Live', value: counts.live, filter: 'live', accent: 'text-rose-300' },
              { label: 'Upcoming', value: counts.upcoming, filter: 'upcoming', accent: 'text-[#C4A8FF]' },
              { label: 'Done', value: counts.completed, filter: 'completed', accent: 'text-emerald-300' },
            ].map((stat) => {
              const active = statusFilter === stat.filter
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setStatusFilter(stat.filter)}
                  className={`rounded-2xl border px-3 py-2 text-left transition sm:px-4 sm:py-2.5 ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/35'
                      : 'border-white/12 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  <p className="font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
                    {stat.label}
                  </p>
                  <p className={`mt-0.5 font-heading text-lg font-extrabold sm:text-xl ${stat.accent ?? 'text-white'}`}>
                    {stat.value}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* SPOTLIGHT TOURNAMENT */}
      {spotlight && (
        <Link
          href={spotlight.href}
          className="group relative grid overflow-hidden rounded-3xl border border-[#8E5CF6]/45 bg-[#0B0814]/85 text-white shadow-2xl backdrop-blur-xl transition hover:border-[#A855F7] md:grid-cols-[1.15fr_1fr]"
        >
          <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-[#120926] md:aspect-auto md:min-h-[240px] md:border-r md:border-b-0">
            {spotlight.bannerUrl && spotlight.bannerUrl !== '/hero-banner.png' ? (
              <Media
                src={spotlight.bannerUrl}
                alt={spotlight.name}
                fallbackText={spotlight.shortName || spotlight.name}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                rounded="none"
              />
            ) : spotlight.logoUrl ? (
              <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(142,92,246,0.28),rgba(11,8,20,0.96))] p-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={spotlight.logoUrl}
                  alt={spotlight.name}
                  className="max-h-32 max-w-[70%] object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            ) : (
              <Media
                src="/Tournament Pass and Trophy.jpg"
                alt={spotlight.name}
                fallbackText={spotlight.shortName || spotlight.name}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                rounded="none"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0814]/85 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#0B0814]/60"
            />
            <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C4A8FF]/35 bg-[#0B0814]/80 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase backdrop-blur-md">
                {spotlight.status === 'live' ? (
                  <Radio className="h-3 w-3 animate-pulse text-rose-400" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                )}
                Featured Event
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-5 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={spotlight.status} />
                {showGameFilter && spotlight.gameName && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white uppercase">
                    {spotlight.gameLogoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={spotlight.gameLogoUrl} alt="" className="h-3.5 w-3.5 rounded-xs object-contain" />
                    )}
                    {spotlight.gameName}
                  </span>
                )}
                <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                  {spotlight.tier}
                </span>
              </div>
              <h2 className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-white transition group-hover:text-[#C4A8FF] sm:text-3xl">
                {spotlight.name}
              </h2>
            </div>

            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                    Prize Pool
                  </p>
                  <p className="mt-0.5 font-heading text-base font-extrabold text-emerald-300">
                    {spotlight.prizeLabel || 'TBA'}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                    Schedule
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs font-semibold text-white/85">
                    {spotlight.dateLabel || 'Dates TBA'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-[#C4A8FF]">
                <span>Open Standings &amp; Matches</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] transition group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* SEARCH & FILTERS */}
      <section className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-4 text-white backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${gameName} tournaments...`}
              className="w-full rounded-xl border border-white/15 bg-white/[0.05] py-2.5 pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                      : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        {showGameFilter && gamesList.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
            <span className="mr-1 font-mono text-[10px] font-bold tracking-wider text-white/45 uppercase">
              Game:
            </span>
            <button
              type="button"
              onClick={() => setGameFilter('')}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                gameFilter === ''
                  ? 'border-[#8E5CF6] bg-[#5B2FA3]/60 text-white'
                  : 'border-white/12 bg-white/[0.03] text-white/65 hover:text-white'
              }`}
            >
              All Games
            </button>
            {gamesList.map((g) => {
              const active = gameFilter === g.slug
              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => setGameFilter(active ? '' : g.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/60 text-white'
                      : 'border-white/12 bg-white/[0.03] text-white/65 hover:text-white'
                  }`}
                >
                  {g.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={g.logoUrl} alt="" className="h-3.5 w-3.5 rounded-xs object-contain" />
                  )}
                  {g.name}
                  <span className="text-white/45">{g.count}</span>
                </button>
              )
            })}
          </div>
        )}

        {tiers.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
            <span className="mr-1 font-mono text-[10px] font-bold tracking-wider text-white/45 uppercase">
              Tier:
            </span>
            <button
              type="button"
              onClick={() => setTierFilter('')}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                tierFilter === ''
                  ? 'border-[#8E5CF6] bg-[#5B2FA3]/60 text-white'
                  : 'border-white/12 bg-white/[0.03] text-white/65 hover:text-white'
              }`}
            >
              All Tiers
            </button>
            {tiers.map((tier) => {
              const active = tierFilter === tier
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(active ? '' : tier)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/60 text-white'
                      : 'border-white/12 bg-white/[0.03] text-white/65 hover:text-white'
                  }`}
                >
                  {tier}
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* TOURNAMENT GRID */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-10 text-center text-white backdrop-blur-xl">
          <Trophy className="mx-auto h-9 w-9 text-[#C4A8FF]/70" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-extrabold text-white">
            No tournaments match these filters
          </h2>
          <p className="mt-1 text-sm text-white/65">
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
            className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {gridItems.map((t) => {
            const hasRealBanner = Boolean(
              t.bannerUrl && t.bannerUrl !== '/hero-banner.png'
            )
            return (
              <Link
                key={t.id}
                href={t.href}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/75 text-white shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#0B0814]/90"
              >
                <div>
                  <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-[#120926]">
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
                      <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(142,92,246,0.22),rgba(11,8,20,0.96))] p-6">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={t.logoUrl}
                          alt={t.name}
                          className="max-h-full max-w-[75%] object-contain transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <Media
                        src="/Tournament Pass and Trophy.jpg"
                        alt={t.name}
                        fallbackText={t.shortName || t.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        rounded="none"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0B0814]/90 to-transparent"
                    />
                    <div className="absolute top-3 left-3">
                      <StatusPill status={t.status} />
                    </div>
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      {showGameFilter && t.gameName && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0B0814]/80 px-2 py-0.5 font-mono text-[10px] font-bold text-white uppercase backdrop-blur-md">
                          {t.gameLogoUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={t.gameLogoUrl} alt="" className="h-3 w-3 rounded-xs object-contain" />
                          )}
                          {t.gameName}
                        </span>
                      )}
                      <span className="rounded-md border border-white/15 bg-[#0B0814]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase backdrop-blur-md">
                        {t.tier}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 pb-3">
                    <h2 className="line-clamp-2 font-heading text-lg font-extrabold leading-snug text-white transition group-hover:text-[#C4A8FF]">
                      {t.name}
                    </h2>
                  </div>
                </div>

                <div className="mx-5 mb-5 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-emerald-300">
                      {t.prizeLabel || 'Prize TBA'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] text-white/55">
                      <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.dateLabel || 'Schedule TBA'}</span>
                    </p>
                  </div>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/75 transition group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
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
