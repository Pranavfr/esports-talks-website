import Link from 'next/link'
import { getTeamRankings, getPlayerRankings } from '@esportstalks/backend'

export const revalidate = 60

export default async function GameRankingsPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const [rankings, playerRankings] = await Promise.all([
    getTeamRankings(game),
    getPlayerRankings(game),
  ])

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          Power Rankings &amp; Standings
        </h2>
        <p className="text-xs text-purple-200/70">
          Official circuit points and EsportsTalks Power Index.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Trend</th>
              <th className="px-4 py-3">Team</th>
              <th className="px-4 py-3 text-right">Events</th>
              <th className="px-4 py-3 text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-500/10">
            {rankings.map((r) => {
              const delta = r.previousRank ? r.previousRank - r.rank : 0
              return (
                <tr key={r.teamId} className="hover:bg-purple-950/25">
                  <td className="px-4 py-3 font-mono font-bold text-purple-300">
                    #{r.rank}
                  </td>
                  <td
                    className={`px-4 py-3 text-xs font-bold ${
                      delta > 0
                        ? 'text-emerald-400'
                        : delta < 0
                          ? 'text-rose-400'
                          : 'text-purple-300/50'
                    }`}
                  >
                    {delta > 0
                      ? `▲ ${delta}`
                      : delta < 0
                        ? `▼ ${Math.abs(delta)}`
                        : '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-white">
                    <Link
                      href={`/${game}/teams/${r.teamSlug}`}
                      className="hover:text-purple-300"
                    >
                      {r.teamName}{' '}
                      <span className="text-xs text-purple-300/60">
                        [{r.teamTag}]
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right text-purple-200/80">
                    {r.eventsCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-black text-white">
                    {r.points.toLocaleString('en-IN')}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {playerRankings.length > 0 && (
        <div className="space-y-3 pt-4">
          <h3 className="font-display text-xl font-bold text-white">
            Player Power Rankings
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-purple-500/20 bg-[#0D061B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-purple-500/20 bg-purple-950/35 text-[11px] font-bold uppercase tracking-wider text-purple-300">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3 text-right">Events</th>
                  <th className="px-4 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {playerRankings.map((pr) => (
                  <tr key={pr.playerId} className="hover:bg-purple-950/25">
                    <td className="px-4 py-3 font-mono font-bold text-purple-300">
                      #{pr.rank}
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">
                      {pr.playerSlug ? (
                        <Link
                          href={`/${game}/players/${pr.playerSlug}`}
                          className="hover:text-purple-300"
                        >
                          {pr.playerIgn}
                        </Link>
                      ) : (
                        pr.playerIgn
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-purple-200/80">
                      {pr.eventsCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-black text-white">
                      {pr.points.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
