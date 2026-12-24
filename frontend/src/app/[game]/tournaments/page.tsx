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
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
                  : 'border-[#E4DCF4] bg-white text-[#2A1556] hover:border-[#5B2FA3]'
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
              return (
                <Link
                  key={t.id}
                  href={tournamentProfileHref(gameSlug, t.slug)}
                  className="et-card group overflow-hidden transition hover:border-[#5B2FA3]"
                >
                  <Media
                    src={t.bannerUrl || t.logoUrl}
                    alt={t.name}
                    fallbackText={t.shortName || t.name}
                    className="aspect-video w-full"
                    rounded="none"
                  />
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={t.status} />
                      <span className="rounded-full bg-[#EDE6FA] px-2.5 py-0.5 text-xs font-bold text-[#3B1D6E]">
                        {t.tier}
                      </span>
                    </div>
                    <h2 className="mt-3 font-heading text-lg font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                      {t.name}
                    </h2>
                    <p className="mt-1.5 text-xs text-[#5F5875]">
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
