import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedPublishedArticles, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDateShort, paginate } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'News',
  description: 'Latest esports news, match recaps, roster updates, and explainers.',
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; game?: string; page?: string }>
}) {
  const { category, game, page } = await searchParams
  const [articles, shell] = await Promise.all([
    cachedPublishedArticles(),
    cachedShellData(),
  ])

  const categories = Array.from(
    new Set(articles.map((a) => a.category).filter(Boolean))
  )

  const filtered = articles.filter((a) => {
    if (category && a.category.toLowerCase() !== category.toLowerCase()) return false
    if (game && a.gameSlug !== game) return false
    return true
  })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  const buildFilterHref = (nextCat?: string, nextGame?: string) => {
    const p = new URLSearchParams()
    if (nextCat) p.set('category', nextCat)
    if (nextGame) p.set('game', nextGame)
    const qs = p.toString()
    return qs ? `/news?${qs}` : '/news'
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Esports Arena Collage Banner.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'News' }]} />
      </div>

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          News
        </h1>
        <p className="mt-1.5 text-sm text-white/80">
          Tournament recaps, roster moves, and plain-language explainers.
        </p>
      </header>

      {/* Filter chips */}
      <div className="no-scrollbar -mx-4 mb-6 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <Link
          href="/news"
          className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
            !category && !game
              ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
              : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
          }`}
        >
          All
        </Link>
        {categories.map((cat) => {
          const active = category?.toLowerCase() === cat.toLowerCase()
          return (
            <Link
              key={cat}
              href={buildFilterHref(active ? undefined : cat, game)}
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                  : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
              }`}
            >
              {cat}
            </Link>
          )
        })}
        {shell.games.map((g) => {
          const active = game === g.slug
          return (
            <Link
              key={g.id}
              href={buildFilterHref(category, active ? undefined : g.slug)}
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                  : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
              }`}
            >
              {g.shortName}
            </Link>
          )
        })}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No articles match this filter"
          description="Try clearing your filter or check back soon for new stories."
          actionLabel="View all news"
          actionHref="/news"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((article, idx) => (
              <Link
                key={article.id}
                href={`/news/${article.slug}`}
                className="et-card group flex flex-col overflow-hidden transition hover:border-[#5B2FA3]"
              >
                <Media
                  src={article.coverImageUrl}
                  alt={article.title}
                  fallbackText={article.category}
                  priority={idx === 0}
                  className="aspect-video w-full"
                  imgClassName="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                  rounded="none"
                />
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="inline-block rounded-full bg-[#EDE6FA] px-2.5 py-0.5 text-xs font-semibold text-[#5B2FA3]">
                      {article.category}
                    </span>
                    <h2 className="mt-2.5 line-clamp-2 font-heading text-lg font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                      {article.title}
                    </h2>
                  </div>
                  <p className="mt-4 text-xs text-[#5F5875]">
                    {article.authorName} · {formatDateShort(article.publishedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/news"
            searchParams={{ category, game }}
          />
        </>
      )}
    </div>
  )
}
