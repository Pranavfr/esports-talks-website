import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedTournamentsList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDateRange, formatPrizePool, paginate } from '@/lib/format'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 30

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Tournaments`,
    description: `Live, upcoming, and completed ${game.toUpperCase()} tournaments.`,
  }
}

const STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Live', value: 'live' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Completed', value: 'completed' },
]

export default async function GameTournamentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const { game: gameSlug } = await params
  const { status, page } = await searchParams
  const [tournaments, shell] = await Promise.all([
    cachedTournamentsList(gameSlug),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()

  const filtered = tournaments
    .filter((t) => !status || t.status === status)
    .sort((a, b) => {
      const order = { live: 0, upcoming: 1, completed: 2 }
      const diff = order[a.status] - order[b.status]
      if (diff !== 0) return diff
      if (a.status === 'upcoming') {
        return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
      }
      return new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
    })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Tournament Brackets Stage.jpg" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Tournaments' },
          ]}
        />
      </div>

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          {gameName} Tournaments
        </h1>
      </header>

      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {STATUS_TABS.map((tab) => {
          const active = (status ?? '') === tab.value
          return (
            <Link
              key={tab.label}
              href={
                tab.value
                  ? `/${gameSlug}/tournaments?status=${tab.value}`
                  : `/${gameSlug}/tournaments`
              }
              className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                  : 'border-white/20 bg-white/10 text-white/90 backdrop-blur-xs hover:bg-white/20'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No tournaments match this status"
          description="Try viewing all tournaments for this game."
          actionLabel="All tournaments"
          actionHref={`/${gameSlug}/tournaments`}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((t) => {
              const prize = formatPrizePool(t.prizePoolInr, t.prizePoolUsd)
              const hasRealBanner = Boolean(
                t.bannerUrl && t.bannerUrl !== '/hero-banner.png'
              )
              return (
                <Link
                  key={t.id}
                  href={tournamentProfileHref(gameSlug, t.slug)}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#0B0814]/65 text-white shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#0B0814]/80"
                >
                  {hasRealBanner ? (
                    <Media
                      src={t.bannerUrl}
                      alt={t.name}
                      fallbackText={t.shortName || t.name}
                      className="aspect-video w-full border-b border-white/10"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  ) : t.logoUrl ? (
                    <div className="flex aspect-video w-full items-center justify-center border-b border-white/10 bg-[#120926] p-6">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={t.logoUrl}
                        alt={t.name}
                        className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <Media
                      src="/Tournament Pass and Trophy.jpg"
                      alt={t.name}
                      fallbackText={t.shortName || t.name}
                      className="aspect-video w-full border-b border-white/10"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={t.status} />
                      <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                        {t.tier}
                      </span>
                    </div>
                    <h2 className="mt-3 font-heading text-lg font-extrabold text-white group-hover:text-[#C4A8FF]">
                      {t.name}
                    </h2>
                    <p className="mt-1.5 font-mono text-xs text-white/65">
                      {[prize, formatDateRange(t.startsAt, t.endsAt)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath={`/${gameSlug}/tournaments`}
            searchParams={{ status }}
          />
        </>
      )}
    </div>
  )
}
