import { EmptyState } from '@/components/ui/EmptyState'
import { StatusPill } from '@/components/ui/StatusPill'
import { Term } from '@/components/ui/Term'
import type { TournamentMatchItem } from './BattleRoyaleEngine'

interface SeriesBracketEngineProps {
  gameSlug: string
  matches: TournamentMatchItem[]
}

export function SeriesBracketEngine({
  gameSlug,
  matches,
}: SeriesBracketEngineProps) {
  if (matches.length === 0) {
    return (
      <EmptyState
        title="Bracket not announced yet"
        description="Series matchups and scores will appear here once scheduled."
        actionLabel="All tournaments"
        actionHref={`/${gameSlug}/tournaments`}
      />
    )
  }

  // Group matches by stageName as rounds/columns
  const rounds = new Map<string, TournamentMatchItem[]>()
  for (const m of matches) {
    const key = m.stageName || 'Bracket'
    if (!rounds.has(key)) rounds.set(key, [])
    rounds.get(key)!.push(m)
  }

  return (
    <section aria-label="Series bracket" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#2A1556]">Bracket</h2>
        <span className="text-xs text-[#5F5875]">
          Series format: <Term term="BO1 / BO3 / BO5 / BO7">BO1–BO7</Term>
        </span>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from(rounds.entries()).map(([roundName, roundMatches]) => (
          <div key={roundName} className="min-w-[270px] flex-1 space-y-3">
            <h3 className="rounded-xl bg-[#EDE6FA] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#3B1D6E]">
              {roundName}
            </h3>
            {roundMatches.map((m) => {
              const scoreA = m.teamAScore ?? 0
              const scoreB = m.teamBScore ?? 0
              const isCompleted = m.status.toLowerCase() === 'completed'
              const aWon = isCompleted && scoreA > scoreB
              const bWon = isCompleted && scoreB > scoreA
              const bestOf =
                m.seriesMaps.length > 0
                  ? `BO${Math.max(1, m.seriesMaps.length)}`
                  : 'Series'

              return (
                <div key={m.id} className="et-card p-4">
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[#5F5875]">
                    <span>{bestOf}</span>
                    <StatusPill status={m.status} />
                  </div>

                  <div className="space-y-2">
                    <div
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                        aWon ? 'bg-[#DCFCE7]/70 font-bold' : 'bg-[#F6F3FC]'
                      }`}
                    >
                      <span className="truncate text-sm text-[#2A1556]">
                        {m.teamAName ?? 'TBD'}
                      </span>
                      <div className="flex items-center gap-2">
                        {aWon && (
                          <span className="text-[11px] font-bold uppercase text-[#166534]">
                            Winner
                          </span>
                        )}
                        <span className="font-bold tabular-nums text-[#2A1556]">
                          {m.teamAScore ?? '—'}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                        bWon ? 'bg-[#DCFCE7]/70 font-bold' : 'bg-[#F6F3FC]'
                      }`}
                    >
                      <span className="truncate text-sm text-[#2A1556]">
                        {m.teamBName ?? 'TBD'}
                      </span>
                      <div className="flex items-center gap-2">
                        {bWon && (
                          <span className="text-[11px] font-bold uppercase text-[#166534]">
                            Winner
                          </span>
                        )}
                        <span className="font-bold tabular-nums text-[#2A1556]">
                          {m.teamBScore ?? '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}
