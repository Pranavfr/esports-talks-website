'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Building2, Search } from 'lucide-react'

export interface PublicOrgSummary {
  id: string
  slug: string
  name: string
  shortCode: string
  region: string
  country: string
  logoUrl: string | null
  bio: string | null
  status: string
  aliases: string[]
  teamsCount: number
  playersCount: number
  creatorsCount: number
}

export function OrgsDirectoryClient({ orgs }: { orgs: PublicOrgSummary[] }) {
  const [search, setSearch] = useState('')
  const [regionFilter, setRegionFilter] = useState('all')

  const regions = useMemo(() => {
    const set = new Set<string>()
    for (const o of orgs) {
      if (o.region) set.add(o.region)
    }
    return Array.from(set).sort()
  }, [orgs])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orgs.filter((o) => {
      if (regionFilter !== 'all' && o.region !== regionFilter) return false
      if (!q) return true
      return (
        o.name.toLowerCase().includes(q) ||
        o.shortCode.toLowerCase().includes(q) ||
        o.country.toLowerCase().includes(q) ||
        o.aliases.some((a) => a.toLowerCase().includes(q))
      )
    })
  }, [orgs, search, regionFilter])

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Search + Region Filter */}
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
                placeholder="Org name, tag or country"
                className="h-10 w-full rounded-xl border border-purple-500/25 bg-[#080312] pl-9 pr-3 text-xs text-white placeholder-purple-300/50 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
              Region
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setRegionFilter('all')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  regionFilter === 'all'
                    ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-sm shadow-purple-950/60'
                    : 'text-purple-200/80 hover:bg-purple-950/50 hover:text-white'
                }`}
              >
                <span>All organizations ({orgs.length})</span>
              </button>

              {regions.map((reg) => {
                const active = regionFilter === reg
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-gradient-to-r from-purple-600 to-violet-600 font-bold text-white shadow-sm shadow-purple-950/60'
                        : 'text-purple-200/75 hover:bg-purple-950/50 hover:text-white'
                    }`}
                  >
                    <span>{reg}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right Organizations 3-Col Grid */}
      <div className="lg:col-span-9">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-12 text-center">
            <Building2 className="mx-auto h-8 w-8 text-purple-400/60" />
            <p className="mt-3 font-display text-lg font-bold text-white">
              No organizations found
            </p>
            <p className="mt-1 text-xs text-purple-200/70">
              {orgs.length === 0
                ? 'No organizations published yet. Add organizations inside the CMS.'
                : 'Try adjusting your search or region filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((o) => (
              <Link
                key={o.id}
                href={`/orgs/${o.slug}`}
                className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-[#120826]"
              >
                <div className="space-y-3.5">
                  {/* Top Row: Logo/Monogram + Tag */}
                  <div className="flex items-center justify-between gap-3">
                    {o.logoUrl ? (
                      <img
                        src={o.logoUrl}
                        alt={o.name}
                        className="h-11 w-11 shrink-0 rounded-xl border border-purple-500/30 bg-black/40 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-900/70 font-display text-xs font-black text-purple-200">
                        {o.shortCode}
                      </div>
                    )}
                    <span className="truncate font-mono text-[10px] font-bold uppercase tracking-widest text-purple-300/75">
                      [{o.shortCode}] · {o.region}
                    </span>
                  </div>

                  {/* Name + Aliases/Bio */}
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold text-white group-hover:text-purple-300">
                      {o.name}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-purple-200/70">
                      {o.aliases.length > 0
                        ? `AKA ${o.aliases.join(', ')}`
                        : o.country}
                    </p>
                  </div>

                  {o.bio && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-purple-100/75">
                      {o.bio}
                    </p>
                  )}

                  {/* Stats Row */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <p className="font-mono text-lg font-black text-white">
                        {o.teamsCount}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/65">
                        Divisions
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-black text-white">
                        {o.playersCount}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/65">
                        Players
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-black text-white">
                        {o.creatorsCount}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/65">
                        Creators
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-purple-500/15 pt-3 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 text-purple-200/80">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span className="truncate capitalize">{o.status}</span>
                  </span>
                  <span className="shrink-0 rounded-full border border-purple-500/25 bg-[#150B2B] px-2.5 py-0.5 text-[10px] font-semibold text-purple-200">
                    {o.country}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
