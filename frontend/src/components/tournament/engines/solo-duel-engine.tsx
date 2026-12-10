import { Card, Chip, EmptyState } from '@/components/ui/primitives'
import type { PublicTournamentDetail } from '../types'

export function SoloDuelEngine({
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
        1v1 Duel Bracket ({filteredMatches.length})
      </h2>

      {filteredMatches.length === 0 ? (
        <EmptyState title="No duel matchups recorded yet" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredMatches.map((m) => (
            <Card key={m.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#9AA6BF]">
                <span>
                  {m.stageName || 'Bracket'} · Duel #{m.matchNumber}
                </span>
                <Chip>{m.status}</Chip>
              </div>
              <div className="flex items-center justify-between rounded-[10px] border border-[#232B3D] bg-[#0B0E14] px-4 py-3">
                <span className="font-display text-sm font-bold text-[#E8ECF4]">
                  {m.teamAName || 'Competitor A'}
                </span>
                <span className="font-mono text-sm font-bold text-[var(--game-accent,#C6F135)]">
                  {m.teamAScore ?? 0} : {m.teamBScore ?? 0}
                </span>
                <span className="font-display text-sm font-bold text-[#E8ECF4]">
                  {m.teamBName || 'Competitor B'}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
