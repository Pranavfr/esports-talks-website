import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedLiveStreams, cachedTournamentsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { LivePlayerClient } from '@/components/live/LivePlayerClient'
import { formatDateShort } from '@/lib/format'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 15

export const metadata: Metadata = {
  title: 'Live',
  description: 'Watch live esports broadcasts and upcoming tournament schedules.',
}

export default async function LivePage() {
  const [streams, tournaments] = await Promise.all([
    cachedLiveStreams(),
    cachedTournamentsList(),
  ])

  const liveStreams = streams.filter((s) => s.isLive)
  const upcoming = tournaments
    .filter((t) => t.status === 'upcoming')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 3)

  return (
    <div className="relative z-0 min-h-screen">
      {/* Full-page fixed background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[#0B0814]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/Events Schedule Live Match.jpg"
          alt=""
          className="h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0814]/65 via-[#120926]/70 to-[#0B0814]/90" />
      </div>

      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
          <Breadcrumbs items={[{ label: 'Live' }]} />
        </div>

        <header className="mb-6 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
            Matchday Live
          </h1>
          <StatusPill status="live" />
        </header>

      {liveStreams.length > 0 ? (
        <LivePlayerClient streams={liveStreams} />
      ) : (
        <EmptyState
          title="No live streams right now"
          description="Official broadcasts will appear here as soon as matches go live."
          actionLabel="Browse tournaments"
          actionHref="/bgmi/tournaments"
        />
      )}

      {upcoming.length > 0 && (
        <section aria-label="Starting soon" className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-[#2A1556]">
            Starting soon
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {upcoming.map((t) => (
              <Link
                key={t.id}
                href={tournamentProfileHref(t.gameSlug, t.slug)}
                className="et-card flex flex-col justify-between p-5 transition hover:border-[#5B2FA3]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={t.status} />
                    <span className="text-xs font-semibold uppercase text-[#5F5875]">
                      {t.gameSlug}
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-bold text-[#2A1556]">
                    {t.name}
                  </h3>
                </div>
                <p className="mt-3 text-xs text-[#5F5875]">
                  Starts {formatDateShort(t.startsAt) ?? 'TBA'}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  )
}
