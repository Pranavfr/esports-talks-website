import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, BookOpen, Search } from 'lucide-react'
import { getPublicCodexHighlights } from '@esportstalks/backend'
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card, Chip, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Game Codex Directory',
  description:
    'Explore weapons, damage charts, vehicles, maps, agents, heroes, and equipment across every supported esports title.',
}

export default async function GlobalCodexDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; platform?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const platformFilter = sp.platform || 'all'

  const highlights = await getPublicCodexHighlights()

  const filtered = highlights.games.filter((g) => {
    if (platformFilter !== 'all' && g.platformType !== platformFilter) {
      return false
    }
    if (q) {
      const hay = `${g.name} ${g.shortName} ${g.slug}`.toLowerCase()
      if (!hay.includes(q.toLowerCase())) return false
    }
    return true
  })

  function buildUrl(next: { platform?: string; q?: string }) {
    const params = new URLSearchParams()
    const p = next.platform ?? platformFilter
    const query = next.q ?? q
    if (p && p !== 'all') params.set('platform', p)
    if (query) params.set('q', query)
    const qs = params.toString()
    return qs ? `/codex?${qs}` : '/codex'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Codex' }]} />

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="codex" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Encyclopedia · {formatNumber(highlights.totalEntries)} Items Across {highlights.games.length} Games
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Game Codex Encyclopedia
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Liquipedia-style specs across Mobile &amp; PC esports: guns, damage tables, ammo, vehicles, agents, heroes, maps &amp; items.
              </p>
            </div>
          </div>

          <Link
            href="/tournaments"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#C6F135]"
          >
            <span>Browse Tournaments →</span>
          </Link>
        </div>
      </header>

      <Card className="space-y-3 p-4">
        <form action="/codex" method="get" className="flex flex-wrap gap-2.5">
          {platformFilter !== 'all' && (
            <input type="hidden" name="platform" value={platformFilter} />
          )}
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA6BF]"
              aria-hidden="true"
            />
            <label htmlFor="codex-search" className="sr-only">
              Search game codex titles
            </label>
            <input
              id="codex-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search game title (e.g. BGMI, Valorant, CS2, MLBB, PUBG)..."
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
          {[
            { key: 'all', label: `All Titles (${highlights.games.length})` },
            { key: 'mobile', label: 'Mobile Esports' },
            { key: 'pc', label: 'PC Esports' },
            { key: 'cross_platform', label: 'Cross-Platform' },
          ].map((tab) => (
            <Chip
              key={tab.key}
              href={buildUrl({ platform: tab.key })}
              active={platformFilter === tab.key}
            >
              {tab.label}
            </Chip>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No game codex matches this filter"
          actionHref="/codex"
          actionLabel="Show all titles"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => (
            <Link key={g.id} href={`/${g.slug}/codex`} className="group block">
              <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Media
                      src={g.logoUrl}
                      alt={g.name}
                      slug={g.slug}
                      fallbackText={g.shortName}
                      variant="logo"
                      className="h-14 w-14 shrink-0 rounded-xl border border-[#232B3D]"
                      sizes="56px"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Chip tone="accent">{g.shortName}</Chip>
                        <Chip>{g.platformType.replace(/_/g, ' ')}</Chip>
                      </div>
                      <h2 className="mt-2 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                        {g.name}
                      </h2>
                    </div>
                  </div>

                  {g.previewItems.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#232B3D] bg-[#0B0E14]/80 p-2">
                      {g.previewItems.map((item) => (
                        <div
                          key={item.slug}
                          title={item.name}
                          className="flex flex-col items-center gap-1 rounded-lg bg-[#141925] p-1.5"
                        >
                          <Media
                            src={item.imageUrl}
                            alt={item.name}
                            slug={item.slug}
                            fallbackText={item.name}
                            variant="logo"
                            className="h-10 w-10 rounded-md bg-[#0B0E14]"
                            sizes="40px"
                          />
                          <span className="w-full truncate text-center text-[9px] font-medium text-[#9AA6BF]">
                            {item.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs">
                  <span className="font-mono text-[#38BDF8]">
                    {g.categoryCount} categories ·{' '}
                    <strong className="text-[#C6F135]">
                      {formatNumber(g.entryCount)} items
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#E8ECF4] group-hover:text-[#C6F135]">
                    <span>Open Wiki</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
