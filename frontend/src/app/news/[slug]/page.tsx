import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cachedArticleBySlug, cachedPublishedArticles } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { InShort } from '@/components/wiki/InShort'
import { Media } from '@/components/ui/Media'
import { MarkdownBody } from '@/components/ui/MarkdownBody'
import { estimateReadTime, formatDateShort } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = await cachedArticleBySlug(slug)
  if (!article) return { title: 'Article not found' }

  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
      images: article.coverImageUrl ? [article.coverImageUrl] : ['/logo.png'],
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
    .filter(
      (a) =>
        a.slug !== article.slug &&
        ((article.gameSlug && a.gameSlug === article.gameSlug) ||
          a.category === article.category)
    )
    .slice(0, 2)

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
    <article className="mx-auto max-w-[780px] px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: 'News', href: '/news' },
          { label: article.category, href: `/news?category=${encodeURIComponent(article.category)}` },
          { label: article.title },
        ]}
      />

      <header className="mb-6">
        <span className="inline-block rounded-full bg-[#EDE6FA] px-3 py-1 text-xs font-bold text-[#5B2FA3]">
          {article.category}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-[#2A1556] sm:text-4xl">
          {article.title}
        </h1>
        <p className="mt-3 text-sm text-[#5F5875]">
          By <strong className="text-[#1E1633]">{article.authorName}</strong> ·{' '}
          {formatDateShort(article.publishedAt)} · {readTime}
        </p>
      </header>

      <div className="space-y-6">
        <InShort clauses={[]} text={article.excerpt} />

        {article.coverImageUrl && (
          <Media
            src={article.coverImageUrl}
            alt={article.title}
            fallbackText={article.category}
            priority
            className="aspect-video w-full border border-[#E4DCF4]"
            rounded="2xl"
          />
        )}

        <div className="et-card p-6 sm:p-8">
          <MarkdownBody content={article.contentMarkdown} />
        </div>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#E4DCF4] bg-white px-3 py-1 text-xs font-semibold text-[#5F5875]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {related.length > 0 && (
          <section aria-label="Related stories" className="pt-4">
            <h2 className="mb-4 text-xl font-bold text-[#2A1556]">
              Related stories
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/news/${r.slug}`}
                  className="et-card group overflow-hidden transition hover:border-[#5B2FA3]"
                >
                  <Media
                    src={r.coverImageUrl}
                    alt={r.title}
                    fallbackText={r.category}
                    className="aspect-video w-full"
                    rounded="none"
                  />
                  <div className="p-4">
                    <span className="text-xs font-semibold text-[#5B2FA3]">
                      {r.category}
                    </span>
                    <h3 className="mt-1 line-clamp-2 font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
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
