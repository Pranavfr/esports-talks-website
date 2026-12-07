import Link from 'next/link'
import { getPublishedArticles } from '@esportstalks/backend'

export const revalidate = 60

export default async function NewsIndexPage() {
  const articles = await getPublishedArticles()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-black text-white">
          Esports News &amp; Analysis
        </h1>
        <p className="mt-1 text-sm text-purple-200/70">
          Breaking updates, match recaps, Rostermania, and industry coverage.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <Link
            key={article.id}
            href={`/news/${article.slug}`}
            className="flex flex-col justify-between rounded-2xl border border-purple-500/20 bg-[#0E071D] p-5 transition hover:border-purple-400/60"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-purple-300">
                <span>{article.category}</span>
                {article.gameSlug && <span>{article.gameSlug}</span>}
              </div>
              <h2 className="font-display text-lg font-bold text-white">
                {article.title}
              </h2>
              <p className="text-xs leading-relaxed text-purple-100/70">
                {article.excerpt}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-purple-500/15 pt-3 text-xs text-purple-300/60">
              <span>{article.authorName}</span>
              <span>{new Date(article.publishedAt).toLocaleDateString('en-IN')}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
