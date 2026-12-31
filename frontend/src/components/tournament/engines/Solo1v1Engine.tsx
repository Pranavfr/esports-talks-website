import { Swords } from 'lucide-react'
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

  const liveCount = matches.filter((m) => m.status.toLowerCase() === 'live').length
  const completedCount = matches.filter(
    (m) => m.status.toLowerCase() === 'completed'
  ).length

  return (
    <section aria-label="1v1 ladder" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
            <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            Head-to-Head
          </p>
          <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
            1v1 Matchups
          </h2>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tabular-nums">
          {liveCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              {liveCount} Live
            </span>
          )}
          <span className="rounded-lg border border-white/[0.08] bg-[#15151A] px-2.5 py-1 text-[#9CA3AF]">
            {completedCount}/{matches.length} Completed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {matches.map((m) => (
          <MatchVersusCard
            key={m.id}
            title={m.title || `Match ${m.matchNumber}`}
            stageName={m.stageName}
            status={m.status}
            teamAName={m.teamAName ?? 'Player A'}
            teamBName={m.teamBName ?? 'Player B'}
            teamALogoUrl={
              m.teamALogoUrl ??
              (m.teamAName ? teamLogos[m.teamAName.toLowerCase()] : null)
            }
            teamBLogoUrl={
              m.teamBLogoUrl ??
              (m.teamBName ? teamLogos[m.teamBName.toLowerCase()] : null)
            }
            teamAScore={m.teamAScore ?? 0}
            teamBScore={m.teamBScore ?? 0}
            matchLabel={`Match ${m.matchNumber}`}
          />
        ))}
      </div>
    </section>
  )
}
