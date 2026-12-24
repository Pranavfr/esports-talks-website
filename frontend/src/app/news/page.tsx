import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Clock, Newspaper } from 'lucide-react'
import { cachedPublishedArticles, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { estimateReadTime, formatDateShort, paginate } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Stories & News',
  description:
    'Latest esports news, match recaps, roster updates, and plain-language explainers.',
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

  // Only show game filter pills for games that actually have published articles
  const activeGameSlugs = new Set(
    articles.map((a) => a.gameSlug).filter((s): s is string => Boolean(s))
  )
  const activeGames = shell.games.filter((g) => activeGameSlugs.has(g.slug))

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

  const showLeadFeature = currentPage === 1 && !category && !game && items.length > 0
  const leadArticle = showLeadFeature ? items[0] : null
  const gridArticles = showLeadFeature ? items.slice(1) : items

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Esports Arena Collage Banner.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Stories' }]} />
      </div>

      {/* Editorial Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="font-mono text-xs font-bold tracking-widest text-[#C4A8FF] uppercase">
              The EsportsTalks Journal
            </span>
          </div>
          <h1 className="mt-1 font-heading text-3xl font-extrabold text-white sm:text-4xl">
            Stories &amp; Deep Dives
          </h1>
          <p className="mt-1.5 text-sm text-white/80">
            Tournament recaps, Rostermania reports, and plain-language tactical breakdowns.
          </p>
        </div>

        <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 font-mono text-xs font-bold text-white backdrop-blur-xs">
          {filtered.length} {filtered.length === 1 ? 'story' : 'stories'}
        </span>
      </header>

      {/* Clean Filter Bar (only active categories + games with stories) */}
      <div className="no-scrollbar -mx-4 mb-7 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <Link
          href="/news"
          className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition ${
            !category && !game
              ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
              : 'border-white/20 bg-white/10 text-white/90 backdrop-blur-xs hover:bg-white/20'
          }`}
        >
          All Stories
        </Link>

        {categories.map((cat) => {
          const active = category?.toLowerCase() === cat.toLowerCase()
          return (
            <Link
              key={cat}
              href={buildFilterHref(active ? undefined : cat, game)}
              className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                  : 'border-white/20 bg-white/10 text-white/90 backdrop-blur-xs hover:bg-white/20'
              }`}
            >
              {cat}
            </Link>
          )
        })}

        {activeGames.map((g) => {
          const active = game === g.slug
          return (
            <Link
              key={g.id}
              href={buildFilterHref(category, active ? undefined : g.slug)}
              className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 font-mono text-xs font-bold transition ${
                active
                  ? 'border-white bg-white text-[#190D33]'
                  : 'border-white/20 bg-black/30 text-[#C4A8FF] backdrop-blur-xs hover:border-white/40 hover:text-white'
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
          actionLabel="View all stories"
          actionHref="/news"
        />
      ) : (
        <div className="space-y-8">
          {/* Featured Lead Story */}
          {leadArticle && (
            <Link
              href={`/news/${leadArticle.slug}`}
              className="et-surface-interactive group grid grid-cols-1 overflow-hidden bg-white lg:grid-cols-[1.25fr_1fr]"
            >
              <div className="aspect-video w-full overflow-hidden bg-[#F5F2FB] lg:aspect-auto lg:min-h-[320px]">
                <Media
                  src={leadArticle.coverImageUrl}
                  alt={leadArticle.title}
                  fallbackText={leadArticle.category}
                  priority
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
                  rounded="none"
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md bg-[#5B2FA3] px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                      {leadArticle.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#5B5373]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {estimateReadTime(leadArticle.contentMarkdown)}
                    </span>
                  </div>

                  <h2 className="mt-3 font-heading text-2xl font-extrabold leading-tight text-[#190D33] transition-colors group-hover:text-[#5B2FA3] sm:text-3xl">
                    {leadArticle.title}
                  </h2>

                  {leadArticle.excerpt && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#5B5373]">
                      {leadArticle.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#EFEAF9] pt-4 text-xs">
                  <span className="text-[#5B5373]">
                    By <strong className="text-[#190D33]">{leadArticle.authorName}</strong> ·{' '}
                    {formatDateShort(leadArticle.publishedAt)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#5B2FA3]">
                    Read story
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </Link>
          )}

          {/* Remaining Stories Grid */}
          {gridArticles.length > 0 && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gridArticles.map((article) => (
                <Link
                  key={article.id}
                  href={`/news/${article.slug}`}
                  className="et-surface-interactive group flex flex-col overflow-hidden bg-white"
                >
                  <div className="aspect-video w-full overflow-hidden bg-[#F5F2FB]">
                    <Media
                      src={article.coverImageUrl}
                      alt={article.title}
                      fallbackText={article.category}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[#F3EEFC] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#5B2FA3] uppercase">
                          {article.category}
                        </span>
                        <span className="font-mono text-[11px] text-[#5B5373]">
                          {estimateReadTime(article.contentMarkdown)}
                        </span>
                      </div>
                      <h2 className="mt-2.5 line-clamp-2 font-heading text-lg font-extrabold leading-snug text-[#190D33] transition-colors group-hover:text-[#5B2FA3]">
                        {article.title}
                      </h2>
                      {article.excerpt && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5B5373]">
                          {article.excerpt}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#EFEAF9] pt-3 text-xs text-[#5B5373]">
                      <span className="truncate font-medium">
                        {article.authorName}
                      </span>
                      <span className="shrink-0 font-mono text-[11px]">
                        {formatDateShort(article.publishedAt)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/news"
            searchParams={{ category, game }}
          />
        </div>
      )}
    </div>
  )
}
