import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Calendar, Clock, Sparkles, Tag, User } from 'lucide-react'
import { getArticleBySlug, getPublishedArticles } from '@esportstalks/backend'

export const revalidate = 60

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

  const wordCount = article.contentMarkdown.trim().split(/\s+/).filter(Boolean).length
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200))
  const related = allArticles
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3)

  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/news"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300/80 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All news &amp; analysis</span>
        </Link>
      </div>

      {/* Article Header Card */}
      <header className="space-y-5 rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
          <span className="rounded bg-purple-600/30 px-2.5 py-0.5 text-purple-200">
            {article.category}
          </span>
          {article.gameSlug && (
            <Link
              href={`/${article.gameSlug}`}
              className="rounded bg-white/5 px-2.5 py-0.5 font-mono text-purple-200 transition hover:bg-white/10 hover:text-white"
            >
              {article.gameSlug.toUpperCase()}
            </Link>
          )}
          {article.isEditorsPick && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2.5 py-0.5 text-amber-300">
              <Sparkles className="h-3 w-3" />
              Editor&apos;s Pick
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
          {article.title}
        </h1>

        {article.excerpt && (
          <p className="text-base leading-relaxed text-purple-100/80">
            {article.excerpt}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-purple-500/20 pt-4 text-xs text-purple-200/75">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-purple-400" />
            By <strong className="text-white">{article.authorName}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Calendar className="h-3.5 w-3.5 text-purple-400" />
            {new Date(article.publishedAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Clock className="h-3.5 w-3.5 text-purple-400" />
            {readMinutes} min read
          </span>
        </div>
      </header>

      {/* Cover Image */}
      {article.coverImageUrl && (
        <div className="overflow-hidden rounded-2xl border border-purple-500/25 bg-[#090414]">
          <img
            src={article.coverImageUrl}
            alt={article.title}
            className="max-h-[480px] w-full object-cover"
          />
        </div>
      )}

      {/* Article Body */}
      <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm leading-7 text-purple-100/90 whitespace-pre-line sm:p-8 sm:text-base sm:leading-8">
        {article.contentMarkdown}
      </div>

      {/* Tags */}
      {article.tags && article.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-purple-300/70">
            <Tag className="h-3 w-3 text-purple-400" />
            Tags:
          </span>
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-purple-500/25 bg-[#150B2B] px-3 py-1 text-xs font-semibold text-purple-200"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* More Stories */}
      {related.length > 0 && (
        <section className="space-y-4 border-t border-purple-500/20 pt-6">
          <h2 className="font-display text-lg font-bold text-white">
            More Stories
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/news/${r.slug}`}
                className="group overflow-hidden rounded-2xl border border-purple-500/20 bg-[#0D061B] transition hover:border-purple-400/60"
              >
                {r.coverImageUrl && (
                  <img
                    src={r.coverImageUrl}
                    alt={r.title}
                    className="h-28 w-full border-b border-purple-500/15 object-cover"
                  />
                )}
                <div className="p-4">
                  <span className="text-[10px] font-bold uppercase text-purple-400">
                    {r.category}
                  </span>
                  <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-white group-hover:text-purple-300">
                    {r.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
