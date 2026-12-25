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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold text-white">Bracket</h2>
        <span className="text-xs text-white/65">
          Series format: <Term term="BO1 / BO3 / BO5 / BO7">BO1–BO7</Term>
        </span>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from(rounds.entries()).map(([roundName, roundMatches]) => (
          <div key={roundName} className="min-w-[270px] flex-1 space-y-3">
            <h3 className="rounded-xl border border-[#8E5CF6]/35 bg-[#5B2FA3]/30 px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-[#C4A8FF] uppercase">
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
                <div
                  key={m.id}
                  className="rounded-2xl border border-white/15 bg-[#0B0814]/75 p-4 text-white backdrop-blur-xl"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 font-mono text-[11px] text-white/55">
                    <span>{bestOf}</span>
                    <StatusPill status={m.status} />
                  </div>

                  <div className="space-y-2">
                    <div
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                        aWon
                          ? 'border-emerald-400/35 bg-emerald-500/15 font-bold'
                          : 'border-white/10 bg-white/[0.04]'
                      }`}
                    >
                      <span className="truncate font-heading text-sm text-white">
                        {m.teamAName ?? 'TBD'}
                      </span>
                      <div className="flex items-center gap-2">
                        {aWon && (
                          <span className="font-mono text-[10px] font-bold text-emerald-300 uppercase">
                            Win
                          </span>
                        )}
                        <span className="font-mono font-bold tabular-nums text-white">
                          {m.teamAScore ?? '—'}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                        bWon
                          ? 'border-emerald-400/35 bg-emerald-500/15 font-bold'
                          : 'border-white/10 bg-white/[0.04]'
                      }`}
                    >
                      <span className="truncate font-heading text-sm text-white">
                        {m.teamBName ?? 'TBD'}
                      </span>
                      <div className="flex items-center gap-2">
                        {bWon && (
                          <span className="font-mono text-[10px] font-bold text-emerald-300 uppercase">
                            Win
                          </span>
                        )}
                        <span className="font-mono font-bold tabular-nums text-white">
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
