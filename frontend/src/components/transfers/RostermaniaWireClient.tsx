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

interface RostermaniaWireClientProps {
  gameName: string
  items: TransferCardItem[]
  initialType?: string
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

export function RostermaniaWireClient({
  gameName,
  items,
  initialType = '',
}: RostermaniaWireClientProps) {
  const [typeFilter, setTypeFilter] = useState(initialType.toLowerCase())
  const [query, setQuery] = useState('')

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type')
    if (t && !initialType) setTypeFilter(t.toLowerCase())
  }, [initialType])

  const counts = useMemo(() => {
    let confirmed = 0
    let rumours = 0
    let releases = 0
    for (const tr of items) {
      if (tr.credibility.toLowerCase().includes('rumo')) rumours += 1
      else confirmed += 1
      if (tr.transferType.toLowerCase() === 'released') releases += 1
    }
    return { total: items.length, confirmed, rumours, releases }
  }, [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((tr) => {
      if (typeFilter === 'rumour') {
        if (!tr.credibility.toLowerCase().includes('rumo')) return false
      } else if (typeFilter === 'confirmed') {
        if (tr.credibility.toLowerCase().includes('rumo')) return false
      } else if (typeFilter) {
        if (tr.transferType.toLowerCase() !== typeFilter) return false
      }
      if (q) {
        const hay = `${tr.playerIgn} ${tr.fromTeamName ?? 'free agent'} ${tr.toTeamName ?? 'free agent'} ${tr.transferType}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, typeFilter, query])

  return (
    <div className="space-y-6">
      {/* HERO */}
      <header className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
              Rostermania Wire · {gameName}
            </span>
            <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {gameName} Transfers
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/70">
              Verified signings, loan spells, releases, and reported roster moves across {gameName}.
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

      {/* SEARCH & FILTER BAR */}
      <section className="flex flex-col gap-3 rounded-3xl border border-white/15 bg-[#0B0814]/75 p-4 text-white backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player or team..."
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
          {TYPE_TABS.map((tab) => {
            const active = typeFilter === tab.value
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setTypeFilter(tab.value)}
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
      </section>

      {/* TRANSFER TICKET CARDS */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-10 text-center text-white backdrop-blur-xl">
          <ArrowLeftRight className="mx-auto h-9 w-9 text-[#C4A8FF]/70" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-extrabold text-white">
            No roster moves match these filters
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Reset the move type or search query to view all transfers.
          </p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter('')
              setQuery('')
            }}
            className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((tr) => {
            const theme = getMoveTheme(tr.transferType, tr.credibility)
            const MoveIcon = theme.icon
            const isConfirmed = !tr.credibility.toLowerCase().includes('rumo')

            return (
              <article
                key={tr.id}
                className="group relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl transition hover:border-[#8E5CF6]/70 hover:bg-[#100A1E]/90"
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
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white/75">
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
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-bold text-[#C4A8FF] transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/40 hover:text-white"
                      >
                        Source
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Boarding-Pass Transfer Route: FROM -> TO */}
                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#120926] p-1">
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
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#120926] p-1">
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
      )}
    </div>
  )
}
