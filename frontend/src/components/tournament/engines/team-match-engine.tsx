import Link from 'next/link'
import { Media } from '@/components/ui/media'
import { Card, Chip, DataTable, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'
import type { PublicTournamentDetail } from '../types'

export function TeamMatchEngine({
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
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
          Match Results ({filteredMatches.length})
        </h2>
        {filteredMatches.length === 0 ? (
          <EmptyState title="No matches recorded yet" />
        ) : (
          <div className="space-y-3">
            {filteredMatches.map((m) => (
              <Card
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#9AA6BF]">
                    {m.stageName || 'Main Stage'} · Match #{m.matchNumber}
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-[#E8ECF4]">
                    {m.teamAName || 'TBD'}{' '}
                    <span className="mx-2 font-mono text-[var(--game-accent,#C6F135)]">
                      {m.teamAScore ?? 0} : {m.teamBScore ?? 0}
                    </span>{' '}
                    {m.teamBName || 'TBD'}
                  </p>
                </div>
                <Chip>{m.status}</Chip>
              </Card>
            ))}
          </div>
        )}
      </section>

      {tournament.playerStats.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
            Player Stats
          </h2>
          <DataTable
            headers={[
              { label: 'Player' },
              { label: 'Team' },
              { label: 'Matches', align: 'right' },
              { label: 'Kills', align: 'right' },
              { label: 'Assists', align: 'right' },
              { label: 'MVPs', align: 'right' },
            ]}
          >
            {tournament.playerStats.map((ps) => (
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
                  {formatNumber(ps.assists)}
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
