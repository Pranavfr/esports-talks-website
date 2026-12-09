import Link from 'next/link'
import { Newspaper, Sparkles } from 'lucide-react'
import { getPublishedArticles } from '@esportstalks/backend'

export const revalidate = 60

export default async function NewsIndexPage() {
  const articles = await getPublishedArticles()

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
          Editorial &amp; Coverage
        </p>
        <h1 className="mt-2 font-display text-4xl font-black uppercase tracking-tight text-white sm:text-5xl">
          Esports News &amp; Analysis
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-purple-200/75">
          Breaking updates, match recaps, Rostermania, and industry coverage.
        </p>
      </section>

      {articles.length === 0 ? (
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-12 text-center">
          <Newspaper className="mx-auto h-8 w-8 text-purple-400/60" />
          <p className="mt-3 font-display text-lg font-bold text-white">
            No articles published yet
          </p>
          <p className="mt-1 text-xs text-purple-200/70">
            Publish stories in the CMS Newsroom to feature them here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <Link
              key={article.id}
              href={`/news/${article.slug}`}
              className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-purple-500/20 bg-[#0D061B] transition hover:-translate-y-0.5 hover:border-purple-400/60 hover:bg-[#120826]"
            >
              <div>
                {article.coverImageUrl ? (
                  <div className="h-44 w-full overflow-hidden border-b border-purple-500/15 bg-[#090414]">
                    <img
                      src={article.coverImageUrl}
                      alt={article.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex h-44 w-full items-center justify-center border-b border-purple-500/15 bg-gradient-to-br from-[#160B2E] to-[#090414] text-purple-400/40">
                    <Newspaper className="h-10 w-10" />
                  </div>
                )}

                <div className="space-y-2.5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-purple-600/30 px-2 py-0.5 text-purple-200">
                        {article.category}
                      </span>
                      {article.isEditorsPick && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-300">
                          <Sparkles className="h-2.5 w-2.5" />
                          Pick
                        </span>
                      )}
                    </div>
                    {article.gameSlug && (
                      <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-purple-300">
                        {article.gameSlug.toUpperCase()}
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-2 font-display text-lg font-bold leading-snug text-white group-hover:text-purple-300">
                    {article.title}
                  </h2>

                  {article.excerpt && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-purple-100/70">
                      {article.excerpt}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-purple-500/15 px-5 py-3 text-xs text-purple-300/70">
                <span className="font-medium text-purple-200">
                  {article.authorName}
                </span>
                <span className="font-mono text-[11px]">
                  {new Date(article.publishedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
