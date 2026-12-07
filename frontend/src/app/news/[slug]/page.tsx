import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getArticleBySlug } from '@esportstalks/backend'

export const revalidate = 60

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const article = await getArticleBySlug(slug)
  if (!article) notFound()

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/news"
        className="inline-block text-xs font-semibold text-purple-300 hover:text-white"
      >
        ← Back to News
      </Link>

      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
          <span>{article.category}</span>
          {article.gameSlug && <span>· {article.gameSlug.toUpperCase()}</span>}
        </div>
        <h1 className="font-display text-3xl font-black leading-tight text-white sm:text-4xl">
          {article.title}
        </h1>
        <p className="text-base text-purple-100/75">{article.excerpt}</p>
        <div className="text-xs text-purple-300/65">
          By <span className="font-semibold text-white">{article.authorName}</span> ·{' '}
          {new Date(article.publishedAt).toLocaleDateString('en-IN')}
        </div>
      </header>

      <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm leading-7 text-purple-100/85 whitespace-pre-line">
        {article.contentMarkdown}
      </div>
    </article>
  )
}
