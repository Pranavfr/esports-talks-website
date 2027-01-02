import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Calendar, Clock, Eye, User } from 'lucide-react'
import { cachedArticleBySlug, cachedPublishedArticles } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { ShareButton } from '@/components/ui/ShareButton'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { InShort } from '@/components/wiki/InShort'
import { Media } from '@/components/ui/Media'
import { ArticleReaderShell } from '@/components/news/ArticleReaderShell'
import { estimateReadTime, formatDateShort } from '@/lib/format'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = await cachedArticleBySlug(slug)
  if (!article) return { title: 'Article not found' }

  const image = article.coverImageUrl || '/hero-banner.webp'
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/news/${article.slug}` },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
      siteName: 'EsportsTalks',
      url: `/news/${article.slug}`,
      images: [{ url: image, alt: article.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.excerpt,
      images: [image],
    },
  }
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [article, allArticles] = await Promise.all([
    cachedArticleBySlug(slug),
    cachedPublishedArticles(),
  ])

  if (!article) notFound()

  const related = allArticles
    .filter((a) => a.slug !== article.slug)
    .sort((a, b) => {
      const aMatch =
        (article.gameSlug && a.gameSlug === article.gameSlug ? 2 : 0) +
        (a.category === article.category ? 1 : 0)
      const bMatch =
        (article.gameSlug && b.gameSlug === article.gameSlug ? 2 : 0) +
        (b.category === article.category ? 1 : 0)
      return bMatch - aMatch
    })
    .slice(0, 4)

  const readTime = estimateReadTime(article.contentMarkdown)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    author: {
      '@type': 'Person',
      name: article.authorName,
    },
    ...(article.coverImageUrl ? { image: article.coverImageUrl } : {}),
  }

  return (
    <article className="relative z-0 mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Esports Arena Collage Banner.webp" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Stories', href: '/news' },
            {
              label: article.category,
              href: `/news?category=${encodeURIComponent(article.category)}`,
            },
            { label: article.title },
          ]}
        />
      </div>

      {/* 1. Full-width Headline & Author Byline */}
      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-[#5B2FA3] px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-white uppercase shadow-xs">
            {article.category}
          </span>
          {article.gameSlug && (
            <Link
              href={`/${article.gameSlug}`}
              className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[11px] font-bold text-[#C4A8FF] uppercase backdrop-blur-xs hover:bg-white/20"
            >
              {article.gameSlug}
            </Link>
          )}
        </div>

        <h1 className="mt-4 font-heading text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          {article.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/80 sm:text-sm">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <User className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            Written by <strong className="text-white">{article.authorName}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
            <Calendar className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
            {formatDateShort(article.publishedAt)}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
            <Clock className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
            {readTime}
          </span>
          {(article.viewCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <Eye className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
              {(article.viewCount ?? 0).toLocaleString()} reads
            </span>
          )}
          <ShareButton title={article.title} text={article.excerpt} size="sm" className="ml-auto" />
        </div>
      </header>

      {/* 2. Full-Width Article Content (Image + Enlarged Text across 1240px) */}
      <div className="space-y-6">
        <InShort clauses={[]} text={article.excerpt} variant="dark" />

        <div className="[&_.prose-esports]:text-[17px] [&_.prose-esports]:leading-8 sm:[&_.prose-esports]:text-[18px]">
          <ArticleReaderShell
            slug={article.slug}
            content={article.contentMarkdown}
            coverImageUrl={article.coverImageUrl}
            title={article.title}
            category={article.category}
          />
        </div>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-white/90 backdrop-blur-xs"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {related.length > 0 && (
          <section aria-label="More stories" className="pt-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="font-heading text-2xl font-extrabold text-white">
                More Stories
              </h2>
              <Link
                href="/news"
                className="text-xs font-bold tracking-wide text-[#C4A8FF] uppercase hover:text-white hover:underline"
              >
                All stories →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/news/${r.slug}`}
                  className="et-surface-interactive group overflow-hidden bg-white"
                >
                  <div className="aspect-video w-full overflow-hidden bg-[#F5F2FB]">
                    <Media
                      src={r.coverImageUrl}
                      alt={r.title}
                      fallbackText={r.category}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  </div>
                  <div className="p-4">
                    <span className="font-mono text-[10px] font-bold tracking-wider text-[#5B2FA3] uppercase">
                      {r.category}
                    </span>
                    <h3 className="mt-1 line-clamp-2 font-heading text-sm font-extrabold leading-snug text-white group-hover:text-[#C4B5FD]">
                      {r.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
