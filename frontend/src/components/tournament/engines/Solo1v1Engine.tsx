import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import type { TournamentMatchItem } from './BattleRoyaleEngine'

interface Solo1v1EngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
}

export function Solo1v1Engine({ gameSlug, matches }: Solo1v1EngineProps) {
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
    <section aria-label="1v1 ladder" className="space-y-3">
      <h2 className="text-xl font-bold text-[#2A1556]">1v1 Matchups</h2>
      <div className="space-y-3">
        {matches.map((m) => (
          <div
            key={m.id}
            className="et-card flex flex-wrap items-center justify-between gap-3 px-5 py-4"
          >
            <div>
              <p className="text-xs text-[#5F5875]">
                {m.title || `Match ${m.matchNumber}`}
              </p>
              <p className="mt-0.5 font-bold text-[#2A1556]">
                {m.teamAName ?? 'Player A'}{' '}
                <span className="mx-1.5 text-[#5B2FA3]">
                  {m.teamAScore ?? 0} – {m.teamBScore ?? 0}
                </span>{' '}
                {m.teamBName ?? 'Player B'}
              </p>
            </div>
            <StatusPill status={m.status} />
          </div>
        ))}
      </div>
    </section>
  )
}
