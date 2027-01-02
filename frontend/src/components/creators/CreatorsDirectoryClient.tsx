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
      topRail: 'border-t-amber-400/80',
      text: 'text-amber-300',
      pill: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
      icon: Mic,
    }
  }
  if (c.includes('coach')) {
    return {
      topRail: 'border-t-emerald-400/80',
      text: 'text-emerald-400',
      pill: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-400',
      icon: ClipboardList,
    }
  }
  if (c.includes('analyst')) {
    return {
      topRail: 'border-t-sky-400/80',
      text: 'text-sky-300',
      pill: 'border-sky-400/30 bg-sky-500/10 text-sky-300',
      icon: BarChart3,
    }
  }
  return {
    topRail: 'border-t-[#C4B5FD]/80',
    text: 'text-[#C4B5FD]',
    pill: 'border-[#C4B5FD]/30 bg-[#C4B5FD]/10 text-[#C4B5FD]',
    icon: Video,
  }
}

const INITIAL_VISIBLE = 20
const PAGE_STEP = 20

export function CreatorsDirectoryClient({
  items,
  initialCategory = '',
}: CreatorsDirectoryClientProps) {
  const [categoryFilter, setCategoryFilter] = useState(initialCategory.toLowerCase())
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)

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

  const isSearching = query.trim().length > 0
  const visibleItems = isSearching ? filtered : filtered.slice(0, visibleCount)
  const hasMore = !isSearching && visibleItems.length < filtered.length

  return (
    <div className="space-y-5">
      {/* MATTE EDITORIAL HERO */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-5 text-white sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/60 to-transparent"
        />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Talent &amp; Broadcast Directory
            </p>
            <h1 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
              Creators &amp; Talent
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs text-[#9CA3AF] sm:text-sm">
              Streamers, casters, coaches, and analysts powering the esports ecosystem.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2.5">
              <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                Total
              </p>
              <p className="mt-0.5 font-mono text-lg font-black text-white tabular-nums sm:text-xl">
                {counts.total}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2.5">
              <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                Org Signed
              </p>
              <p className="mt-0.5 font-mono text-lg font-black text-[#C4B5FD] tabular-nums sm:text-xl">
                {counts.signed}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2.5">
              <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                Independent
              </p>
              <p className="mt-0.5 font-mono text-lg font-black text-emerald-400 tabular-nums sm:text-xl">
                {counts.independent}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* SEARCH & CATEGORY PILLS */}
      <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-3.5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creator, org, or game..."
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-9 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#9CA3AF] hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.value
            const isSearching = query.trim().length > 0
  const visibleItems = isSearching ? filtered : filtered.slice(0, visibleCount)
  const hasMore = !isSearching && visibleItems.length < filtered.length

  return (
              <button
                key={cat.label}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat.value)
                  setVisibleCount(INITIAL_VISIBLE)
                }}
                className={`inline-flex h-9 shrink-0 items-center rounded-lg border px-3.5 font-mono text-[11px] font-bold uppercase transition ${
                  active
                    ? 'border-white/30 bg-white text-[#07060B]'
                    : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* CLEAN MATTE TALENT CARDS (Zero awkward text tags over portraits!) */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
          <Sparkles className="mx-auto h-9 w-9 text-[#C4B5FD]/60" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
            No creators match these filters
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Reset the category or search query to view all creators.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('')
              setQuery('')
            }}
            className="mt-4 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/[0.25]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleItems.map((creator) => {
            const style = getCategoryStyle(creator.category)
            const CatIcon = style.icon

            const isSearching = query.trim().length > 0
  const visibleItems = isSearching ? filtered : filtered.slice(0, visibleCount)
  const hasMore = !isSearching && visibleItems.length < filtered.length

  return (
              <Link
                key={creator.id}
                href={`/creators/${creator.slug}`}
                className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A] ${style.topRail}`}
              >
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0B10]">
                    <Media
                      src={creator.photoUrl}
                      alt={creator.name}
                      fallbackText={creator.name}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111115] via-[#111115]/15 to-transparent"
                    />
                  </div>

                  <div className="px-3.5 pt-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-[#C4B5FD] sm:text-base">
                          {creator.name}
                        </h2>
                        {creator.realName && (
                          <p className="truncate text-[11px] text-[#9CA3AF]">
                            {creator.realName}
                          </p>
                        )}
                      </div>
                      <ArrowUpRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${style.pill}`}
                      >
                        <CatIcon className="h-2.5 w-2.5" aria-hidden="true" />
                        {creator.category}
                      </span>
                      {creator.gameName && (
                        <span className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#0B0B10] px-1.5 py-0.5 font-mono text-[9px] font-bold text-zinc-300 uppercase">
                          {creator.gameLogoUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={creator.gameLogoUrl} alt="" className="h-2.5 w-2.5 object-contain" />
                          )}
                          {creator.gameName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Org Affiliation Strip */}
                <div className="mt-3 flex items-center gap-2 border-t border-white/[0.07] bg-[#0B0B10]/60 px-3.5 py-2.5">
                  {creator.orgLogoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={creator.orgLogoUrl}
                      alt={creator.orgName ?? ''}
                      className="h-4 w-4 shrink-0 object-contain"
                    />
                  )}
                  <span className="truncate font-mono text-[10px] font-semibold text-[#9CA3AF]">
                    {creator.orgName
                      ? creator.orgShortCode
                        ? `${creator.orgName} [${creator.orgShortCode}]`
                        : creator.orgName
                      : 'Independent'}
                  </span>
                </div>
              </Link>
            )
          })}
          </div>
          {hasMore && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-white transition hover:border-[#8E5CF6] hover:bg-[#1E1B2E]"
              >
                Load More Creators ({filtered.length - visibleItems.length} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="inline-flex items-center rounded-xl border border-white/[0.08] bg-transparent px-4 py-2.5 font-mono text-xs font-semibold text-[#9CA3AF] transition hover:border-white/25 hover:text-white"
              >
                Show All ({filtered.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
