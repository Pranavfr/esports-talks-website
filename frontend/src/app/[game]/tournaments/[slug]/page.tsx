import { notFound } from 'next/navigation'
import { getTournamentsList } from '@esportstalks/backend'

export const revalidate = 30

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  const list = await getTournamentsList(game)
  const tournament = list.find((t) => t.slug === slug)
  if (!tournament) notFound()

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-500/25 bg-[#0E071D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase text-purple-300">
            {tournament.tier} · {tournament.organizer} · {tournament.venue}
          </span>
          <span className="rounded bg-purple-600/35 px-2.5 py-0.5 font-bold uppercase text-purple-100">
            {tournament.status}
          </span>
        </div>
        <h2 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">
          {tournament.name}
        </h2>
        <p className="mt-2 text-sm text-purple-100/75">
          {tournament.formatSummary}
        </p>
        <div className="mt-4 flex flex-wrap gap-6 text-xs">
          <div>
            <p className="text-purple-300/60">Prize Pool</p>
            <p className="font-mono text-base font-bold text-white">
              ₹{tournament.prizePoolInr.toLocaleString('en-IN')} ≈ $
              {tournament.prizePoolUsd.toLocaleString('en-US')}
            </p>
          </div>
          <div>
            <p className="text-purple-300/60">Schedule</p>
            <p className="font-semibold text-white">
              {new Date(tournament.startsAt).toLocaleDateString('en-IN')} –{' '}
              {new Date(tournament.endsAt).toLocaleDateString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-display text-xl font-bold text-white">
          Overall Standings
        </h3>
        {tournament.standings.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm text-purple-200/70">
            Standings will appear here as soon as match results are published in
            the CMS.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">Matches</th>
                  <th className="px-4 py-3 text-right">WWCD</th>
                  <th className="px-4 py-3 text-right">Place Pts</th>
                  <th className="px-4 py-3 text-right">Elim Pts</th>
                  <th className="px-4 py-3 text-right">Total Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {tournament.standings.map((row) => (
                  <tr key={row.teamId} className="hover:bg-purple-950/25">
                    <td className="px-4 py-3 font-mono font-bold text-purple-300">
                      #{row.rank}
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">
                      {row.teamName}{' '}
                      <span className="text-xs text-purple-300/60">
                        [{row.teamTag}]
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-purple-200/80">
                      {row.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-amber-300">
                      {row.wwcd > 0 ? `${row.wwcd} 🍗` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-purple-200/80">
                      {row.placementPoints}
                    </td>
                    <td className="px-4 py-3 text-right text-purple-200/80">
                      {row.elimPoints}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-base font-black text-white">
                      {row.totalPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
