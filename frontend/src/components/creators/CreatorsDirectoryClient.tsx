'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  Mic,
  Search,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { Media } from '@/components/ui/Media'

export interface CreatorCardItem {
  id: string
  slug: string
  name: string
  realName?: string | null
  category: string
  photoUrl?: string | null
  orgName?: string | null
  orgShortCode?: string | null
  orgLogoUrl?: string | null
  gameName?: string | null
  gameLogoUrl?: string | null
}

interface CreatorsDirectoryClientProps {
  items: CreatorCardItem[]
  initialCategory?: string
}

const CATEGORIES = [
  { label: 'All Talent', value: '' },
  { label: 'Streamers', value: 'streamer' },
  { label: 'Casters', value: 'caster' },
  { label: 'Coaches', value: 'coach' },
  { label: 'Analysts', value: 'analyst' },
  { label: 'Content Creators', value: 'content creator' },
] as const

function getCategoryStyle(category: string) {
  const c = category.toLowerCase()
  if (c.includes('caster')) {
    return {
      gradient: 'from-amber-500/25 via-[#22103D] to-[#0B0814]',
      pill: 'border-amber-400/35 bg-amber-500/20 text-amber-200',
      icon: Mic,
    }
  }
  if (c.includes('coach')) {
    return {
      gradient: 'from-emerald-500/25 via-[#181633] to-[#0B0814]',
      pill: 'border-emerald-400/35 bg-emerald-500/20 text-emerald-200',
      icon: ClipboardList,
    }
  }
  if (c.includes('analyst')) {
    return {
      gradient: 'from-cyan-500/25 via-[#151836] to-[#0B0814]',
      pill: 'border-cyan-400/35 bg-cyan-500/20 text-cyan-200',
      icon: BarChart3,
    }
  }
  return {
    gradient: 'from-[#8E5CF6]/30 via-[#241046] to-[#0B0814]',
    pill: 'border-[#C4A8FF]/35 bg-[#5B2FA3]/70 text-white',
    icon: Video,
  }
}

export function CreatorsDirectoryClient({
  items,
  initialCategory = '',
}: CreatorsDirectoryClientProps) {
  const [categoryFilter, setCategoryFilter] = useState(initialCategory.toLowerCase())
  const [query, setQuery] = useState('')

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get('category')
    if (c && !initialCategory) setCategoryFilter(c)
  }, [initialCategory])

  const counts = useMemo(() => {
    let signed = 0
    for (const c of items) {
      if (c.orgName) signed += 1
    }
    return { total: items.length, signed, independent: items.length - signed }
  }, [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((c) => {
      if (categoryFilter) {
        if (!c.category.toLowerCase().includes(categoryFilter)) return false
      }
      if (q) {
        const hay = `${c.name} ${c.realName ?? ''} ${c.category} ${c.orgName ?? ''} ${c.gameName ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, categoryFilter, query])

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
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Talent &amp; Broadcast Studio
            </span>
            <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Creators &amp; Talent
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/70">
              Streamers, casters, coaches, and analysts powering the esports ecosystem.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Total
              </p>
              <p className="mt-0.5 font-heading text-lg font-extrabold text-white sm:text-xl">
                {counts.total}
              </p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Org Signed
              </p>
              <p className="mt-0.5 font-heading text-lg font-extrabold text-[#C4A8FF] sm:text-xl">
                {counts.signed}
              </p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/50 uppercase">
                Independent
              </p>
              <p className="mt-0.5 font-heading text-lg font-extrabold text-emerald-300 sm:text-xl">
                {counts.independent}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* SEARCH & CATEGORY PILLS */}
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
            placeholder="Search creator, org, or game..."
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
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.value
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                    : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* STUDIO TALENT CARDS */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-10 text-center text-white backdrop-blur-xl">
          <Sparkles className="mx-auto h-9 w-9 text-[#C4A8FF]/70" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-extrabold text-white">
            No creators match these filters
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Reset the category or search query to view all creators.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('')
              setQuery('')
            }}
            className="mt-4 inline-flex items-center rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((creator) => {
            const style = getCategoryStyle(creator.category)
            const CatIcon = style.icon

            return (
              <Link
                key={creator.id}
                href={`/creators/${creator.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#8E5CF6] hover:bg-[#110A20]/95"
              >
                <div>
                  {/* Top Studio Stage */}
                  <div className={`relative h-24 bg-gradient-to-br p-3.5 ${style.gradient}`}>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold capitalize backdrop-blur-md ${style.pill}`}
                      >
                        <CatIcon className="h-3 w-3" aria-hidden="true" />
                        {creator.category}
                      </span>

                      {creator.gameName && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0B0814]/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white/85 backdrop-blur-md">
                          {creator.gameLogoUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={creator.gameLogoUrl}
                              alt=""
                              className="h-3 w-3 rounded-xs object-contain"
                            />
                          )}
                          {creator.gameName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Floating Portrait + Embedded Org Emblem */}
                  <div className="relative -mt-10 px-5">
                    <div className="relative inline-block">
                      <div className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-white/25 bg-[#120926] shadow-2xl transition group-hover:border-[#C4A8FF]">
                        <Media
                          src={creator.photoUrl}
                          alt={creator.name}
                          fallbackText={creator.name}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-cover object-top"
                          rounded="none"
                        />
                      </div>
                      {creator.orgLogoUrl && (
                        <div className="absolute -right-1.5 -bottom-1.5 h-7 w-7 overflow-hidden rounded-lg border border-white/25 bg-[#0B0814] p-0.5 shadow-lg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={creator.orgLogoUrl}
                            alt={creator.orgName ?? ''}
                            className="h-full w-full object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <h2 className="mt-3 truncate font-heading text-lg font-extrabold text-white transition group-hover:text-[#C4A8FF]">
                      {creator.name}
                    </h2>
                    {creator.realName && (
                      <p className="truncate text-xs text-white/55">
                        {creator.realName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Affiliation Strip */}
                <div className="mx-5 mt-4 mb-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <span className="truncate font-mono text-[11px] font-semibold text-white/75">
                    {creator.orgName
                      ? creator.orgShortCode
                        ? `${creator.orgName} [${creator.orgShortCode}]`
                        : creator.orgName
                      : 'Independent'}
                  </span>
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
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
