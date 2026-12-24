import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedOrgsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'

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
      return a.name.localeCompare(b.name)
    })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Organisations' }]} />
      </div>

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          Organisations
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          Clubs, esports teams, and creator collectives across India and globally.
        </p>
      </header>

      <form method="GET" action="/orgs" className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search organisations…"
          aria-label="Search organisations"
          className="h-11 w-full min-w-[200px] flex-1 rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] placeholder:text-[#5F5875]"
        />
        <select
          name="region"
          defaultValue={region ?? ''}
          aria-label="Filter by region"
          className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] sm:w-auto"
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
          className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-semibold text-white hover:bg-[#3B1D6E] sm:w-auto"
        >
          Filter
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title="No organisations found"
          description="Try a different search or region filter."
          actionLabel="Clear filters"
          actionHref="/orgs"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((org) => {
              const isDisbanded = org.status.toLowerCase() === 'disbanded'
              return (
                <Link
                  key={org.id}
                  href={`/orgs/${org.slug}`}
                  className={`et-card flex flex-col justify-between p-5 transition hover:border-[#5B2FA3] ${
                    isDisbanded ? 'opacity-65' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Media
                        src={org.logoUrl}
                        alt={org.name}
                        fallbackText={org.shortCode || org.name}
                        className="h-16 w-16 shrink-0 border border-[#E4DCF4]"
                        imgClassName="h-full w-full object-contain p-1.5"
                        rounded="xl"
                      />
                      <StatusPill status={org.status} />
                    </div>
                    <h2 className="mt-3 font-heading text-base font-bold text-[#2A1556]">
                      {org.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#5F5875]">
                      {org.country} · {org.region}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-[#E4DCF4] pt-3 text-xs text-[#5F5875]">
                    {org.teamsCount} teams · {org.playersCount} players
                  </p>
                </Link>
              )
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/orgs"
            searchParams={{ q, region }}
          />
        </>
      )}
    </div>
  )
}
