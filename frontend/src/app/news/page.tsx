import type { Metadata } from 'next'
import Link from 'next/link'
import { getPublicShellData, getPublishedArticles } from '@esportstalks/backend'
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

      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Esports News &amp; Analysis
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Breaking updates, tournament recaps, Rostermania coverage, and features.
        </p>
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

      {/* Articles Grid */}
      {paginated.length === 0 ? (
        <EmptyState
          title="No articles found"
          description="Try clearing your game or category filter to view all stories."
          actionHref="/news"
          actionLabel="Reset filters"
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((a) => (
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
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        buildHref={(p) => buildUrl({ page: p })}
      />
    </div>
  )
}
