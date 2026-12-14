import type { Metadata } from 'next'
import Link from 'next/link'
import { Newspaper } from 'lucide-react'
import { getPublicShellData, getPublishedArticles } from '@esportstalks/backend'
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  EmptyState,
  Pagination,
} from '@/components/ui/primitives'
import { formatDate } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicShellData()
  return {
    title: 'Newsroom',
    description: `Breaking esports news, match recaps, and Rostermania analysis on ${settings.siteName}.`,
  }
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; category?: string; page?: string }>
}) {
  const sp = await searchParams
  const activeGame = sp.game || 'all'
  const activeCategory = sp.category || 'all'
  const page = Math.max(1, Number(sp.page) || 1)
  const pageSize = 12

  const [shell, allArticles] = await Promise.all([
    getPublicShellData(),
    getPublishedArticles(),
  ])

  const categories = Array.from(
    new Set(allArticles.map((a) => a.category).filter(Boolean))
  ).sort()

  const filtered = allArticles.filter((a) => {
    if (activeGame !== 'all' && a.gameSlug !== activeGame) return false
    if (activeCategory !== 'all' && a.category !== activeCategory) return false
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  function buildUrl(next: {
    game?: string
    category?: string
    page?: number
  }) {
    const params = new URLSearchParams()
    const g = next.game ?? activeGame
    const c = next.category ?? activeCategory
    const p = next.page ?? 1
    if (g && g !== 'all') params.set('game', g)
    if (c && c !== 'all') params.set('category', c)
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/news?${qs}` : '/news'
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Newsroom' }]} />

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="news" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
                <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editorial Desk</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Esports News &amp; Analysis
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Breaking updates, tournament recaps, Rostermania coverage, and editorial features.
              </p>
            </div>
          </div>
          <Link
            href="/contribute"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#C6F135]"
          >
            <span>Pitch a Story →</span>
          </Link>
        </div>
      </header>

      {/* Filters */}
      <div className="space-y-3 rounded-[14px] border border-[#232B3D] bg-[#141925] p-4">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
            Game:
          </span>
          <Chip
            href={buildUrl({ game: 'all', page: 1 })}
            active={activeGame === 'all'}
          >
            All Games
          </Chip>
          {shell.games.map((g) => (
            <Chip
              key={g.id}
              href={buildUrl({ game: g.slug, page: 1 })}
              active={activeGame === g.slug}
            >
              {g.shortName}
            </Chip>
          ))}
        </div>

        {categories.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[#232B3D] pt-3">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
              Category:
            </span>
            <Chip
              href={buildUrl({ category: 'all', page: 1 })}
              active={activeCategory === 'all'}
            >
              All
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
      </div>

      {/* Articles Grid (Lead Hero Card when Unfiltered Page 1) */}
      {paginated.length === 0 ? (
        <EmptyState
          title="No articles found"
          description="Try clearing your game or category filter to view all stories."
          actionHref="/news"
          actionLabel="Reset filters"
        />
      ) : (
        <div className="space-y-6">
          {safePage === 1 &&
            activeGame === 'all' &&
            activeCategory === 'all' &&
            paginated[0] && (
              <Link
                href={`/news/${paginated[0].slug}`}
                className="group block"
              >
                <Card hover className="grid grid-cols-1 overflow-hidden lg:grid-cols-12">
                  <Media
                    src={paginated[0].coverImageUrl}
                    alt={paginated[0].title}
                    slug={paginated[0].slug}
                    fallbackText={paginated[0].category}
                    variant="cover"
                    className="aspect-[16/9] w-full rounded-none lg:col-span-7"
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    priority
                  />
                  <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip tone="accent">Featured Story</Chip>
                        <Chip>{paginated[0].category}</Chip>
                        {paginated[0].gameSlug && (
                          <Chip>{paginated[0].gameSlug.toUpperCase()}</Chip>
                        )}
                      </div>
                      <h2 className="font-display text-2xl font-bold leading-snug text-[#E8ECF4] group-hover:text-[#C6F135] sm:text-3xl">
                        {paginated[0].title}
                      </h2>
                      {paginated[0].excerpt && (
                        <p className="line-clamp-3 text-sm leading-relaxed text-[#9AA6BF]">
                          {paginated[0].excerpt}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                      <span>
                        {paginated[0].authorName || 'Esports Talks Editorial'}
                      </span>
                      <span className="font-semibold text-[#C6F135]">
                        Read Article →
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(safePage === 1 && activeGame === 'all' && activeCategory === 'all'
              ? paginated.slice(1)
              : paginated
            ).map((a) => (
              <Link key={a.id} href={`/news/${a.slug}`} className="group block">
                <Card hover className="flex h-full flex-col overflow-hidden">
                  <Media
                    src={a.coverImageUrl}
                    alt={a.title}
                    slug={a.slug}
                    fallbackText={a.category}
                    variant="cover"
                    className="aspect-[16/9] w-full rounded-none"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9AA6BF]">
                        <span className="font-semibold uppercase tracking-wider text-[#C6F135]">
                          {a.category}
                        </span>
                        {a.gameSlug && (
                          <>
                            <span>·</span>
                            <span>{a.gameSlug.toUpperCase()}</span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-2 line-clamp-2 font-display text-lg font-bold text-[#E8ECF4] transition group-hover:text-[#C6F135]">
                        {a.title}
                      </h2>
                      {a.excerpt && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#9AA6BF]">
                          {a.excerpt}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#232B3D] pt-3 text-xs text-[#9AA6BF]">
                      <span className="truncate">
                        {a.authorName || 'Esports Talks Editorial'}
                      </span>
                      <span className="shrink-0">{formatDate(a.publishedAt)}</span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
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
