import { CheckCircle2, Radio, Clock } from 'lucide-react'

export interface StageItem {
  id: string
  name: string
  stageType: string
}

interface StageTrackerProps {
  stages: StageItem[]
  tournamentStatus: 'live' | 'upcoming' | 'completed'
  activeStageName?: string | null
}

export function StageTracker({
  stages,
  tournamentStatus,
  activeStageName,
}: StageTrackerProps) {
  if (!stages || stages.length === 0) return null

  const activeIndex = activeStageName
    ? stages.findIndex((s) => s.name === activeStageName)
    : tournamentStatus === 'completed'
      ? stages.length - 1
      : 0

  return (
    <section
      aria-label="Tournament stages"
      className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-4 text-white backdrop-blur-xl sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {stages.map((stage, idx) => {
          let state: 'done' | 'live' | 'upcoming' = 'upcoming'
          if (tournamentStatus === 'completed') {
            state = 'done'
          } else if (tournamentStatus === 'live') {
            if (idx < activeIndex) state = 'done'
            else if (idx === activeIndex) state = 'live'
          }

          return (
            <div key={stage.id} className="flex flex-1 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                  state === 'done'
                    ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                    : state === 'live'
                      ? 'border-rose-400/45 bg-rose-500/20 text-rose-300'
                      : 'border-white/15 bg-white/[0.05] text-white/55'
                }`}
              >
                {state === 'done' ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : state === 'live' ? (
                  <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-bold text-white">
                  {stage.name}
                </p>
                <p className="font-mono text-[11px] font-medium text-white/55">
                  {state === 'done'
                    ? 'Done'
                    : state === 'live'
                      ? 'Live now'
                      : 'Upcoming'}
                </p>
              </div>
              {idx < stages.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden h-px flex-1 bg-white/15 sm:block"
                />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
