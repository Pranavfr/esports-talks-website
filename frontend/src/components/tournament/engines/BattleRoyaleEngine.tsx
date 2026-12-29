import Link from 'next/link'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { Term } from '@/components/ui/Term'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'
import type { BrStandingRow } from '@esportstalks/backend'

export interface TournamentMatchFixtureMeta {
  round: string | null
  roundOrder: number | null
  bracketSide:
    | 'group'
    | 'swiss'
    | 'play_in'
    | 'upper'
    | 'lower'
    | 'grand_final'
    | 'single_elim'
    | 'third_place'
    | null
  slotOrder: number | null
  group: string | null
  teamATbdLabel?: string | null
  teamBTbdLabel?: string | null
  nextMatchLabel?: string | null
  loserNextLabel?: string | null
  matchUrl?: string | null
}

export interface TournamentMatchItem {
  id: string
  stageName: string | null
  groupName?: string | null
  matchNumber: number
  title: string
  mapName: string | null
  status: string
  scheduledAt?: string | null
  streamUrl?: string | null
  teamAId?: string | null
  teamAName: string | null
  teamATag: string | null
  teamASlug?: string | null
  teamALogoUrl?: string | null
  teamBId?: string | null
  teamBName: string | null
  teamBTag: string | null
  teamBSlug?: string | null
  teamBLogoUrl?: string | null
  teamAScore: number | null
  teamBScore: number | null
  seriesMaps: { map: string; teamA: number; teamB: number }[]
  fixture?: TournamentMatchFixtureMeta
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
        <h2 className="font-heading text-xl font-bold text-white">Standings</h2>
        {standings.length === 0 ? (
          <EmptyState
            title="Standings not posted yet"
            description="Lobby results will update the overall table as matches finish."
            actionLabel="All tournaments"
            actionHref={`/${gameSlug}/tournaments`}
          />
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-4 py-3.5">#</th>
                  <th className="px-4 py-3.5">Team</th>
                  <th className="px-4 py-3.5 text-right">Matches</th>
                  <th className="px-4 py-3.5 text-right">WWCD</th>
                  <th className="px-4 py-3.5 text-right">Place Pts</th>
                  <th className="px-4 py-3.5 text-right">Kills</th>
                  <th className="px-4 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {standings.map((row) => (
                  <tr key={row.teamId} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3 font-mono font-bold tabular-nums text-white/55">
                      {row.rank}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#120926] p-0.5">
                          <Media
                            src={row.teamLogoUrl}
                            alt={row.teamName}
                            fallbackText={row.teamTag || row.teamName}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-contain"
                            rounded="none"
                          />
                        </div>
                        <span className="font-heading font-bold text-white">
                          {row.teamName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/75">
                      {row.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                      {row.wwcd}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/75">
                      {row.placementPoints}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/80">
                      {row.rawElims !== undefined ? row.rawElims : row.elimPoints}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-extrabold tabular-nums text-[#C4A8FF]">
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
          <h2 className="font-heading text-xl font-bold text-white">
            Match Lobbies
          </h2>
          <div className="space-y-3">
            {matches.map((m) => (
              <details
                key={m.id}
                className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl"
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-white/[0.04]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-bold text-white">
                      {m.title || `Match ${m.matchNumber}`}
                    </span>
                    {m.mapName && (
                      <span className="rounded-full border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C4A8FF]">
                        {m.mapName}
                      </span>
                    )}
                    {m.stageName && (
                      <span className="text-xs text-white/55">{m.stageName}</span>
                    )}
                  </div>
                  <StatusPill status={m.status} />
                </summary>
                {m.brResults.length > 0 ? (
                  <div className="overflow-x-auto border-t border-white/10">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead className="bg-white/[0.04] font-mono text-[11px] font-bold text-white/60 uppercase">
                        <tr>
                          <th className="px-4 py-2.5">Place</th>
                          <th className="px-4 py-2.5">Team</th>
                          <th className="px-4 py-2.5 text-right">Placement pts</th>
                          <th className="px-4 py-2.5 text-right">Kills</th>
                          <th className="px-4 py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {m.brResults.map((r) => (
                          <tr key={r.teamId} className="hover:bg-white/[0.03]">
                            <td className="px-4 py-2 font-mono font-bold tabular-nums text-white">
                              #{r.placement} {r.isWwcd ? '🏆' : ''}
                            </td>
                            <td className="px-4 py-2 font-semibold text-white/90">
                              {r.teamName}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums text-white/70">
                              {r.placementPoints}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums text-white/75">
                              {r.elims}
                            </td>
                            <td className="px-4 py-2 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                              {r.totalPoints}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="border-t border-white/10 px-5 py-3 text-sm text-white/55">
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
          <h2 className="font-heading text-xl font-bold text-white">
            Top Players
          </h2>
          <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0B0814]/75 text-white backdrop-blur-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold tracking-wider text-white/60 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Player</th>
                  <th className="px-4 py-3.5 text-right">Matches</th>
                  <th className="px-4 py-3.5 text-right">Kills</th>
                  <th className="px-4 py-3.5 text-right">MVPs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {playerStats.slice(0, 10).map((p) => (
                  <tr key={p.playerId} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#120926]">
                          <Media
                            src={p.playerPhotoUrl}
                            alt={p.playerIgn}
                            fallbackText={p.playerIgn}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover object-top"
                            rounded="none"
                          />
                        </div>
                        <div>
                          {p.playerSlug ? (
                            <Link
                              href={playerProfileHref(gameSlug, p.playerSlug)}
                              className="font-heading font-bold text-white hover:text-[#C4A8FF] hover:underline"
                            >
                              {p.playerIgn}
                            </Link>
                          ) : (
                            <span className="font-heading font-bold text-white">
                              {p.playerIgn}
                            </span>
                          )}
                          {p.teamTag && (
                            <span className="ml-2 font-mono text-xs text-white/55">
                              {p.teamTag}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white/75">
                      {p.matchesPlayed}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#C4A8FF]">
                      {p.elims}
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
