import Link from 'next/link'
import { ArrowUpRight, Calendar, Users } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { getGameCardTheme } from '@/lib/game-theme'
import { formatDateRange, formatPrizePool } from '@/lib/format'

export interface EwcGameCardProps {
  tournamentId: string
  gameSlug: string
  gameName: string
  gameShortName: string
  gameLogoUrl?: string | null
  tournamentName: string
  seasonYear: number
  status: string
  prizePoolInr?: number | null
  prizePoolUsd?: number | null
  startsAt?: string | null
  endsAt?: string | null
  teamsCount: number
}

export function EwcGameCard({
  gameSlug,
  gameName,
  gameShortName,
  gameLogoUrl,
  tournamentName,
  seasonYear,
  status,
  prizePoolInr,
  prizePoolUsd,
  startsAt,
  endsAt,
  teamsCount,
}: EwcGameCardProps) {
  const theme = getGameCardTheme(gameSlug)
  const prizeLabel = formatPrizePool(prizePoolInr, prizePoolUsd) ?? 'Prize TBD'
  const dateLabel = formatDateRange(startsAt, endsAt)

  return (
    <Link
      href={`/ewc/${encodeURIComponent(gameSlug)}?year=${seasonYear}`}
      prefetch={false}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#101014] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#14141A] ${theme.topRailClass}`}
    >
      <div>
        {/* Clean Game Banner Stage */}
        <div className="relative h-32 w-full overflow-hidden bg-[#09090C] sm:h-36">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={theme.backdrop}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-50 transition-transform duration-500 ease-out group-hover:scale-105 group-hover:opacity-65"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${theme.washRgba} 0%, rgba(16,16,20,0.18) 55%, rgba(16,16,20,0.45) 100%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#101014] via-[#101014]/70 to-transparent"
          />
        </div>

        {/* Frameless Game Logo (Outside Any Box) + Arrow */}
        <div className="relative z-10 -mt-9 flex items-end justify-between gap-3 px-4 sm:px-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center">
            <Media
              src={gameLogoUrl}
              alt={gameName}
              fallbackText={gameShortName}
              className="h-full w-full bg-transparent"
              imgClassName="h-full w-full object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-105"
              rounded="none"
            />
          </div>
          <span className="mb-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-[#16161D] text-zinc-400 transition group-hover:border-white/[0.25] group-hover:text-white">
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </span>
        </div>

        {/* Metadata & Title */}
        <div className="px-4 pt-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={status} />
            <span className={`font-mono text-[10px] font-bold tracking-[0.14em] uppercase ${theme.textClass}`}>
              {gameShortName}
            </span>
            <span className="font-mono text-[10px] font-semibold text-zinc-500">
              · {seasonYear}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 font-heading text-base font-black leading-snug tracking-tight text-white uppercase transition-colors group-hover:text-zinc-200 sm:text-[17px]">
            {tournamentName}
          </h3>
        </div>
      </div>

      {/* Neutral Editorial Data Footer */}
      <div className="mx-4 mt-4 mb-4 grid grid-cols-2 divide-x divide-white/[0.07] rounded-xl border border-white/[0.07] bg-[#0B0B0F] sm:mx-5 sm:mb-5">
        <div className="px-3 py-2.5">
          <p className="font-mono text-[8px] font-bold tracking-[0.16em] text-[#71717A] uppercase">
            Prize Pool
          </p>
          <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-zinc-100 tabular-nums sm:text-[13px]">
            {prizeLabel}
          </p>
        </div>
        <div className="px-3 py-2.5">
          <p className="font-mono text-[8px] font-bold tracking-[0.16em] text-[#71717A] uppercase">
            {dateLabel ? 'Schedule' : 'Teams'}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] font-semibold text-zinc-300 tabular-nums">
            {dateLabel ? (
              <>
                <Calendar className="h-3 w-3 shrink-0 text-[#71717A]" aria-hidden="true" />
                <span className="truncate">{dateLabel}</span>
              </>
            ) : (
              <>
                <Users className="h-3 w-3 shrink-0 text-[#71717A]" aria-hidden="true" />
                <span>{teamsCount} Teams</span>
              </>
            )}
          </p>
        </div>
      </div>
    </Link>
  )
}
