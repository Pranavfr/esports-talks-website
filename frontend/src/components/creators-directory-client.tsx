'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, Sparkles } from 'lucide-react'
import type { SocialProfiles } from '@esportstalks/backend'
import { SocialPills } from '@/components/social-pills'

export interface PublicCreatorItem {
  id: string
  slug: string
  name: string
  realName: string | null
  category: string
  nationality: string
  photoUrl: string | null
  bio: string | null
  socials: SocialProfiles
  status: string
  orgName: string | null
  orgShortCode: string | null
  orgSlug: string | null
  gameName: string
}

export function CreatorsDirectoryClient({
  creators,
}: {
  creators: PublicCreatorItem[]
}) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const c of creators) {
      if (c.category) set.add(c.category)
    }
    return Array.from(set).sort()
  }, [creators])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return creators.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.realName ?? '').toLowerCase().includes(q) ||
        (c.orgName ?? '').toLowerCase().includes(q) ||
        (c.orgShortCode ?? '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.gameName.toLowerCase().includes(q) ||
        (c.bio ?? '').toLowerCase().includes(q) ||
        Object.values(c.socials ?? {}).some((u) =>
          (u ?? '').toLowerCase().includes(q)
        )
      )
    })
  }, [creators, search, categoryFilter])

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Search + Category Filter */}
      <aside className="lg:col-span-3">
        <div className="space-y-5 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 lg:sticky lg:top-20">
          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-300/60" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Creator, org or game"
                className="h-10 w-full rounded-xl border border-purple-500/25 bg-[#080312] pl-9 pr-3 text-xs text-white placeholder-purple-300/50 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
              Role / Category
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  categoryFilter === 'all'
                    ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-sm shadow-purple-950/60'
                    : 'text-purple-200/80 hover:bg-purple-950/50 hover:text-white'
                }`}
              >
                <span>All talent ({creators.length})</span>
              </button>

              {categories.map((cat) => {
                const active = categoryFilter === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-gradient-to-r from-purple-600 to-violet-600 font-bold text-white shadow-sm shadow-purple-950/60'
                        : 'text-purple-200/75 hover:bg-purple-950/50 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{cat}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right Creators 3-Col Grid */}
      <div className="lg:col-span-9">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-12 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-purple-400/60" />
            <p className="mt-3 font-display text-lg font-bold text-white">
              No creators found
            </p>
            <p className="mt-1 text-xs text-purple-200/70">
              {creators.length === 0
                ? 'No creators added yet. Add creators in the CMS under Creators or any Organization.'
                : 'Try adjusting your search or category filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <div
                key={c.id}
                className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-[#120826]"
              >
                <div className="space-y-3.5">
                  {/* Top Row: Avatar/Monogram + Category */}
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/creators/${c.slug}`}
                      className="shrink-0 transition hover:opacity-90"
                    >
                      {c.photoUrl ? (
                        <img
                          src={c.photoUrl}
                          alt={c.name}
                          className="h-11 w-11 rounded-xl border border-purple-500/30 bg-black/40 object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-900/70 font-display text-xs font-black text-purple-200">
                          {c.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </Link>
                    <span className="truncate text-[10px] font-bold uppercase tracking-widest text-purple-300/75">
                      {c.category}
                    </span>
                  </div>

                  {/* Name + Real Name / Nationality */}
                  <div className="min-w-0">
                    <Link
                      href={`/creators/${c.slug}`}
                      className="block truncate font-display text-lg font-bold text-white transition hover:text-purple-300"
                    >
                      {c.name}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-purple-200/70">
                      {c.realName ? `${c.realName} · ` : ''}
                      {c.nationality}
                    </p>
                  </div>

                  {c.bio && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-purple-100/75">
                      {c.bio}
                    </p>
                  )}

                  <SocialPills socials={c.socials} />
                </div>

                {/* Footer: Org + Game Pill */}
                <div className="flex items-center justify-between gap-2 border-t border-purple-500/15 pt-3 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 text-purple-200/80">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        c.orgSlug ? 'bg-emerald-400' : 'bg-purple-400/40'
                      }`}
                    />
                    {c.orgSlug ? (
                      <Link
                        href={`/orgs/${c.orgSlug}`}
                        className="truncate font-semibold text-purple-200 hover:text-white hover:underline"
                      >
                        {c.orgName} [{c.orgShortCode}]
                      </Link>
                    ) : (
                      <span className="truncate">Independent</span>
                    )}
                  </span>
                  <span className="shrink-0 rounded-full border border-purple-500/25 bg-[#150B2B] px-2.5 py-0.5 text-[10px] font-semibold text-purple-200">
                    {c.gameName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
