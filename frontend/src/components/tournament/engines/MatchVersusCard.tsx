import { StatusPill } from '@/components/ui/StatusPill'
import { siteBgUrl } from '@/lib/media-url'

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
  align = 'left',
}: {
  name: string
  logoUrl?: string | null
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
        align === 'left' ? 'sm:items-start sm:text-left' : 'sm:items-end sm:text-right'
      }`}
    >
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/25 bg-white/95 p-2 shadow-lg sm:h-20 sm:w-20">
        {logoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={logoUrl}
            alt={name}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="font-mono text-base font-extrabold text-[#190D33]">
            {initials || 'TBD'}
          </span>
        )}
      </div>
      <p className="w-full truncate font-heading text-base font-extrabold text-white drop-shadow-sm sm:text-lg">
        {name}
      </p>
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
  matchLabel = 'Matchup',
}: MatchVersusCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#120926] p-5 text-white shadow-xl sm:p-7">
      {/* 1v1 Arena Showdown Backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={siteBgUrl('/Purple Esports Arena Showdown.png')}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-75"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0814]/70 via-[#120926]/55 to-[#0B0814]/85"
      />

      <div className="relative z-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              {stageName || title}
            </span>
          </div>
          <StatusPill status={status} />
        </div>

        <div className="flex flex-col items-center justify-between gap-5 sm:flex-row sm:gap-6">
          <TeamSlot name={teamAName} logoUrl={teamALogoUrl} align="left" />

          <div className="flex shrink-0 flex-col items-center gap-1">
            <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-[#0B0814]/75 px-5 py-2.5 backdrop-blur-md">
              <span className="font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                {teamAScore}
              </span>
              <span className="font-mono text-xs font-bold tracking-widest text-[#C4A8FF] uppercase">
                VS
              </span>
              <span className="font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                {teamBScore}
              </span>
            </div>
            <span className="font-mono text-[10px] tracking-wider text-white/65 uppercase">
              {matchLabel}
            </span>
          </div>

          <TeamSlot name={teamBName} logoUrl={teamBLogoUrl} align="right" />
        </div>
      </div>
    </div>
  )
}
