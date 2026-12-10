import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, MapPin, Search } from 'lucide-react'
import { getPublicOrgsList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card, Chip, EmptyState } from '@/components/ui/primitives'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Esports Organizations',
  description:
    'Explore esports organizations, multi-game divisions, rosters, and signed creators.',
}

export default async function OrgsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; region?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const regionFilter = sp.region || 'all'

  const allOrgs = await getPublicOrgsList()
  const regions = Array.from(
    new Set(allOrgs.map((o) => o.region).filter(Boolean))
  ).sort()

  const filtered = allOrgs.filter((o) => {
    if (regionFilter !== 'all' && o.region !== regionFilter) return false
    if (q) {
      const hay = `${o.name} ${o.shortCode} ${o.country} ${o.region}`.toLowerCase()
      if (!hay.includes(q.toLowerCase())) return false
    }
    return true
  })

  function buildUrl(next: { region?: string; q?: string }) {
    const params = new URLSearchParams()
    const r = next.region ?? regionFilter
    const query = next.q ?? q
    if (r && r !== 'all') params.set('region', r)
    if (query) params.set('q', query)
    const qs = params.toString()
    return qs ? `/orgs?${qs}` : '/orgs'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Organizations' }]}
      />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <Building2 className="h-4 w-4" aria-hidden="true" />
          <span>Clubs &amp; Franchises</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Esports Organizations
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Multi-game esports clubs, active divisions, rosters, and creator networks.
        </p>
      </header>

      <Card className="space-y-3 p-4">
        <form action="/orgs" method="get" className="flex flex-wrap gap-2.5">
          {regionFilter !== 'all' && (
            <input type="hidden" name="region" value={regionFilter} />
          )}
          <div className="relative min-w-[220px] flex-1">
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
              placeholder="Search organization name, tag, or country..."
              className="h-11 w-full rounded-[10px] border border-[#2A3142] bg-[#0B0E14] pl-10 pr-4 text-sm text-[#E8ECF4] placeholder-[#9AA6BF]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#C6F135] px-5 text-sm font-semibold text-[#0B0E14]"
          >
            Search
          </button>
        </form>

        {regions.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
            <Chip href={buildUrl({ region: 'all' })} active={regionFilter === 'all'}>
              All Regions ({allOrgs.length})
            </Chip>
            {regions.map((r) => (
              <Chip
                key={r}
                href={buildUrl({ region: r })}
                active={regionFilter === r}
              >
                {r}
              </Chip>
            ))}
          </div>
        )}
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No organizations found"
          description="Try clearing your search or region filter."
          actionHref="/orgs"
          actionLabel="Show all organizations"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((o) => (
            <Link key={o.id} href={`/orgs/${o.slug}`} className="group block">
              <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <Media
                    src={o.logoUrl}
                    alt={o.name}
                    slug={o.slug}
                    fallbackText={o.shortCode}
                    variant="logo"
                    className="h-14 w-14 shrink-0"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chip tone="accent">{o.shortCode}</Chip>
                      <span className="inline-flex items-center gap-1 text-xs text-[#9AA6BF]">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {o.country}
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

                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                  <span>{o.teamsCount} divisions</span>
                  <span>{o.playersCount} players</span>
                  <span>{o.creatorsCount} creators</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
