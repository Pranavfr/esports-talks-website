import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowUpRight,
  Building2,
  Crown,
  Globe2,
  Search,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react'
import { cachedOrgsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { resolveOrgCountry } from '@/lib/profile-hrefs'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Organisations',
  description: 'Esports organisations, their active rosters, and creators.',
}

export default async function OrgsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; region?: string; page?: string }>
}) {
  const { q, region, page } = await searchParams
  const orgs = await cachedOrgsList()

  const regions = Array.from(new Set(orgs.map((o) => o.region).filter(Boolean)))
  const quickRegions = regions.slice(0, 8)
  const query = (q ?? '').trim().toLowerCase()

  const filtered = orgs
    .filter((o) => {
      if (region && o.region.toLowerCase() !== region.toLowerCase()) return false
      if (
        query &&
        !o.name.toLowerCase().includes(query) &&
        !o.shortCode.toLowerCase().includes(query)
      ) {
        return false
      }
      return true
    })
    .sort((a, b) => {
      const aDis = a.status.toLowerCase() === 'disbanded' ? 1 : 0
      const bDis = b.status.toLowerCase() === 'disbanded' ? 1 : 0
      if (aDis !== bDis) return aDis - bDis
      const aScore = a.teamsCount + a.creatorsCount
      const bScore = b.teamsCount + b.creatorsCount
      if (bScore !== aScore) return bScore - aScore
      if (b.teamsCount !== a.teamsCount) return b.teamsCount - a.teamsCount
      if (b.creatorsCount !== a.creatorsCount) return b.creatorsCount - a.creatorsCount
      if (b.playersCount !== a.playersCount) return b.playersCount - a.playersCount
      return a.name.localeCompare(b.name)
    })

  const { items, currentPage, totalPages } = paginate(filtered, page)
  const showRankBadges = currentPage === 1 && !query && !region

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Organisations' }]} />
      </div>

      {/* HERO & FILTERS */}
      <header className="relative mb-7 overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        {/* Subtle decorative corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#8E5CF6]/40 bg-[#5B2FA3]/25 px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              <Crown className="h-3 w-3" aria-hidden="true" />
              Club Directory
            </div>
            <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Organisations
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Ranked by active competitive divisions and creator talent across India &amp; globally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
              <Building2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <span className="tabular-nums">{filtered.length}</span>
              <span>{filtered.length === 1 ? 'Org' : 'Orgs'}</span>
            </div>
          </div>
        </div>

        <form
          method="GET"
          action="/orgs"
          className="relative mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search organisations or tags…"
              aria-label="Search organisations"
              className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 pr-4 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>
          <select
            name="region"
            defaultValue={region ?? ''}
            aria-label="Filter by region"
            className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none sm:col-span-4"
          >
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-bold text-white transition hover:bg-[#6E3BC2] sm:col-span-2"
          >
            Filter
          </button>
        </form>

        {/* Quick Region Pills */}
        {quickRegions.length > 0 && (
          <div className="no-scrollbar -mx-1 mt-4 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <Link
              href={q ? `/orgs?q=${encodeURIComponent(q)}` : '/orgs'}
              className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition ${
                !region
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                  : 'border-white/12 bg-white/[0.04] text-white/70 hover:border-white/30 hover:text-white'
              }`}
            >
              ALL
            </Link>
            {quickRegions.map((r) => {
              const active = region?.toLowerCase() === r.toLowerCase()
              const qs = new URLSearchParams()
              if (q) qs.set('q', q)
              qs.set('region', r)
              return (
                <Link
                  key={r}
                  href={`/orgs?${qs.toString()}`}
                  className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                      : 'border-white/12 bg-white/[0.04] text-white/70 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {r}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Building2 className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No organisations found
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try a different search or region filter.
          </p>
          <Link
            href="/orgs"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((org, idx) => {
              const isDisbanded = org.status.toLowerCase() === 'disbanded'
              const rank = idx + 1
              const isTopThree = showRankBadges && rank <= 3
              const displayCountry = resolveOrgCountry(org.region, org.country)
              const locationLabel =
                org.region && org.region.toUpperCase() !== displayCountry.toUpperCase()
                  ? `${displayCountry} · ${org.region}`
                  : displayCountry || org.region

              const rankStyle =
                rank === 1
                  ? 'border-amber-400/50 bg-amber-400 text-[#190D33]'
                  : rank === 2
                    ? 'border-slate-300/50 bg-slate-200 text-[#190D33]'
                    : 'border-orange-400/50 bg-orange-400/90 text-[#190D33]'

              return (
                <Link
                  key={org.id}
                  href={`/orgs/${org.slug}`}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#8E5CF6]/80 hover:bg-[#120926]/90 ${
                    isTopThree
                      ? 'border-[#8E5CF6]/45'
                      : 'border-white/12'
                  } ${isDisbanded ? 'opacity-65' : ''}`}
                >
                  {/* Illustrated Top Banner / Cyber Mesh Header */}
                  <div className="relative h-24 w-full overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#231047] via-[#140A2B] to-[#0B0814]">
                    {org.bannerUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={org.bannerUrl}
                        alt=""
                        aria-hidden="true"
                        className="h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <>
                        {/* Cyber Grid SVG Pattern */}
                        <svg
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <defs>
                            <pattern
                              id={`grid-${org.id}`}
                              width="20"
                              height="20"
                              patternUnits="userSpaceOnUse"
                            >
                              <path
                                d="M 20 0 L 0 0 0 20"
                                fill="none"
                                stroke="#8E5CF6"
                                strokeWidth="0.6"
                              />
                            </pattern>
                          </defs>
                          <rect width="100%" height="100%" fill={`url(#grid-${org.id})`} />
                        </svg>
                        {/* Watermarked Org Crest / Tag */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-3 -bottom-4 font-heading text-5xl font-black tracking-tighter text-white/[0.06] uppercase select-none"
                        >
                          {org.shortCode || org.name.slice(0, 4)}
                        </div>
                      </>
                    )}

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0814] via-[#0B0814]/30 to-transparent"
                    />

                    {/* Top Corner Badges: Rank / ShortCode + Status */}
                    <div className="relative z-10 flex items-center justify-between gap-2 p-3.5">
                      <div className="flex items-center gap-1.5">
                        {isTopThree && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-extrabold shadow-sm ${rankStyle}`}
                          >
                            <Crown className="h-3 w-3" aria-hidden="true" />
                            #{String(rank).padStart(2, '0')}
                          </span>
                        )}
                        {org.shortCode && (
                          <span className="rounded-md border border-white/15 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase backdrop-blur-xs">
                            {org.shortCode}
                          </span>
                        )}
                      </div>
                      <StatusPill status={org.status} />
                    </div>
                  </div>

                  {/* Card Body with Overlapping Emblem */}
                  <div className="relative flex flex-1 flex-col justify-between px-5 pb-5">
                    <div>
                      <div className="-mt-8 mb-3 flex items-end justify-between gap-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white/20 bg-[#120926] p-2 shadow-xl transition duration-300 group-hover:border-[#8E5CF6] group-hover:shadow-[0_0_24px_rgba(142,92,246,0.45)]">
                          <Media
                            src={org.logoUrl}
                            alt={org.name}
                            fallbackText={org.shortCode || org.name}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-contain"
                            rounded="none"
                          />
                        </div>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-white/50 transition group-hover:border-[#8E5CF6]/60 group-hover:bg-[#5B2FA3] group-hover:text-white">
                          <ArrowUpRight
                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <h2 className="line-clamp-1 font-heading text-lg font-extrabold text-white transition-colors group-hover:text-[#C4A8FF]">
                        {org.name}
                      </h2>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
                        <Globe2 className="h-3.5 w-3.5 shrink-0 text-[#C4A8FF]/80" aria-hidden="true" />
                        <span className="truncate">{locationLabel}</span>
                      </p>
                    </div>

                    {/* 3 Stat Mini-Tiles */}
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5">
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2 text-center">
                        <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold tracking-wider text-white/50 uppercase">
                          <Shield className="h-2.5 w-2.5 text-[#C4A8FF]" aria-hidden="true" />
                          <span>Teams</span>
                        </div>
                        <p className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-white">
                          {org.teamsCount}
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2 text-center">
                        <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold tracking-wider text-white/50 uppercase">
                          <Sparkles className="h-2.5 w-2.5 text-amber-300" aria-hidden="true" />
                          <span>Creators</span>
                        </div>
                        <p className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-white">
                          {org.creatorsCount}
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2 text-center">
                        <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold tracking-wider text-white/50 uppercase">
                          <Users className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                          <span>Players</span>
                        </div>
                        <p className="mt-0.5 font-mono text-sm font-extrabold tabular-nums text-white">
                          {org.playersCount}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          <div className="mt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              basePath="/orgs"
              searchParams={{ q, region }}
            />
          </div>
        </>
      )}
    </div>
  )
}
