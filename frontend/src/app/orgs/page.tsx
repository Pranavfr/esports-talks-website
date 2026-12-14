import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, MapPin, Search, ShieldCheck } from 'lucide-react'
import { getPublicOrgsList } from '@esportstalks/backend'
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  EmptyState,
  Pagination,
} from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Esports Organizations',
  description:
    'Explore esports organizations, multi-game divisions, rosters, and signed creators.',
}

export default async function OrgsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    region?: string
    active?: string
    page?: string
  }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const regionFilter = sp.region || 'all'
  const activeOnly = sp.active === '1'
  const page = Math.max(1, Number(sp.page) || 1)
  const pageSize = 24

  const allOrgs = await getPublicOrgsList()
  const regions = Array.from(
    new Set(allOrgs.map((o) => o.region).filter(Boolean))
  ).sort()

  const filtered = allOrgs
    .filter((o) => {
      if (regionFilter !== 'all' && o.region !== regionFilter) return false
      if (
        activeOnly &&
        o.playersCount === 0 &&
        o.creatorsCount === 0 &&
        o.teamsCount === 0
      ) {
        return false
      }
      if (q) {
        const hay = `${o.name} ${o.shortCode} ${o.country} ${o.region} ${o.aliases.join(' ')}`.toLowerCase()
        if (!hay.includes(q.toLowerCase())) return false
      }
      return true
    })
    .sort((a, b) => {
      const scoreA =
        (a.logoUrl ? 60 : 0) +
        a.playersCount * 10 +
        a.creatorsCount * 8 +
        a.teamsCount * 6
      const scoreB =
        (b.logoUrl ? 60 : 0) +
        b.playersCount * 10 +
        b.creatorsCount * 8 +
        b.teamsCount * 6
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.name.localeCompare(b.name)
    })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  function buildUrl(next: {
    region?: string
    q?: string
    active?: boolean
    page?: number
  }) {
    const params = new URLSearchParams()
    const r = next.region ?? regionFilter
    const query = next.q ?? q
    const act = next.active ?? activeOnly
    const p = next.page ?? 1
    if (r && r !== 'all') params.set('region', r)
    if (query) params.set('q', query)
    if (act) params.set('active', '1')
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/orgs?${qs}` : '/orgs'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Organizations' }]}
      />

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="orgs" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clubs &amp; Franchises · {formatNumber(allOrgs.length)} Orgs</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Esports Organizations
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Browse global &amp; Indian esports organizations, competing game divisions, signed rosters, and content creator lineups.
              </p>
            </div>
          </div>

          <Link
            href="/creators"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#C6F135]"
          >
            <span>Browse Creators →</span>
          </Link>
        </div>
      </header>

      {/* Featured Clubs Spotlight on Unfiltered Page 1 */}
      {!q && regionFilter === 'all' && !activeOnly && safePage === 1 && paginated.length >= 3 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
              Featured Active Organizations
            </span>
            <Link
              href={buildUrl({ active: true, page: 1 })}
              className="text-xs font-semibold text-[#9AA6BF] hover:text-[#C6F135]"
            >
              Filter active clubs →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {paginated.slice(0, 3).map((o) => (
              <Link key={`spot-${o.id}`} href={`/orgs/${o.slug}`} className="group block">
                <Card hover className="border-[#C6F135]/25 bg-gradient-to-br from-[#161F30] to-[#111622] p-5">
                  <div className="flex items-center gap-3.5">
                    <Media
                      src={o.logoUrl}
                      alt={o.name}
                      slug={o.slug}
                      fallbackText={o.shortCode}
                      variant="logo"
                      className="h-14 w-14 shrink-0 rounded-2xl border border-[#2D3952]"
                      sizes="56px"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Chip tone="accent">{o.shortCode}</Chip>
                        <span className="text-[11px] text-[#9AA6BF]">{o.region}</span>
                      </div>
                      <h2 className="mt-1.5 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                        {o.name}
                      </h2>
                      <p className="text-xs font-mono text-[#9AA6BF]">
                        {o.playersCount} pros · {o.creatorsCount} creators
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Card className="space-y-3 p-4">
        <form action="/orgs" method="get" className="flex flex-wrap gap-2.5">
          {regionFilter !== 'all' && (
            <input type="hidden" name="region" value={regionFilter} />
          )}
          {activeOnly && <input type="hidden" name="active" value="1" />}
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA6BF]"
              aria-hidden="true"
            />
            <label htmlFor="orgs-search" className="sr-only">
              Search organizations
            </label>
            <input
              id="orgs-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search organization name, tag, alias, or country..."
              className="h-11 w-full rounded-[12px] border border-[#2A3142] bg-[#0B0E14] pl-10 pr-4 text-sm text-[#E8ECF4] placeholder-[#9AA6BF]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[#C6F135] px-5 text-sm font-bold text-[#0B0E14] transition hover:brightness-95"
          >
            Search
          </button>
        </form>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
          <Chip
            href={buildUrl({ active: !activeOnly, page: 1 })}
            active={activeOnly}
            tone="accent"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Active Rosters Only</span>
          </Chip>
          <Chip
            href={buildUrl({ region: 'all', page: 1 })}
            active={regionFilter === 'all'}
          >
            All Regions ({formatNumber(filtered.length)})
          </Chip>
          {regions.map((r) => (
            <Chip
              key={r}
              href={buildUrl({ region: r, page: 1 })}
              active={regionFilter === r}
            >
              {r}
            </Chip>
          ))}
        </div>
      </Card>

      {paginated.length === 0 ? (
        <EmptyState
          title="No organizations found"
          description="Try clearing your search or region filter."
          actionHref="/orgs"
          actionLabel="Show all organizations"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((o) => (
            <Link key={o.id} href={`/orgs/${o.slug}`} className="group block">
              <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <Media
                    src={o.logoUrl}
                    alt={o.name}
                    slug={o.slug}
                    fallbackText={o.shortCode}
                    variant="logo"
                    className="h-14 w-14 shrink-0 rounded-xl border border-[#232B3D]"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chip tone="accent">{o.shortCode}</Chip>
                      <span className="inline-flex items-center gap-1 text-xs text-[#9AA6BF]">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {o.country} · {o.region}
                      </span>
                    </div>
                    <h2 className="mt-2 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {o.name}
                    </h2>
                    {o.bio && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#9AA6BF]">
                        {o.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-[#232B3D] pt-3 text-center font-mono text-xs">
                  <div className="rounded-lg bg-[#0B0E14]/70 px-2 py-1.5">
                    <span className="block font-bold text-[#E8ECF4]">
                      {o.teamsCount}
                    </span>
                    <span className="text-[10px] text-[#9AA6BF]">Divisions</span>
                  </div>
                  <div className="rounded-lg bg-[#0B0E14]/70 px-2 py-1.5">
                    <span className="block font-bold text-[#C6F135]">
                      {o.playersCount}
                    </span>
                    <span className="text-[10px] text-[#9AA6BF]">Players</span>
                  </div>
                  <div className="rounded-lg bg-[#0B0E14]/70 px-2 py-1.5">
                    <span className="block font-bold text-[#38BDF8]">
                      {o.creatorsCount}
                    </span>
                    <span className="text-[10px] text-[#9AA6BF]">Creators</span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        buildHref={(p) => buildUrl({ page: p })}
      />
    </div>
  )
}
