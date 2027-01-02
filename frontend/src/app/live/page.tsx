import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowRight, Calendar, Radio, Tv } from 'lucide-react'
import { cachedLiveStreams, cachedTournamentsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { StatusPill } from '@/components/ui/StatusPill'
import { LivePlayerClient } from '@/components/live/LivePlayerClient'
import { formatDateShort } from '@/lib/format'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'Live',
  description: 'Watch live esports broadcasts and upcoming tournament schedules.',
  path: '/live',
})

export default async function LivePage() {
  const [streams, tournaments] = await Promise.all([
    cachedLiveStreams(),
    cachedTournamentsList(),
  ])

  const liveStreams = streams.filter((s) => s.isLive)
  const liveTournaments = tournaments.filter((t) => t.status === 'live')
  const upcoming = tournaments
    .filter((t) => t.status === 'upcoming')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 6)

  return (
    <div className="relative z-0 mx-auto max-w-[1920px] px-4 py-8 sm:px-6 lg:px-8">
      <PageBackdrop src="/Events Schedule Live Match.jpg" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Live' }]} />
      </div>

      {/* HERO HEADER */}
      <header className="mb-6 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-rose-300 uppercase">
                <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                Broadcast Center
              </span>
              <StatusPill status="live" />
            </div>
            <h1 className="mt-2.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Matchday Live
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Official tournament streams, multi-feed broadcasts, and upcoming matchday schedules.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white/90">
            <Tv className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{liveStreams.length}</span>
            <span>{liveStreams.length === 1 ? 'Live Feed' : 'Live Feeds'}</span>
          </div>
        </div>
      </header>

      {liveStreams.length > 0 ? (
        <LivePlayerClient streams={liveStreams} />
      ) : (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-8 text-center text-white sm:p-10">
          <Radio className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No live streams right now
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Official broadcasts will appear here automatically as soon as matches go live.
          </p>
          <Link
            href="/tournaments"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Browse tournaments
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {liveTournaments.length > 0 && (
        <section
          aria-label="Live tournaments"
          className="mt-8 rounded-2xl border border-rose-400/25 bg-[#111115] p-5 text-white sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-rose-300 uppercase">
                Happening Now
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
                Live Tournaments
              </h2>
            </div>
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C4A8FF] hover:text-white"
            >
              All events
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {liveTournaments.map((t) => (
              <Link
                key={t.id}
                href={tournamentProfileHref(t.gameSlug, t.slug)}
                className="group flex flex-col justify-between rounded-2xl border border-rose-400/20 bg-white/[0.04] p-5 transition hover:-translate-y-0.5 hover:border-rose-400/60 hover:bg-white/[0.08]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status="live" />
                    <span className="rounded-md border border-white/[0.08] bg-black/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                      {t.gameSlug}
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-bold text-white group-hover:text-rose-200">
                    {t.name}
                  </h3>
                </div>
                <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                  <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                  <span>View live standings →</span>
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section
          aria-label="Starting soon"
          className="mt-8 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
                Schedule
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
                Starting Soon
              </h2>
            </div>
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C4A8FF] hover:text-white"
            >
              All events
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((t) => (
              <Link
                key={t.id}
                href={tournamentProfileHref(t.gameSlug, t.slug)}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 transition hover:-translate-y-0.5 hover:border-[#C4B5FD]/30 hover:bg-white/[0.08]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={t.status} />
                    <span className="rounded-md border border-white/[0.08] bg-black/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                      {t.gameSlug}
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-bold text-white group-hover:text-[#C4A8FF]">
                    {t.name}
                  </h3>
                </div>
                <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-white/60">
                  <Calendar className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                  <span>Starts {formatDateShort(t.startsAt) ?? 'TBA'}</span>
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
