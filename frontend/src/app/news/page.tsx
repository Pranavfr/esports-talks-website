import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowRight, Clock, Newspaper } from 'lucide-react'
import { cachedPublishedArticles, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { NewsFilterBar } from '@/components/news/NewsFilterBar'
import { CyberFeatureCard } from '@/components/ui/EsportsCards'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { estimateReadTime, formatDateShort, paginate } from '@/lib/format'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Stories & News',
  description: 'Latest esports news, match recaps, roster updates, and plain-language explainers.',
  path: '/news',
})

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; game?: string; q?: string; page?: string }>
}) {
  const { category, game, q, page } = await searchParams
  const [articles, shell] = await Promise.all([
    cachedPublishedArticles(),
    cachedShellData(),
  ])

  const catMap = new Map<string, string>()
  for (const a of articles) {
    const raw = a.category?.trim()
    if (!raw) continue
    const key = raw.toLowerCase()
    if (!catMap.has(key)) catMap.set(key, raw)
  }
  const categories = Array.from(catMap.values())

  const gameCountMap = new Map<string, number>()
  for (const a of articles) {
    if (!a.gameSlug) continue
    const slug = a.gameSlug.toLowerCase()
    gameCountMap.set(slug, (gameCountMap.get(slug) ?? 0) + 1)
  }
  const activeGames = shell.games
    .filter((g) => gameCountMap.has(g.slug.toLowerCase()))
    .map((g) => ({
      slug: g.slug,
      name: g.shortName || g.name,
      count: gameCountMap.get(g.slug.toLowerCase()) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  const searchLower = q?.trim().toLowerCase() ?? ''
  const filtered = articles.filter((a) => {
    if (category && a.category.toLowerCase() !== category.toLowerCase()) return false
    if (game && a.gameSlug?.toLowerCase() !== game.toLowerCase()) return false
    if (searchLower) {
      const hay = `${a.title} ${a.excerpt ?? ''} ${a.category} ${a.authorName ?? ''} ${(a.tags ?? []).join(' ')}`.toLowerCase()
      if (!hay.includes(searchLower)) return false
    }
    return true
  })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  const showLeadFeature = currentPage === 1 && !category && !game && !searchLower && items.length > 0
  const leadArticle = showLeadFeature ? items[0] : null
  const gridArticles = showLeadFeature ? items.slice(1) : items

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] px-4 py-4 sm:px-6 sm:py-6">
      <PageBackdrop src="/Esports Arena Collage Banner.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Stories' }]} />
      </div>

      {/* Editorial Header */}
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <Newspaper className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
            <span className="font-mono text-[11px] font-bold tracking-widest text-[#C4A8FF] uppercase">
              The EsportsTalks Journal
            </span>
          </div>
          <h1 className="mt-0.5 font-heading text-2xl font-extrabold text-white sm:text-3xl">
            Stories &amp; Deep Dives
          </h1>
          <p className="mt-1 text-xs text-white/75 sm:text-sm">
            Tournament recaps, Rostermania reports, and plain-language tactical breakdowns.
          </p>
        </div>

        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-xs">
          {filtered.length} {filtered.length === 1 ? 'story' : 'stories'}
        </span>
      </header>

      <NewsFilterBar
        categories={categories}
        games={activeGames}
        activeCategory={category ?? ''}
        activeGame={game ?? ''}
        activeQuery={q ?? ''}
        totalStories={articles.length}
      />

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
              className="group relative grid grid-cols-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-2xl transition duration-300 hover:-translate-y-1 hover:border-[#C4B5FD]/30 hover:bg-[#15151A] lg:grid-cols-12"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#120926] lg:col-span-7 lg:min-h-[300px] lg:h-full">
                <Media
                  src={leadArticle.coverImageUrl}
                  alt={leadArticle.title}
                  fallbackText={leadArticle.category}
                  priority
                  className="absolute inset-0 h-full w-full"
                  imgClassName="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-103"
                  rounded="none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111115]/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#111115]/45"
                />
              </div>

              <div className="flex flex-col justify-between p-4 sm:p-6 lg:col-span-5 lg:p-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#5B2FA3] px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                      {leadArticle.category}
                    </span>
                    {leadArticle.gameSlug && (
                      <span className="rounded-md border border-white/[0.12] bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                        {leadArticle.gameSlug}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-white/60 sm:text-xs">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {estimateReadTime(leadArticle.contentMarkdown)}
                    </span>
                  </div>

                  <h2 className="mt-3 font-heading text-xl font-extrabold leading-snug text-white transition-colors group-hover:text-[#C4A8FF] sm:mt-3.5 sm:text-2xl sm:leading-tight lg:text-3xl">
                    {leadArticle.title}
                  </h2>

                  {leadArticle.excerpt && (
                    <p className="mt-2.5 line-clamp-3 text-[13px] leading-relaxed text-white/75 sm:mt-3 sm:line-clamp-4 sm:text-sm">
                      {leadArticle.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-white/10 pt-3 text-xs sm:mt-6 sm:pt-4">
                  <span className="min-w-0 truncate text-white/65">
                    By <strong className="text-white">{leadArticle.authorName}</strong> ·{' '}
                    {formatDateShort(leadArticle.publishedAt)}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#C4A8FF]">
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
                <CyberFeatureCard
                  key={article.id}
                  href={`/news/${article.slug}`}
                  imageUrl={article.coverImageUrl}
                  imageAlt={article.title}
                  fallbackText={article.category}
                  eyebrow={article.category}
                  meta={`${estimateReadTime(article.contentMarkdown)} · ${formatDateShort(article.publishedAt)}`}
                  title={article.title}
                  description={article.excerpt}
                  ctaLabel={`By ${article.authorName}`}
                  aspectClass="aspect-video"
                />
              ))}
            </div>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/news"
            searchParams={{ category, game, q }}
          />
        </div>
      )}
    </div>
  )
}
