import Link from 'next/link'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Term } from '@/components/ui/Term'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'
import type { BrStandingRow } from '@esportstalks/backend'

export interface TournamentMatchItem {
  id: string
  stageName: string | null
  matchNumber: number
  title: string
  mapName: string | null
  status: string
  teamAName: string | null
  teamATag: string | null
  teamBName: string | null
  teamBTag: string | null
  teamAScore: number | null
  teamBScore: number | null
  seriesMaps: { map: string; teamA: number; teamB: number }[]
  brResults: {
    teamId: string
    teamName: string
    teamTag: string
    placement: number
    placementPoints: number
    elims: number
    totalPoints: number
    isWwcd: boolean
  }[]
}

export interface TournamentPlayerStatItem {
  playerId: string
  playerIgn: string
  playerSlug: string
  playerPhotoUrl: string | null
  teamTag: string | null
  matchesPlayed: number
  elims: number
  assists: number
  damage: number
  mvps: number
  teamPlacement: number | null
}

interface BattleRoyaleEngineProps {
  gameSlug: string
  standings: BrStandingRow[]
  matches: TournamentMatchItem[]
  playerStats: TournamentPlayerStatItem[]
}

export function BattleRoyaleEngine({
  gameSlug,
  standings,
  matches,
  playerStats,
}: BattleRoyaleEngineProps) {
  return (
    <div className="space-y-6">
      <HowItWorks title="How Battle Royale scoring works">
        Teams earn <Term term="Placement Points">placement points</Term> based on
        their final rank in each lobby plus{' '}
        <Term term="Finish Points">finish points</Term> for every elimination.
        A 1st-place match win is called a <Term term="WWCD">WWCD</Term>.
      </HowItWorks>

      {/* Standings table */}
      <section aria-label="Overall standings" className="space-y-3">
        <h2 className="text-xl font-bold text-[#2A1556]">Standings</h2>
        {standings.length === 0 ? (
          <EmptyState
            title="Standings not posted yet"
            description="Lobby results will update the overall table as matches finish."
            actionLabel="All tournaments"
            actionHref={`/${gameSlug}/tournaments`}
          />
        ) : (
          <div className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">Matches</th>
                  <th className="px-4 py-3 text-right">WWCD</th>
                  <th className="px-4 py-3 text-right">Kills</th>
                  <th className="px-4 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {standings.map((row) => (
                  <tr key={row.teamId} className="hover:bg-[#F6F3FC]/60">
                    <td className="px-4 py-3 font-bold tabular-nums text-[#5F5875]">
                      {row.rank}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Media
                          src={row.teamLogoUrl}
                          alt={row.teamName}
                          fallbackText={row.teamTag || row.teamName}
                          className="h-7 w-7 shrink-0"
                          rounded="md"
                        />
                        <span className="font-bold text-[#2A1556]">
                          {row.teamName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {row.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {row.wwcd}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {row.elimPoints}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#5B2FA3]">
                      {row.totalPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Match / Lobby list */}
      {matches.length > 0 && (
        <section aria-label="Match lobbies" className="space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Match lobbies</h2>
          <div className="space-y-3">
            {matches.map((m) => (
              <details key={m.id} className="et-card overflow-hidden">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F6F3FC]/50">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#2A1556]">
                      {m.title || `Match ${m.matchNumber}`}
                    </span>
                    {m.mapName && (
                      <span className="rounded-full bg-[#EDE6FA] px-2.5 py-0.5 text-xs font-semibold text-[#5B2FA3]">
                        {m.mapName}
                      </span>
                    )}
                    {m.stageName && (
                      <span className="text-xs text-[#5F5875]">
                        {m.stageName}
                      </span>
                    )}
                  </div>
                  <StatusPill status={m.status} />
                </summary>
                {m.brResults.length > 0 ? (
                  <div className="overflow-x-auto border-t border-[#E4DCF4]">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead className="bg-[#F6F3FC] text-xs font-bold uppercase text-[#5F5875]">
                        <tr>
                          <th className="px-4 py-2.5">Place</th>
                          <th className="px-4 py-2.5">Team</th>
                          <th className="px-4 py-2.5 text-right">Placement pts</th>
                          <th className="px-4 py-2.5 text-right">Kills</th>
                          <th className="px-4 py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DCF4]">
                        {m.brResults.map((r) => (
                          <tr key={r.teamId}>
                            <td className="px-4 py-2 font-bold tabular-nums">
                              #{r.placement} {r.isWwcd ? '🏆' : ''}
                            </td>
                            <td className="px-4 py-2 font-semibold text-[#2A1556]">
                              {r.teamName}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums">
                              {r.placementPoints}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums">
                              {r.elims}
                            </td>
                            <td className="px-4 py-2 text-right font-bold tabular-nums text-[#5B2FA3]">
                              {r.totalPoints}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="border-t border-[#E4DCF4] px-5 py-3 text-sm text-[#5F5875]">
                    Lobby breakdown not recorded yet.
                  </p>
                )}
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Top players */}
      {playerStats.length > 0 && (
        <section aria-label="Top players" className="space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Top players</h2>
          <div className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3 text-right">Matches</th>
                  <th className="px-4 py-3 text-right">Kills</th>
                  <th className="px-4 py-3 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {playerStats.slice(0, 10).map((p) => (
                  <tr key={p.playerId} className="hover:bg-[#F6F3FC]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Media
                          src={p.playerPhotoUrl}
                          alt={p.playerIgn}
                          fallbackText={p.playerIgn}
                          className="h-8 w-8 shrink-0"
                          rounded="full"
                        />
                        <div>
                          {p.playerSlug ? (
                            <Link
                              href={playerProfileHref(gameSlug, p.playerSlug)}
                              className="font-bold text-[#2A1556] hover:text-[#5B2FA3] hover:underline"
                            >
                              {p.playerIgn}
                            </Link>
                          ) : (
                            <span className="font-bold text-[#2A1556]">
                              {p.playerIgn}
                            </span>
                          )}
                          {p.teamTag && (
                            <span className="ml-2 text-xs text-[#5F5875]">
                              {p.teamTag}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {p.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#5B2FA3]">
                      {p.elims}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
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
