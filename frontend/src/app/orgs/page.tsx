import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, Search } from 'lucide-react'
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

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Organisations' }]} />
      </div>

      {/* HERO & FILTERS */}
      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Club Directory
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Organisations
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Clubs, esports teams, and creator collectives across India and globally.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
            <Building2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{filtered.length}</span>
            <span>{filtered.length === 1 ? 'Org' : 'Orgs'}</span>
          </div>
        </div>

        <form
          method="GET"
          action="/orgs"
          className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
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
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((org) => {
              const isDisbanded = org.status.toLowerCase() === 'disbanded'
              return (
                <Link
                  key={org.id}
                  href={`/orgs/${org.slug}`}
                  className={`group flex flex-col justify-between rounded-2xl border border-white/12 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/85 ${
                    isDisbanded ? 'opacity-65' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#120926] p-2">
                        <Media
                          src={org.logoUrl}
                          alt={org.name}
                          fallbackText={org.shortCode || org.name}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <StatusPill status={org.status} />
                    </div>
                    <h2 className="mt-4 line-clamp-1 font-heading text-base font-bold text-white group-hover:text-[#C4A8FF]">
                      {org.name}
                    </h2>
                    <p className="mt-1 text-xs text-white/60">
                      {resolveOrgCountry(org.region, org.country)} · {org.region}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-white/10 pt-3 font-mono text-[11px] text-white/65">
                    {org.teamsCount} teams · {org.creatorsCount} creators · {org.playersCount} players
                  </p>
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
