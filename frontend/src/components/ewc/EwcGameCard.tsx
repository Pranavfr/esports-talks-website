import Link from 'next/link'
import { ArrowUpRight, Calendar, Trophy, Users } from 'lucide-react'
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
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D0D12] text-white transition-all duration-300 hover:-translate-y-1 hover:border-[#F5C84B]/55 hover:shadow-[0_18px_40px_-18px_rgba(245,200,75,0.28)]"
    >
      {/* Brushed Champagne Gold Top Rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-[#F5C84B]/80 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Precision Corner Accent Brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-2.5 z-20 h-3 w-3 border-t border-r border-[#F5C84B]/35 transition-colors duration-300 group-hover:border-[#F5C84B]/90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 h-3 w-3 border-b border-l border-[#F5C84B]/20 transition-colors duration-300 group-hover:border-[#F5C84B]/65"
      />

      <div>
        {/* Clean Game Banner Stage (Zero clashing text overlaid on art) */}
        <div className="relative h-32 w-full overflow-hidden bg-[#08080C] sm:h-36">
          {/* Downloaded Game Artwork */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={theme.backdrop}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-55 saturate-110 transition-all duration-700 ease-out group-hover:scale-105 group-hover:opacity-75"
          />

          {/* Obsidian + Subtle Gold Championship Grading */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${theme.washRgba} 0%, rgba(13,13,18,0.18) 45%, rgba(245,200,75,0.12) 100%)`,
            }}
          />

          {/* Geometric Championship Sheen SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 160"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-40 transition-opacity duration-500 group-hover:opacity-65"
          >
            <defs>
              <linearGradient id={`ewc-sheen-${gameSlug}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F5C84B" stopOpacity="0.22" />
                <stop offset="45%" stopColor="#F5C84B" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#0D0D12" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points="240,0 315,0 195,160 120,160" fill={`url(#ewc-sheen-${gameSlug})`} />
            <polygon points="340,0 368,0 248,160 220,160" fill={`url(#ewc-sheen-${gameSlug})`} />
            <line x1="0" y1="158" x2="400" y2="158" stroke="#F5C84B" strokeOpacity="0.25" strokeWidth="1" />
          </svg>

          {/* Bottom Fade Into Card Body */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0D0D12] via-[#0D0D12]/65 to-transparent"
          />
        </div>

        {/* Floating Game Emblem & Action */}
        <div className="relative z-10 -mt-9 flex items-end justify-between gap-3 px-4 sm:px-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#F5C84B]/35 bg-[#09090D] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition duration-300 group-hover:border-[#F5C84B]/80">
            <Media
              src={gameLogoUrl}
              alt={gameName}
              fallbackText={gameShortName}
              className="h-full w-full"
              imgClassName="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
              rounded="none"
            />
          </div>
          <span className="mb-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#15151C] text-zinc-300 transition group-hover:border-[#F5C84B]/60 group-hover:bg-[#F5C84B] group-hover:text-[#07060B]">
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </span>
        </div>

        {/* Metadata & Title */}
        <div className="px-4 pt-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#F5C84B]/30 bg-[#F5C84B]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.14em] text-[#F5C84B] uppercase">
              <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
              EWC {seasonYear}
            </span>
            <span className={`rounded-md border border-white/[0.08] bg-[#15151C] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase ${theme.textClass}`}>
              {gameShortName}
            </span>
            <StatusPill status={status} />
          </div>

          <h3 className="mt-2.5 line-clamp-2 font-heading text-base font-black leading-snug tracking-tight text-white uppercase transition-colors group-hover:text-[#FDE68A] sm:text-[17px]">
            {tournamentName}
          </h3>
        </div>
      </div>

      {/* Championship Data Footer */}
      <div className="mx-4 mt-4 mb-4 grid grid-cols-2 divide-x divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#14141B] sm:mx-5 sm:mb-5">
        <div className="px-3 py-2.5">
          <p className="font-mono text-[8px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
            Prize Pool
          </p>
          <p className="mt-0.5 truncate font-mono text-xs font-black text-[#F5C84B] tabular-nums sm:text-[13px]">
            {prizeLabel}
          </p>
        </div>
        <div className="px-3 py-2.5">
          <p className="font-mono text-[8px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
            {dateLabel ? 'Schedule' : 'Teams'}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] font-bold text-zinc-200 tabular-nums">
            {dateLabel ? (
              <>
                <Calendar className="h-3 w-3 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                <span className="truncate">{dateLabel}</span>
              </>
            ) : (
              <>
                <Users className="h-3 w-3 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                <span>{teamsCount} Teams</span>
              </>
            )}
          </p>
        </div>
      </div>
    </Link>
  )
}
