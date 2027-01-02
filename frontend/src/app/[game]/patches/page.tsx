import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { FileText, ArrowUpRight, Sparkles } from 'lucide-react'
import { cachedPublishedArticles, cachedShellData } from '@/lib/cache'
import { formatDateShort } from '@/lib/format'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  const label = game.toUpperCase()
  return buildPageMetadata({
    title: `${label} Patch Updates & Notes`,
    description: `Latest ${label} patch notes, balance changes, weapon updates, and meta breakdowns on EsportsTalks.`,
    path: `/${game}/patches`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

export default async function GamePatchesPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const [shell, articles] = await Promise.all([
    cachedShellData(),
    cachedPublishedArticles(gameSlug).catch(() => []),
  ])
  const gameObj = shell.games.find((g) => g.slug === gameSlug.toLowerCase())
  const gameName = gameObj?.shortName || gameObj?.name || gameSlug.toUpperCase()

  const patches = (articles ?? []).filter((a) => {
    const cat = (a.category ?? '').toLowerCase()
    const title = (a.title ?? '').toLowerCase()
    return cat.includes('patch') || cat.includes('update') || /\bpatch\b|\bupdate\b|v\d+\.\d+/i.test(title)
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Patch Tracker · {gameName}
          </span>
          <h2 className="mt-1 font-heading text-xl font-extrabold text-white sm:text-2xl">
            {gameName} Patch Updates &amp; Meta Notes
          </h2>
          <p className="mt-0.5 text-xs text-white/65">
            All official balance changes, weapon buffs/nerfs, and seasonal updates for {gameName}.
          </p>
        </div>
        <span className="rounded-xl border border-white/[0.08] bg-white/[0.05] px-3 py-1.5 font-mono text-xs font-bold text-[#C4A8FF]">
          {patches.length} {patches.length === 1 ? 'Patch' : 'Patches'}
        </span>
      </div>

      {patches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-10 text-center text-white">
          <FileText className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h3 className="mt-3 font-heading text-base font-bold text-white">
            No {gameName} patch notes published yet
          </h3>
          <p className="mt-1 text-xs text-white/60">
            Publish an article categorized as <code className="text-[#C4A8FF]">patch_notes</code> (or with &ldquo;Patch&rdquo; / &ldquo;Update&rdquo; in the title) in CMS or MCP and it will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {patches.map((art) => (
            <Link
              key={art.id}
              href={`/news/${art.slug}`}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:-translate-y-0.5 hover:border-[#8E5CF6]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase text-[#C4A8FF]">
                  <span>{(art.category || 'patch').replace(/_/g, ' ')}</span>
                  <span className="text-white/50">
                    {formatDateShort(art.publishedAt) ?? ''}
                  </span>
                </div>
                <h3 className="mt-2 font-heading text-base font-bold leading-snug text-white group-hover:text-[#C4A8FF]">
                  {art.title}
                </h3>
                {art.excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-white/65">{art.excerpt}</p>
                )}
              </div>
              <div className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#C4A8FF]">
                Read Patch Notes
                <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
