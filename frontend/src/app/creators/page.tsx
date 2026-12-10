import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Sparkles } from 'lucide-react'
import { getPublicCreatorsList } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card, Chip, EmptyState } from '@/components/ui/primitives'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Creators & Broadcast Talent',
  description:
    'YouTubers, streamers, coaches, analysts, and casters across the esports ecosystem.',
}

export default async function CreatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const activeCategory = sp.category || 'all'

  const allCreators = await getPublicCreatorsList()
  const categories = Array.from(
    new Set(allCreators.map((c) => c.category).filter(Boolean))
  ).sort()

  const filtered = allCreators.filter((c) => {
    if (activeCategory !== 'all' && c.category !== activeCategory) return false
    if (q) {
      const hay = `${c.name} ${c.realName ?? ''} ${c.orgName ?? ''} ${c.category} ${c.gameName}`.toLowerCase()
      if (!hay.includes(q.toLowerCase())) return false
    }
    return true
  })

  function buildUrl(next: { category?: string; q?: string }) {
    const params = new URLSearchParams()
    const cat = next.category ?? activeCategory
    const query = next.q ?? q
    if (cat && cat !== 'all') params.set('category', cat)
    if (query) params.set('q', query)
    const qs = params.toString()
    return qs ? `/creators?${qs}` : '/creators'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Creators' }]}
      />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Talent &amp; Broadcast</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Creators, Streamers &amp; Casters
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Org-signed and independent YouTubers, streamers, coaches, analysts,
          and casters.
        </p>
      </header>

      <Card className="space-y-3 p-4">
        <form action="/creators" method="get" className="flex flex-wrap gap-2.5">
          {activeCategory !== 'all' && (
            <input type="hidden" name="category" value={activeCategory} />
          )}
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA6BF]"
              aria-hidden="true"
            />
            <label htmlFor="creators-search" className="sr-only">
              Search creators
            </label>
            <input
              id="creators-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search creator, org, or category..."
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

        {categories.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
            <Chip
              href={buildUrl({ category: 'all' })}
              active={activeCategory === 'all'}
            >
              All ({allCreators.length})
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat}
                href={buildUrl({ category: cat })}
                active={activeCategory === cat}
              >
                {cat}
              </Chip>
            ))}
          </div>
        )}
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No creators found"
          description="Try clearing your search or category filter."
          actionHref="/creators"
          actionLabel="Show all creators"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Link
              key={c.id}
              href={`/creators/${c.slug}`}
              className="group block"
            >
              <Card hover className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <Media
                    src={c.photoUrl}
                    alt={c.name}
                    slug={c.slug}
                    fallbackText={c.name}
                    variant="photo"
                    className="h-14 w-14 shrink-0"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chip tone="accent">{c.category}</Chip>
                      <Chip>{c.gameName}</Chip>
                    </div>
                    <h2 className="mt-2 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {c.name}
                    </h2>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {c.realName ? `${c.realName} · ` : ''}
                      {c.nationality}
                    </p>
                  </div>
                </div>

                {c.bio && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-[#9AA6BF]">
                    {c.bio}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                  <span>
                    {c.orgName
                      ? `${c.orgName} [${c.orgShortCode}]`
                      : 'Independent'}
                  </span>
                  <span className="font-semibold text-[#C6F135]">
                    View profile →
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
