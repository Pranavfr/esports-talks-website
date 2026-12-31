import { CheckCircle2, Clock, Radio } from 'lucide-react'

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
      className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white sm:px-5 sm:py-4"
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
          const isActive = stage.name === activeStageName

          return (
            <div key={stage.id} className="flex flex-1 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                  state === 'done'
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                    : state === 'live'
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : isActive
                        ? 'border-[#C4B5FD]/40 bg-[#C4B5FD]/15 text-[#C4B5FD]'
                        : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF]'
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
                <p
                  className={`truncate font-heading text-sm font-black tracking-tight uppercase ${
                    isActive || state === 'live' ? 'text-white' : 'text-zinc-200'
                  }`}
                >
                  {stage.name}
                </p>
                <p
                  className={`font-mono text-[10px] font-bold tracking-wider uppercase ${
                    state === 'done'
                      ? 'text-emerald-400/90'
                      : state === 'live'
                        ? 'text-emerald-300'
                        : 'text-[#9CA3AF]'
                  }`}
                >
                  {state === 'done'
                    ? 'Completed'
                    : state === 'live'
                      ? 'Live Now'
                      : 'Upcoming'}
                </p>
              </div>

              {idx < stages.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`hidden h-[2px] flex-1 rounded-full sm:block ${
                    state === 'done'
                      ? 'bg-emerald-500/35'
                      : 'bg-white/[0.08]'
                  }`}
                />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
