import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowLeft, Award, ExternalLink, Gamepad2, ShieldCheck } from 'lucide-react'
import { getPublicContributorByHandle } from '@esportstalks/backend'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const contributor = await getPublicContributorByHandle(slug)
  if (!contributor) return { title: 'Contributor Not Found · EsportsTalks' }
  return {
    title: `${contributor.displayName} · EsportsTalks Contributor Portfolio`,
    description: `${contributor.displayName} (${contributor.roleLabel}) — ${contributor.totalEdits} verified esports wiki contributions on EsportsTalks.`,
  }
}

export default async function ContributorPortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const contributor = await getPublicContributorByHandle(slug)
  if (!contributor) notFound()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/contributors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300/80 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All contributors</span>
        </Link>

        <Link
          href="/contribute"
          className="text-xs font-bold text-purple-300 hover:text-white"
        >
          Become a Contributor →
        </Link>
      </div>

      {/* Portfolio Hero */}
      <section className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Verified EsportsTalks Contributor</span>
            </div>

            <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
              {contributor.displayName}
            </h1>
            <p className="text-sm font-semibold text-purple-200/80">
              {contributor.roleLabel} · {contributor.country}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {contributor.socialOrPortfolioUrl && (
              <a
                href={contributor.socialOrPortfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-purple-500/30 bg-[#150B2B] px-4 text-xs font-bold text-purple-100 hover:border-purple-400 hover:text-white"
              >
                <span>Social / Profile</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <div className="rounded-xl border border-purple-500/30 bg-[#080312] px-5 py-2.5 text-center">
              <p className="font-mono text-2xl font-black text-white">
                {contributor.totalEdits}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/75">
                Verified Contributions
              </p>
            </div>
          </div>
        </div>

        {/* Breakdown Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-purple-500/15 pt-5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Orgs & Rosters', value: contributor.breakdown.orgs },
            { label: 'Players & Stats', value: contributor.breakdown.players },
            { label: 'Tournaments', value: contributor.breakdown.tournaments },
            { label: 'Rostermania', value: contributor.breakdown.transfers },
            { label: 'Game Codex', value: contributor.breakdown.codex },
            { label: 'News & Pages', value: contributor.breakdown.articles },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-purple-500/20 bg-[#080312] p-3 text-center"
            >
              <p className="font-mono text-xl font-black text-white">{m.value}</p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                {m.label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-purple-200/80">
          <Gamepad2 className="h-4 w-4 text-purple-400" />
          <span className="font-semibold">Game Scope:</span>
          {contributor.allGamesAccess ? (
            <span className="rounded bg-purple-600/25 px-2.5 py-0.5 font-bold text-purple-200">
              All Games
            </span>
          ) : (
            contributor.games.map((g) => (
              <Link
                key={g.id}
                href={`/${g.slug}`}
                className="rounded bg-white/5 px-2.5 py-0.5 font-semibold text-purple-200 hover:text-white"
              >
                {g.shortName}
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Recent Verified Credits */}
      <section className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Award className="h-5 w-5 text-purple-400" />
            <span>Recent Proof-of-Work Contributions</span>
          </h2>
          <span className="text-xs text-purple-300/70">
            Latest {contributor.recentActivity.length} logged actions
          </span>
        </div>

        {contributor.recentActivity.length === 0 ? (
          <p className="text-xs text-purple-200/70">
            Verified database contributions will be listed here automatically.
          </p>
        ) : (
          <div className="divide-y divide-purple-500/15">
            {contributor.recentActivity.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-purple-600/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-purple-200">
                    {item.action}
                  </span>
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="font-bold text-white hover:text-purple-300 hover:underline"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span className="font-semibold capitalize text-white">
                      {item.label}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-purple-300/65">
                  {new Date(item.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
