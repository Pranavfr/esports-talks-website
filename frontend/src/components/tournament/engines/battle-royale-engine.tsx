import Link from 'next/link'
import { Crown } from 'lucide-react'
import { Media } from '@/components/ui/media'
import { Card, Chip, DataTable, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'
import type { PublicTournamentDetail } from '../types'

export function BattleRoyaleEngine({
  tournament,
  selectedStage,
}: {
  tournament: PublicTournamentDetail
  selectedStage: string
}) {
  const filteredMatches =
    selectedStage === 'all'
      ? tournament.matches
      : tournament.matches.filter((m) => m.stageName === selectedStage)

  return (
    <div className="space-y-8">
      {/* Overall Points Table */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
          Overall Points Table
        </h2>
        {tournament.standings.length === 0 ? (
          <EmptyState
            title="Standings not recorded yet"
            description="Points table will update automatically once match results are saved."
          />
        ) : (
          <DataTable
            headers={[
              { label: '#' },
              { label: 'Team' },
              { label: 'Matches', align: 'right' },
              { label: 'WWCD', align: 'right' },
              { label: 'Place Pts', align: 'right' },
              { label: 'Finishes', align: 'right' },
              { label: 'Total Pts', align: 'right' },
            ]}
          >
            {tournament.standings.map((row) => (
              <tr
                key={row.teamId}
                className="transition hover:bg-[#1C2333]"
              >
                <td className="px-4 py-3 font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  #{row.rank}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Media
                      src={row.teamLogoUrl}
                      alt={row.teamName}
                      slug={row.teamTag}
                      fallbackText={row.teamTag}
                      variant="logo"
                      className="h-8 w-8 shrink-0"
                      sizes="32px"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#E8ECF4]">
                        {row.teamName}
                      </p>
                      <p className="text-xs text-[#9AA6BF]">{row.teamTag}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {row.matchesPlayed}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-300">
                  {row.wwcd > 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                      {row.wwcd}
                    </span>
                  ) : (
                    0
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatNumber(row.placementPoints)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatNumber(row.elimPoints)}
                </td>
                <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  {formatNumber(row.totalPoints)}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>

      {/* Match-by-Match Lobby Breakdown */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
          Match Lobbies ({filteredMatches.length})
        </h2>
        {filteredMatches.length === 0 ? (
          <EmptyState title="No matches recorded for this stage" />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredMatches.map((m) => (
              <Card key={m.id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#E8ECF4]">
                      Match #{m.matchNumber}
                      {m.title ? ` · ${m.title}` : ''}
                    </p>
                    <p className="text-xs text-[#9AA6BF]">
                      {m.stageName || 'Main Stage'}
                      {m.mapName ? ` · ${m.mapName}` : ''}
                    </p>
                  </div>
                  <Chip>{m.status}</Chip>
                </div>

                {m.brResults.length > 0 ? (
                  <div className="divide-y divide-[#232B3D] rounded-[10px] border border-[#232B3D] bg-[#0B0E14]">
                    {m.brResults.slice(0, 5).map((b) => (
                      <div
                        key={`${m.id}-${b.teamId}`}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-6 font-mono font-bold text-[var(--game-accent,#C6F135)]">
                            #{b.placement}
                          </span>
                          <span className="font-medium text-[#E8ECF4]">
                            {b.teamName}
                          </span>
                        </span>
                        <span className="font-mono text-[#9AA6BF]">
                          {b.elims} kills ·{' '}
                          <strong className="text-[#E8ECF4]">
                            {b.totalPoints} pts
                          </strong>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9AA6BF]">
                    Match results pending.
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Player Stats */}
      {tournament.playerStats.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Top Fraggers
          </h2>
          <DataTable
            headers={[
              { label: 'Player' },
              { label: 'Team' },
              { label: 'Matches', align: 'right' },
              { label: 'Finishes', align: 'right' },
              { label: 'Damage', align: 'right' },
              { label: 'MVPs', align: 'right' },
            ]}
          >
            {tournament.playerStats.slice(0, 15).map((ps) => (
              <tr key={ps.playerId} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-semibold text-[#E8ECF4]">
                  <div className="flex items-center gap-2.5">
                    <Media
                      src={ps.playerPhotoUrl}
                      alt={ps.playerIgn}
                      slug={ps.playerSlug || ps.playerId}
                      fallbackText={ps.playerIgn}
                      variant="photo"
                      className="h-8 w-8 shrink-0"
                      sizes="32px"
                    />
                    {ps.playerSlug ? (
                      <Link
                        href={`/${tournament.gameSlug}/players/${ps.playerSlug}`}
                        className="hover:text-[var(--game-accent,#C6F135)] hover:underline"
                      >
                        {ps.playerIgn}
                      </Link>
                    ) : (
                      <span>{ps.playerIgn}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#9AA6BF]">
                  {ps.teamTag || '—'}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {ps.matchesPlayed}
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  {formatNumber(ps.elims)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatNumber(ps.damage)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {ps.mvps}
                </td>
              </tr>
            ))}
          </DataTable>
        </section>
      )}
    </div>
  )
}
