import { Card, Chip, EmptyState } from '@/components/ui/primitives'
import type { PublicTournamentDetail } from '../types'

export function SeriesBracketEngine({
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
    <div className="space-y-6">
      <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
        Series Bracket &amp; Matches ({filteredMatches.length})
      </h2>

      {filteredMatches.length === 0 ? (
        <EmptyState
          title="No bracket matches scheduled yet"
          description="Series matchups and map scores will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredMatches.map((m) => {
            const aWon = (m.teamAScore ?? 0) > (m.teamBScore ?? 0)
            const bWon = (m.teamBScore ?? 0) > (m.teamAScore ?? 0)
            return (
              <Card key={m.id} className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#9AA6BF]">
                  <span>
                    {m.stageName || 'Bracket'} · Match #{m.matchNumber}
                  </span>
                  <Chip>{m.status}</Chip>
                </div>

                <div className="space-y-2 rounded-[10px] border border-[#232B3D] bg-[#0B0E14] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display text-sm font-bold ${
                        aWon
                          ? 'text-[var(--game-accent,#C6F135)]'
                          : 'text-[#E8ECF4]'
                      }`}
                    >
                      {m.teamAName || 'TBD'}
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-[#E8ECF4]">
                      {m.teamAScore ?? 0}
                    </span>
                  </div>
                  <div className="border-t border-[#232B3D]" />
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display text-sm font-bold ${
                        bWon
                          ? 'text-[var(--game-accent,#C6F135)]'
                          : 'text-[#E8ECF4]'
                      }`}
                    >
                      {m.teamBName || 'TBD'}
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-[#E8ECF4]">
                      {m.teamBScore ?? 0}
                    </span>
                  </div>
                </div>

                {m.seriesMaps.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {m.seriesMaps.map((mp, idx) => (
                      <span
                        key={`${m.id}-map-${idx}`}
                        className="rounded-full border border-[#232B3D] bg-[#1C2333] px-3 py-1 text-[11px] text-[#E8ECF4]"
                      >
                        {mp.map}:{' '}
                        <strong className="font-mono">
                          {mp.teamA}-{mp.teamB}
                        </strong>
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
