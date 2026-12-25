import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { MatchVersusCard } from './MatchVersusCard'
import type {
  TournamentMatchItem,
  TournamentPlayerStatItem,
} from './BattleRoyaleEngine'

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
        <h2 className="font-heading text-xl font-bold text-white">Matches</h2>
        <div className="space-y-3">
          {matches.map((m) => (
            <details
              key={m.id}
              className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-white/[0.04]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-heading font-bold text-white">
                    {m.teamAName ?? 'TBD'}
                  </span>
                  <span className="rounded-lg border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 px-2.5 py-1 font-mono text-xs font-extrabold tabular-nums text-[#C4A8FF]">
                    {m.teamAScore ?? 0} : {m.teamBScore ?? 0}
                  </span>
                  <span className="font-heading font-bold text-white">
                    {m.teamBName ?? 'TBD'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {m.stageName && (
                    <span className="text-xs text-white/55">{m.stageName}</span>
                  )}
                  <StatusPill status={m.status} />
                </div>
              </summary>

              <div className="border-t border-white/10 bg-white/[0.02] px-5 py-3 text-sm">
                {m.seriesMaps.length > 0 ? (
                  <ul className="space-y-1.5">
                    {m.seriesMaps.map((sm, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span className="font-medium text-white/85">{sm.map}</span>
                        <span className="font-mono font-bold tabular-nums text-[#C4A8FF]">
                          {sm.teamA} – {sm.teamB}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-white/55">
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
          <h2 className="font-heading text-xl font-bold text-white">
            Top Performers
          </h2>
          <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Player</th>
                  <th className="px-4 py-3.5 text-right">Elims</th>
                  <th className="px-4 py-3.5 text-right">Assists</th>
                  <th className="px-4 py-3.5 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {playerStats.slice(0, 10).map((p) => (
                  <tr key={p.playerId} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3 font-heading font-bold text-white">
                      {p.playerIgn}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                      {p.elims}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/75">
                      {p.assists}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                      {p.mvps}
                    </td>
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
