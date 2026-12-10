import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ArrowLeft, Calendar, Tag, User } from 'lucide-react'
import { getArticleBySlug, getPublishedArticles } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Breadcrumbs, Card, Chip, SectionHeader } from '@/components/ui/primitives'
import { formatDate } from '@/lib/format'

export const revalidate = 60
export const dynamicParams = true

export async function generateStaticParams() {
  const articles = await getPublishedArticles()
  return articles.slice(0, 20).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticleBySlug(slug)
  if (!article) return { title: 'Article Not Found' }
  return {
    title: article.title,
    description: article.excerpt || article.title,
    openGraph: article.coverImageUrl
      ? { images: [{ url: article.coverImageUrl }] }
      : undefined,
  }
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [article, allArticles] = await Promise.all([
    getArticleBySlug(slug),
    getPublishedArticles(),
  ])
  if (!article) notFound()

  const related = allArticles
    .filter(
      (a) =>
        a.id !== article.id &&
        (a.gameSlug === article.gameSlug || a.category === article.category)
    )
    .slice(0, 3)

  return (
    <article className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Newsroom', href: '/news' },
            { label: article.title },
          ]}
        />
        <Link
          href="/news"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#C6F135] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Newsroom</span>
        </Link>
      </div>

      {/* Article Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="accent">{article.category}</Chip>
          {article.gameSlug && (
            <Chip href={`/${article.gameSlug}`}>
              {article.gameSlug.toUpperCase()}
            </Chip>
          )}
        </div>

        <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-[#E8ECF4] sm:text-4xl lg:text-5xl">
          {article.title}
        </h1>

        {article.excerpt && (
          <p className="max-w-3xl text-base leading-relaxed text-[#9AA6BF]">
            {article.excerpt}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#9AA6BF]">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-[#C6F135]" aria-hidden="true" />
            <span>{article.authorName || 'Esports Talks Editorial'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#C6F135]" aria-hidden="true" />
            <span>{formatDate(article.publishedAt)}</span>
          </span>
        </div>
      </header>

      {/* Cover Image */}
      {article.coverImageUrl && (
        <Media
          src={article.coverImageUrl}
          alt={article.title}
          slug={article.slug}
          variant="cover"
          className="aspect-[16/9] w-full max-h-[520px]"
          sizes="(max-width: 1280px) 100vw, 1280px"
          priority
        />
      )}

      {/* Markdown Body */}
      <Card className="p-6 sm:p-10">
        <div className="prose prose-invert max-w-none space-y-4 text-[15px] leading-relaxed text-[#E8ECF4] [&_a]:text-[#C6F135] [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-[#C6F135] [&_blockquote]:pl-4 [&_blockquote]:text-[#9AA6BF] [&_code]:rounded [&_code]:bg-[#1C2333] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_h1]:font-display [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-5 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_li]:ml-5 [&_ol]:list-decimal [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[#232B3D] [&_td]:p-2.5 [&_th]:border [&_th]:border-[#232B3D] [&_th]:bg-[#1C2333] [&_th]:p-2.5 [&_ul]:list-disc">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {article.contentMarkdown || article.excerpt || ''}
          </ReactMarkdown>
        </div>

        {/* Tags */}
        {article.tags && article.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#232B3D] pt-5">
            <Tag className="h-4 w-4 text-[#9AA6BF]" aria-hidden="true" />
            {article.tags.map((tag) => (
              <Chip key={tag}>#{tag}</Chip>
            ))}
          </div>
        )}
      </Card>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="space-y-4">
          <SectionHeader title="Related Stories" href="/news" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {related.map((item) => (
              <Link key={item.id} href={`/news/${item.slug}`} className="group">
                <Card hover className="flex h-full flex-col overflow-hidden">
                  <Media
                    src={item.coverImageUrl}
                    alt={item.title}
                    slug={item.slug}
                    fallbackText={item.category}
                    variant="cover"
                    className="aspect-[16/9] w-full rounded-none"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C6F135]">
                      {item.category}
                    </span>
                    <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                      {item.title}
                    </h3>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
