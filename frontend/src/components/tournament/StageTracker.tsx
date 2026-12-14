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
    <section aria-label="Tournament stages" className="et-card p-4 sm:p-5">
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
                    ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#166534]'
                    : state === 'live'
                      ? 'border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]'
                      : 'border-[#E4DCF4] bg-[#F6F3FC] text-[#5F5875]'
                }`}
              >
                {state === 'done' ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : state === 'live' ? (
                  <Radio className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2A1556]">
                  {stage.name}
                </p>
                <p className="text-xs font-medium text-[#5F5875]">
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
                  className="hidden h-px flex-1 bg-[#E4DCF4] sm:block"
                />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
