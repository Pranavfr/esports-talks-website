'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Search,
  Sparkles,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react'
import { Media } from '@/components/ui/Media'

export interface TransferCardItem {
  id: string
  gameSlug?: string
  gameName?: string
  playerIgn: string
  playerSlug: string
  playerHref: string
  playerPhotoUrl?: string | null
  playerRole?: string | null
  fromTeamName: string | null
  fromTeamLogoUrl?: string | null
  toTeamName: string | null
  toTeamLogoUrl?: string | null
  transferType: string
  credibility: string
  announcedLabel: string | null
  sourceUrl?: string | null
}

export interface TransferGameOption {
  slug: string
  name: string
  count: number
}

interface RostermaniaWireClientProps {
  gameName: string
  items: TransferCardItem[]
  initialType?: string
  initialGame?: string
  gameOptions?: TransferGameOption[]
}

const TYPE_TABS = [
  { label: 'All Moves', value: '' },
  { label: 'Signed', value: 'signed' },
  { label: 'Released', value: 'released' },
  { label: 'Loan', value: 'loan' },
  { label: 'Rumour', value: 'rumour' },
] as const

function getMoveTheme(transferType: string, credibility: string) {
  const isRumour = credibility.toLowerCase().includes('rumo')
  const t = transferType.toLowerCase()
  if (isRumour) {
    return {
      badge: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
      rail: 'from-amber-400/70 via-amber-500/30 to-transparent',
      arrow: 'border-amber-400/40 bg-amber-500/20 text-amber-300',
      icon: HelpCircle,
      label: 'Rumour',
    }
  }
  if (t === 'released' || t === 'benched' || t === 'retired') {
    return {
      badge: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
      rail: 'from-rose-400/70 via-rose-500/30 to-transparent',
      arrow: 'border-rose-400/40 bg-rose-500/20 text-rose-300',
      icon: UserMinus,
      label: transferType,
    }
  }
  if (t === 'loan') {
    return {
      badge: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-300',
      rail: 'from-cyan-400/70 via-cyan-500/30 to-transparent',
      arrow: 'border-cyan-400/40 bg-cyan-500/20 text-cyan-300',
      icon: ArrowLeftRight,
      label: 'Loan',
    }
  }
  return {
    badge: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
    rail: 'from-emerald-400/70 via-emerald-500/30 to-transparent',
    arrow: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300',
    icon: UserPlus,
    label: transferType || 'Signed',
  }
}

const PAGE_SIZE = 24

export function RostermaniaWireClient({
  gameName,
  items,
  initialType = '',
  initialGame = '',
  gameOptions = [],
}: RostermaniaWireClientProps) {
  const [typeFilter, setTypeFilter] = useState(initialType.toLowerCase())
  const [gameFilter, setGameFilter] = useState(initialGame.toLowerCase())
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const t = sp.get('type')
    const g = sp.get('game')
    if (t && !initialType) setTypeFilter(t.toLowerCase())
    if (g && !initialGame) setGameFilter(g.toLowerCase())
  }, [initialType, initialGame])

  const activeGameLabel = useMemo(() => {
    if (!gameFilter) return gameName
    return gameOptions.find((g) => g.slug === gameFilter)?.name ?? gameFilter.toUpperCase()
  }, [gameFilter, gameName, gameOptions])

  const gameScopedItems = useMemo(() => {
    if (!gameFilter) return items
    return items.filter((tr) => (tr.gameSlug ?? '').toLowerCase() === gameFilter)
  }, [items, gameFilter])

  const counts = useMemo(() => {
    let confirmed = 0
    let rumours = 0
    let releases = 0
    for (const tr of gameScopedItems) {
      if (tr.credibility.toLowerCase().includes('rumo')) rumours += 1
      else confirmed += 1
      if (tr.transferType.toLowerCase() === 'released') releases += 1
    }
    return { total: gameScopedItems.length, confirmed, rumours, releases }
  }, [gameScopedItems])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return gameScopedItems.filter((tr) => {
      if (typeFilter === 'rumour') {
        if (!tr.credibility.toLowerCase().includes('rumo')) return false
      } else if (typeFilter === 'confirmed') {
        if (tr.credibility.toLowerCase().includes('rumo')) return false
      } else if (typeFilter) {
        if (tr.transferType.toLowerCase() !== typeFilter) return false
      }
      if (q) {
        const hay = `${tr.playerIgn} ${tr.fromTeamName ?? 'free agent'} ${tr.toTeamName ?? 'free agent'} ${tr.transferType} ${tr.gameName ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [gameScopedItems, typeFilter, query])

  const visibleItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  )
  const hasMore = visibleItems.length < filtered.length
  const hasActiveFilters = Boolean(typeFilter || gameFilter || query.trim())

  return (
    <div className="space-y-6">
      {/* HERO */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
              Rostermania Wire · {activeGameLabel}
            </span>
            <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {activeGameLabel} Transfers
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/70">
              Verified signings, loan spells, releases, and reported roster moves across {activeGameLabel}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
            {[
              { label: 'Total', value: counts.total, filter: '' },
              { label: 'Confirmed', value: counts.confirmed, filter: 'confirmed', accent: 'text-emerald-300' },
              { label: 'Rumours', value: counts.rumours, filter: 'rumour', accent: 'text-amber-300' },
              { label: 'Releases', value: counts.releases, filter: 'released', accent: 'text-rose-300' },
            ].map((stat) => {
              const active = typeFilter === stat.filter
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setTypeFilter(stat.filter)}
                  className={`rounded-2xl border px-3 py-2 text-left transition sm:px-4 sm:py-2.5 ${
                    active
                      ? 'border-[#8E5CF6] bg-[#15151A]'
                      : 'border-white/[0.08] bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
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

      {/* SEARCH & FILTER BAR */}
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
                placeholder="Search player or team..."
                className="h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.05] pr-9 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setVisibleCount(PAGE_SIZE)
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {gameOptions.length > 1 && (
              <select
                value={gameFilter}
                onChange={(e) => {
                  setGameFilter(e.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
                aria-label="Filter by game"
                className="h-10 rounded-xl border border-white/[0.08] bg-[#18181F] px-3 font-mono text-xs font-semibold text-white focus:border-[#8E5CF6] focus:outline-none"
              >
                <option value="">All Games ({items.length})</option>
                {gameOptions.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.name} ({g.count})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {TYPE_TABS.map((tab) => {
              const active = typeFilter === tab.value
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setTypeFilter(tab.value)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                      : 'border-white/[0.08] bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('')
                  setGameFilter('')
                  setQuery('')
                  setVisibleCount(PAGE_SIZE)
                }}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-white/[0.12] px-3 py-1.5 font-mono text-[11px] font-bold text-[#C4A8FF] transition hover:bg-white/[0.08]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        {gameOptions.length > 1 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.07] pt-3">
            <button
              type="button"
              onClick={() => {
                setGameFilter('')
                setVisibleCount(PAGE_SIZE)
              }}
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition ${
                !gameFilter
                  ? 'border-[#8E5CF6] bg-[#5B2FA3]/80 text-white'
                  : 'border-white/[0.07] bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white'
              }`}
            >
              <span>All</span>
              <span className="text-[10px] text-white/60 tabular-nums">{items.length}</span>
            </button>
            {gameOptions.slice(0, 12).map((g) => {
              const active = gameFilter === g.slug
              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => {
                    setGameFilter(g.slug)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3]/80 text-white'
                      : 'border-white/[0.07] bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span>{g.name}</span>
                  <span className="text-[10px] text-white/60 tabular-nums">{g.count}</span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* TRANSFER TICKET CARDS */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-10 text-center text-white">
          <ArrowLeftRight className="mx-auto h-9 w-9 text-[#C4A8FF]/70" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-extrabold text-white">
            No roster moves match these filters
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Reset the game, move type, or search query to view all transfers.
          </p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter('')
              setGameFilter('')
              setQuery('')
              setVisibleCount(PAGE_SIZE)
            }}
            className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleItems.map((tr) => {
            const theme = getMoveTheme(tr.transferType, tr.credibility)
            const MoveIcon = theme.icon
            const isConfirmed = !tr.credibility.toLowerCase().includes('rumo')

            return (
              <article
                key={tr.id}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-xl transition hover:border-[#C4B5FD]/30 hover:bg-[#100A1E]/90"
              >
                {/* Top Color Accent Rail */}
                <div className={`h-1 w-full bg-gradient-to-r ${theme.rail}`} />

                <div className="p-5">
                  {/* Top Status & Date Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wider uppercase ${theme.badge}`}
                      >
                        <MoveIcon className="h-3 w-3" aria-hidden="true" />
                        {theme.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white/75">
                        {isConfirmed ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
                        )}
                        {tr.credibility}
                      </span>
                    </div>

                    {tr.announcedLabel && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-white/55">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {tr.announcedLabel}
                      </span>
                    )}
                  </div>

                  {/* Player Identity */}
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <Link
                      href={tr.playerHref}
                      className="flex min-w-0 items-center gap-3"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926]">
                        <Media
                          src={tr.playerPhotoUrl}
                          alt={tr.playerIgn}
                          fallbackText={tr.playerIgn}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-cover object-top"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate font-heading text-lg font-extrabold text-white transition group-hover:text-[#C4A8FF]">
                          {tr.playerIgn}
                        </h2>
                        <p className="font-mono text-[11px] font-semibold text-white/55">
                          {tr.playerRole || 'Esports Athlete'}
                        </p>
                      </div>
                    </Link>

                    {tr.sourceUrl && (
                      <a
                        href={tr.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-[11px] font-bold text-[#C4A8FF] transition hover:border-[#8E5CF6] hover:bg-[#15151A] hover:text-white"
                      >
                        Source
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Boarding-Pass Transfer Route: FROM -> TO */}
                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#120926] p-1">
                        {tr.fromTeamLogoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={tr.fromTeamLogoUrl}
                            alt=""
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono text-[10px] font-bold text-white/45">
                            FA
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-wider text-white/40 uppercase">
                          From
                        </p>
                        <p className="truncate text-xs font-bold text-white/80">
                          {tr.fromTeamName ?? 'Free Agent'}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${theme.arrow}`}
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="flex min-w-0 items-center justify-end gap-2.5 text-right">
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold tracking-wider text-white/40 uppercase">
                          To
                        </p>
                        <p className="truncate text-xs font-extrabold text-white">
                          {tr.toTeamName ?? 'Free Agent'}
                        </p>
                      </div>
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#120926] p-1">
                        {tr.toTeamLogoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={tr.toTeamLogoUrl}
                            alt=""
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono text-[10px] font-bold text-white/45">
                            FA
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
          </div>
          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-white transition hover:border-[#8E5CF6] hover:bg-[#1E1B2E]"
              >
                Load More ({filtered.length - visibleItems.length} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
