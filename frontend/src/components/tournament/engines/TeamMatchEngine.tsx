import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { MatchVersusCard } from './MatchVersusCard'
import type { TournamentMatchItem, TournamentPlayerStatItem } from './BattleRoyaleEngine'

interface TeamMatchEngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
  playerStats: TournamentPlayerStatItem[]
  teamLogos?: Record<string, string | null>
}

export function TeamMatchEngine({
  gameSlug,
  matches,
  playerStats,
  teamLogos = {},
}: TeamMatchEngineProps) {
  if (matches.length === 0) {
    return (
      <EmptyState
        title="No matches scheduled yet"
        description="Match results and scores will appear here."
        actionLabel="All tournaments"
        actionHref={`/${gameSlug}/tournaments`}
      />
    )
  }

  const featuredMatch =
    matches.find((m) => m.status === 'live') ?? matches[0]

  return (
    <div className="space-y-6">
      {featuredMatch && (
        <MatchVersusCard
          title={featuredMatch.title || `Match ${featuredMatch.matchNumber}`}
          stageName={featuredMatch.stageName}
          status={featuredMatch.status}
          teamAName={featuredMatch.teamAName ?? 'TBD'}
          teamBName={featuredMatch.teamBName ?? 'TBD'}
          teamALogoUrl={
            featuredMatch.teamAName
              ? teamLogos[featuredMatch.teamAName.toLowerCase()]
              : null
          }
          teamBLogoUrl={
            featuredMatch.teamBName
              ? teamLogos[featuredMatch.teamBName.toLowerCase()]
              : null
          }
          teamAScore={featuredMatch.teamAScore ?? 0}
          teamBScore={featuredMatch.teamBScore ?? 0}
        />
      )}

      <section aria-label="Matches" className="space-y-3">
        <h2 className="text-xl font-bold text-[#2A1556]">Matches</h2>
        <div className="space-y-3">
          {matches.map((m) => (
            <details key={m.id} className="et-card overflow-hidden">
              <summary className="flex min-h-[44px] cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F6F3FC]/50">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#2A1556]">
                    {m.teamAName ?? 'TBD'}
                  </span>
                  <span className="rounded-lg bg-[#F6F3FC] px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#5B2FA3]">
                    {m.teamAScore ?? 0} : {m.teamBScore ?? 0}
                  </span>
                  <span className="font-bold text-[#2A1556]">
                    {m.teamBName ?? 'TBD'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {m.stageName && (
                    <span className="text-xs text-[#5F5875]">{m.stageName}</span>
                  )}
                  <StatusPill status={m.status} />
                </div>
              </summary>

              <div className="border-t border-[#E4DCF4] bg-[#F6F3FC]/50 px-5 py-3 text-sm">
                {m.seriesMaps.length > 0 ? (
                  <ul className="space-y-1">
                    {m.seriesMaps.map((sm, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span className="font-medium text-[#2A1556]">{sm.map}</span>
                        <span className="tabular-nums font-bold">
                          {sm.teamA} – {sm.teamB}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#5F5875]">
                    Per-map player stats will appear once recorded.
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>

      {playerStats.length > 0 && (
        <section aria-label="Player stats" className="space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Top performers</h2>
          <div className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3 text-right">Elims</th>
                  <th className="px-4 py-3 text-right">Assists</th>
                  <th className="px-4 py-3 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {playerStats.slice(0, 10).map((p) => (
                  <tr key={p.playerId}>
                    <td className="px-4 py-3 font-bold text-[#2A1556]">
                      {p.playerIgn}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.elims}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.assists}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.mvps}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
