import { EmptyState } from '@/components/ui/EmptyState'
import { MatchVersusCard } from './MatchVersusCard'
import type { TournamentMatchItem } from './BattleRoyaleEngine'

interface Solo1v1EngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
  teamLogos?: Record<string, string | null>
}

export function Solo1v1Engine({
  gameSlug,
  matches,
  teamLogos = {},
}: Solo1v1EngineProps) {
  if (matches.length === 0) {
    return (
      <EmptyState
        title="No 1v1 matchups yet"
        description="Head-to-head solo matches will appear here."
        actionLabel="All tournaments"
        actionHref={`/${gameSlug}/tournaments`}
      />
    )
  }

  return (
    <section aria-label="1v1 ladder" className="space-y-4">
      <h2 className="text-xl font-bold text-white">1v1 Matchups</h2>
      <div className="space-y-4">
        {matches.map((m) => (
          <MatchVersusCard
            key={m.id}
            title={m.title || `Match ${m.matchNumber}`}
            stageName={m.stageName}
            status={m.status}
            teamAName={m.teamAName ?? 'Player A'}
            teamBName={m.teamBName ?? 'Player B'}
            teamALogoUrl={
              m.teamAName ? teamLogos[m.teamAName.toLowerCase()] : null
            }
            teamBLogoUrl={
              m.teamBName ? teamLogos[m.teamBName.toLowerCase()] : null
            }
            teamAScore={m.teamAScore ?? 0}
            teamBScore={m.teamBScore ?? 0}
          />
        ))}
      </div>
    </section>
  )
}
