import { Swords, Trophy } from 'lucide-react'
import { StatusPill } from '@/components/ui/StatusPill'

interface MatchVersusCardProps {
  title: string
  stageName?: string | null
  status: string
  teamAName: string
  teamBName: string
  teamALogoUrl?: string | null
  teamBLogoUrl?: string | null
  teamAScore: number
  teamBScore: number
  matchLabel?: string
}

function TeamSlot({
  name,
  logoUrl,
  isWinner,
  align = 'left',
}: {
  name: string
  logoUrl?: string | null
  isWinner?: boolean
  align?: 'left' | 'right'
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()

  return (
    <div
      className={`flex min-w-0 flex-1 flex-col items-center gap-2.5 text-center ${
        align === 'left'
          ? 'sm:flex-row sm:items-center sm:text-left'
          : 'sm:flex-row-reverse sm:items-center sm:text-right'
      }`}
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center sm:h-16 sm:w-16">
        {logoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={logoUrl}
            alt={name}
            className="h-full w-full object-contain drop-shadow-[0_3px_10px_rgba(0,0,0,0.65)]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-xl border border-white/[0.1] bg-[#15151A] font-mono text-sm font-black text-[#C4B5FD]">
            {initials || 'TBD'}
          </span>
        )}
      </div>
      <div className="min-w-0">
        {isWinner && (
          <span className="mb-1 inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400 uppercase">
            <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
            Winner
          </span>
        )}
        <p
          className={`truncate font-heading text-base font-black tracking-tight uppercase sm:text-lg ${
            isWinner ? 'text-white' : 'text-zinc-200'
          }`}
        >
          {name}
        </p>
      </div>
    </div>
  )
}

export function MatchVersusCard({
  title,
  stageName,
  status,
  teamAName,
  teamBName,
  teamALogoUrl,
  teamBLogoUrl,
  teamAScore,
  teamBScore,
  matchLabel = 'Featured Match',
}: MatchVersusCardProps) {
  const s = status.toLowerCase()
  const isLive = s === 'live' || s === 'ongoing'
  const isCompleted = s === 'completed'
  const aWon = isCompleted && teamAScore > teamBScore
  const bWon = isCompleted && teamBScore > teamAScore

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-t-2 bg-[#111115] text-white ${
        isLive
          ? 'border-emerald-500/30 border-t-emerald-400'
          : 'border-white/[0.09] border-t-[#C4B5FD]/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Swords
            className={`h-3.5 w-3.5 shrink-0 ${
              isLive ? 'text-emerald-400' : 'text-[#C4B5FD]'
            }`}
            aria-hidden="true"
          />
          <span className="truncate font-mono text-[10px] font-bold tracking-[0.16em] text-zinc-200 uppercase">
            {stageName || title}
          </span>
        </div>
        <StatusPill status={status} />
      </div>

      <div className="flex flex-col items-center justify-between gap-5 px-4 py-5 sm:flex-row sm:gap-6 sm:px-6 sm:py-6">
        <TeamSlot
          name={teamAName}
          logoUrl={teamALogoUrl}
          isWinner={aWon}
          align="left"
        />

        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-[#0B0B10] px-5 py-2.5">
            <span
              className={`font-mono text-2xl font-black tabular-nums sm:text-3xl ${
                aWon ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {isCompleted || isLive ? teamAScore : '–'}
            </span>
            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#9CA3AF] uppercase">
              VS
            </span>
            <span
              className={`font-mono text-2xl font-black tabular-nums sm:text-3xl ${
                bWon ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {isCompleted || isLive ? teamBScore : '–'}
            </span>
          </div>
          <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
            {matchLabel}
          </span>
        </div>

        <TeamSlot
          name={teamBName}
          logoUrl={teamBLogoUrl}
          isWinner={bWon}
          align="right"
        />
      </div>
    </div>
  )
}
