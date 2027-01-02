import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowRight, Calendar, MapPin, Radio, Trophy, Tv } from 'lucide-react'
import { cachedLiveStreams, cachedShellData, cachedTournamentsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { StatusPill } from '@/components/ui/StatusPill'
import { Media } from '@/components/ui/Media'
import { LivePlayerClient } from '@/components/live/LivePlayerClient'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
import { tournamentProfileHref } from '@/lib/profile-hrefs'
import type { TournamentData } from '@esportstalks/backend'

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'Live',
  description: 'Watch live esports broadcasts and upcoming tournament schedules.',
  path: '/live',
})

function LiveTournamentCard({
  t,
  gameName,
  variant,
}: {
  t: TournamentData
  gameName: string
  variant: 'live' | 'upcoming'
}) {
  const theme = getGameCardTheme(t.gameSlug)
  const bannerSrc = t.bannerUrl || theme.backdrop
  const prize = formatPrizePool(t.prizePoolInr, t.prizePoolUsd)
  const startLabel = formatDateShort(t.startsAt)
  const isLive = variant === 'live'

  return (
    <Link
      href={tournamentProfileHref(t.gameSlug, t.slug)}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#0E0E13] text-white transition duration-200 hover:-translate-y-0.5 ${
        isLive
          ? 'border-rose-500/25 hover:border-rose-400/55'
          : 'border-white/[0.09] hover:border-white/[0.22]'
      }`}
    >
      {/* Top Banner Region */}
      <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
        <Media
          src={bannerSrc}
          alt={`${t.name} banner`}
          fallbackText={t.shortName || t.name}
          rounded="none"
          className="h-full w-full"
          imgClassName="h-full w-full object-cover object-center opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0E13] via-[#0E0E13]/35 to-transparent"
        />

        {/* Status + Game Pills */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <StatusPill status={t.status} />
          <span className="rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white/90 uppercase backdrop-blur-sm">
            {gameName}
          </span>
        </div>
      </div>

      {/* Body with overlapping Tournament Logo / PFP */}
      <div className="relative flex flex-1 flex-col justify-between p-4 pt-3">
        <div>
          <div className="-mt-9 mb-2.5 flex items-end justify-between gap-2">
            <div
              className={`relative z-10 h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-[#14141C] p-1 shadow-xl ${
                isLive ? 'border-rose-400/50' : 'border-white/15'
              }`}
            >
              <Media
                src={t.logoUrl}
                alt={t.shortName || t.name}
                fallbackText={t.shortName || t.name}
                rounded="md"
                className="h-full w-full bg-[#14141C]"
                imgClassName="h-full w-full object-contain"
              />
            </div>

            {t.tier && (
              <span className="mb-0.5 rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD] uppercase">
                {t.tier}
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 font-heading text-[15px] leading-snug font-black tracking-tight text-white uppercase transition-colors group-hover:text-[#C4B5FD]">
            {t.name}
          </h3>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] text-[#9CA3AF]">
            {prize && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                <Trophy className="h-3 w-3 shrink-0" aria-hidden="true" />
                {prize}
              </span>
            )}
            {t.venue && (
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-white/40" aria-hidden="true" />
                <span className="truncate">{t.venue}</span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
          {isLive ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-rose-300">
                <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                Live standings
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-rose-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A1A1AA]">
                <Calendar className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                Starts {startLabel ?? 'TBA'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
            </>
          )}
        </div>
      </div>
    </Link>
  )
}

export default async function LivePage() {
  const [streams, tournaments, shell] = await Promise.all([
    cachedLiveStreams(),
    cachedTournamentsList(),
    cachedShellData(),
  ])

  const gameNameMap = new Map(
    shell.games.map((g) => [g.slug, g.shortName || g.name || g.slug.toUpperCase()])
  )

  const liveStreams = streams.filter((s) => s.isLive)
  const liveTournaments = tournaments.filter((t) => t.status === 'live')
  const upcoming = tournaments
    .filter((t) => t.status === 'upcoming')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 8)

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
      <PageBackdrop />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Live' }]} />
      </div>

      {/* HERO HEADER */}
      <header className="mb-6 rounded-2xl border border-white/[0.09] bg-[#101015] p-5 text-white sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
              Matchday Live
            </h1>
            <p className="mt-1.5 text-sm text-[#A1A1AA]">
              Official tournament streams, multi-feed broadcasts, and upcoming matchday schedules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.09] bg-[#16161F] px-3.5 py-2 font-mono text-xs font-bold text-white/90">
              <Tv className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
              <span className="tabular-nums">{liveStreams.length}</span>
              <span className="text-[#9CA3AF]">
                {liveStreams.length === 1 ? 'Live Feed' : 'Live Feeds'}
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.09] bg-[#16161F] px-3.5 py-2 font-mono text-xs font-bold text-white/90">
              <Radio className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
              <span className="tabular-nums">{liveTournaments.length}</span>
              <span className="text-[#9CA3AF]">Ongoing</span>
            </div>
          </div>
        </div>
      </header>

      {liveStreams.length > 0 ? (
        <LivePlayerClient streams={liveStreams} />
      ) : (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#101015] p-8 text-center text-white sm:p-10">
          <Radio className="mx-auto h-9 w-9 text-white/30" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-black tracking-tight text-white uppercase">
            No live streams right now
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Official broadcasts will appear here automatically as soon as matches go live.
          </p>
          <Link
            href="/tournaments"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#7C3AED]"
          >
            Browse tournaments
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {liveTournaments.length > 0 && (
        <section
          aria-label="Live tournaments"
          className="mt-8 rounded-2xl border border-white/[0.09] bg-[#101015] p-5 text-white sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-rose-300 uppercase">
                Happening Now
              </p>
              <h2 className="mt-1 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Live Tournaments
              </h2>
            </div>
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C4B5FD] hover:text-white"
            >
              All events
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {liveTournaments.map((t) => (
              <LiveTournamentCard
                key={t.id}
                t={t}
                gameName={gameNameMap.get(t.gameSlug) ?? t.gameSlug.toUpperCase()}
                variant="live"
              />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section
          aria-label="Starting soon"
          className="mt-8 rounded-2xl border border-white/[0.09] bg-[#101015] p-5 text-white sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4B5FD] uppercase">
                Schedule
              </p>
              <h2 className="mt-1 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Starting Soon
              </h2>
            </div>
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C4B5FD] hover:text-white"
            >
              All events
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {upcoming.map((t) => (
              <LiveTournamentCard
                key={t.id}
                t={t}
                gameName={gameNameMap.get(t.gameSlug) ?? t.gameSlug.toUpperCase()}
                variant="upcoming"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
