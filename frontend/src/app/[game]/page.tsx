import Link from 'next/link'
import {
  getTournamentsList,
  getTeamRankings,
  getTransfersList,
  getPublishedArticles,
} from '@esportstalks/backend'

export const revalidate = 60

export default async function GameOverviewPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const [tournaments, rankings, transfers, articles] = await Promise.all([
    getTournamentsList(game),
    getTeamRankings(game),
    getTransfersList(game),
    getPublishedArticles(game),
  ])

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h2 className="font-display text-xl font-bold text-white">
          Tournaments
        </h2>
        {tournaments.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm text-purple-200/70">
            No tournaments published for this title yet. Add one in the CMS.
          </div>
        ) : (
          <div className="space-y-3">
            {tournaments.map((t) => (
              <Link
                key={t.id}
                href={`/${game}/tournaments/${t.slug}`}
                className="block rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase text-purple-300">
                    {t.tier} · {t.organizer}
                  </span>
                  <span className="rounded bg-purple-600/30 px-2 py-0.5 font-bold uppercase text-purple-100">
                    {t.status}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                  {t.name}
                </h3>
                <p className="mt-1 text-xs text-purple-200/70">
                  Prize Pool: ₹{t.prizePoolInr.toLocaleString('en-IN')} (≈ $
                  {t.prizePoolUsd.toLocaleString('en-US')})
                </p>
              </Link>
            ))}
          </div>
        )}

        <h2 className="pt-2 font-display text-xl font-bold text-white">
          Latest Stories
        </h2>
        <div className="space-y-3">
          {articles.map((a) => (
            <Link
              key={a.id}
              href={`/news/${a.slug}`}
              className="block rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/50"
            >
              <span className="text-[10px] font-bold uppercase text-purple-400">
                {a.category}
              </span>
              <h3 className="mt-1 font-display text-sm font-bold text-white">
                {a.title}
              </h3>
            </Link>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">
              Top Teams
            </h2>
            <Link
              href={`/${game}/rankings`}
              className="text-xs font-semibold text-purple-300"
            >
              View All →
            </Link>
          </div>
          <div className="divide-y divide-purple-500/15 rounded-2xl border border-purple-500/20 bg-[#0D061B]">
            {rankings.slice(0, 5).map((r) => (
              <Link
                key={r.teamId}
                href={`/${game}/teams/${r.teamSlug}`}
                className="flex items-center justify-between px-4 py-3 text-sm hover:bg-purple-950/30"
              >
                <span className="font-semibold text-white">
                  #{r.rank} {r.teamName}
                </span>
                <span className="font-mono text-xs text-purple-300">
                  {r.points} pts
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-white">
            Recent Transfers
          </h2>
          <div className="space-y-2">
            {transfers.slice(0, 4).map((tr) => (
              <div
                key={tr.id}
                className="rounded-xl border border-purple-500/20 bg-[#0D061B] p-3 text-xs"
              >
                <p className="font-bold text-white">{tr.playerIgn}</p>
                <p className="text-purple-300">
                  {tr.fromTeamName ?? 'Free Agent'} →{' '}
                  {tr.toTeamName ?? 'Free Agent'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
