import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, Search, Sparkles } from 'lucide-react'
import { getPublicCreatorsList } from '@esportstalks/backend'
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
  title: 'Creators & Broadcast Talent',
  description:
    'YouTubers, streamers, coaches, analysts, and casters across the esports ecosystem.',
}

export default async function CreatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const activeCategory = sp.category || 'all'
  const page = Math.max(1, Number(sp.page) || 1)
  const pageSize = 24

  const allCreators = await getPublicCreatorsList()
  const categories = Array.from(
    new Set(allCreators.map((c) => c.category).filter(Boolean))
  ).sort()

  const filtered = allCreators
    .filter((c) => {
      if (activeCategory !== 'all' && c.category !== activeCategory) return false
      if (q) {
        const hay = `${c.name} ${c.realName ?? ''} ${c.orgName ?? ''} ${c.orgShortCode ?? ''} ${c.category} ${c.gameName}`.toLowerCase()
        if (!hay.includes(q.toLowerCase())) return false
      }
      return true
    })
    .sort((a, b) => {
      const socialsA = Object.values(a.socials ?? {}).filter(Boolean).length
      const socialsB = Object.values(b.socials ?? {}).filter(Boolean).length
      const scoreA = (a.photoUrl ? 1000 : 0) + (a.orgSlug ? 300 : 0) + socialsA * 40
      const scoreB = (b.photoUrl ? 1000 : 0) + (b.orgSlug ? 300 : 0) + socialsB * 40
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.name.localeCompare(b.name)
    })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  function buildUrl(next: { category?: string; q?: string; page?: number }) {
    const params = new URLSearchParams()
    const cat = next.category ?? activeCategory
    const query = next.q ?? q
    const p = next.page ?? 1
    if (cat && cat !== 'all') params.set('category', cat)
    if (query) params.set('q', query)
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/creators?${qs}` : '/creators'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Creators' }]}
      />

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="creators" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C084FC]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Talent &amp; Broadcast · {formatNumber(allCreators.length)} Creators</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Creators, Streamers &amp; Casters
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Discover org-signed and independent YouTubers, streamers, coaches, analysts, and esports casters with channel links.
              </p>
            </div>
          </div>

          <Link
            href="/orgs"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#C6F135]"
          >
            <span>Explore Organizations →</span>
          </Link>
        </div>
      </header>

      {/* Featured Talent Spotlight on Unfiltered Page 1 */}
      {!q && activeCategory === 'all' && safePage === 1 && paginated.length >= 3 && (
        <section className="space-y-3">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#C084FC]">
            Featured Creator Talent
          </span>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {paginated.slice(0, 3).map((c) => (
              <Link key={`feat-${c.id}`} href={`/creators/${c.slug}`} className="group block">
                <Card
                  hover
                  className="flex items-center gap-3.5 border-[#C084FC]/25 bg-gradient-to-br from-[#161E30] to-[#111622] p-4"
                >
                  <Media
                    src={c.photoUrl}
                    alt={c.name}
                    slug={c.slug}
                    fallbackText={c.name}
                    variant="photo"
                    className="h-14 w-14 shrink-0 rounded-xl"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <Chip tone="accent">{c.category}</Chip>
                    <p className="mt-1.5 truncate font-display text-lg font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {c.name}
                    </p>
                    <p className="truncate text-xs text-[#9AA6BF]">
                      {c.orgName ? `${c.orgName} · ` : ''}
                      {c.gameName}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Card className="space-y-3 p-4">
        <form action="/creators" method="get" className="flex flex-wrap gap-2.5">
          {activeCategory !== 'all' && (
            <input type="hidden" name="category" value={activeCategory} />
          )}
          <div className="relative min-w-[200px] flex-1">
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
              placeholder="Search creator handle, real name, org, or game..."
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

        {categories.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
            <Chip
              href={buildUrl({ category: 'all', page: 1 })}
              active={activeCategory === 'all'}
            >
              All ({formatNumber(filtered.length)})
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat}
                href={buildUrl({ category: cat, page: 1 })}
                active={activeCategory === cat}
              >
                {cat}
              </Chip>
            ))}
          </div>
        )}
      </Card>

      {paginated.length === 0 ? (
        <EmptyState
          title="No creators found"
          description="Try clearing your search or category filter."
          actionHref="/creators"
          actionLabel="Show all creators"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((c) => {
            const channelCount = Object.values(c.socials ?? {}).filter(Boolean).length
            return (
              <Card
                key={c.id}
                hover
                className="flex h-full flex-col justify-between gap-4 p-5"
              >
                <Link href={`/creators/${c.slug}`} className="group block space-y-3">
                  <div className="flex items-start gap-3.5">
                    <Media
                      src={c.photoUrl}
                      alt={c.name}
                      slug={c.slug}
                      fallbackText={c.name}
                      variant="photo"
                      className="h-14 w-14 shrink-0 rounded-xl border border-[#232B3D]"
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
                </Link>

                <div className="flex items-center justify-between gap-2 border-t border-[#232B3D] pt-3 text-xs">
                  {c.orgSlug && c.orgName ? (
                    <Link
                      href={`/orgs/${c.orgSlug}`}
                      className="inline-flex min-h-[32px] items-center gap-1.5 truncate font-semibold text-[#C6F135] hover:underline"
                    >
                      <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {c.orgName} {c.orgShortCode ? `[${c.orgShortCode}]` : ''}
                      </span>
                    </Link>
                  ) : (
                    <span className="text-[#9AA6BF]">Independent</span>
                  )}
                  <Link
                    href={`/creators/${c.slug}`}
                    className="shrink-0 font-mono text-[11px] font-semibold text-[#E8ECF4] hover:text-[#C6F135]"
                  >
                    {channelCount > 0 ? `${channelCount} Links →` : 'Profile →'}
                  </Link>
                </div>
              </Card>
            )
          })}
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
