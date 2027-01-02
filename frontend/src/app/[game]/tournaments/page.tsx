import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { cachedTournamentsList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import {
  TournamentsDirectoryClient,
  type TournamentDirectoryCardItem,
} from '@/components/tournament/TournamentsDirectoryClient'
import { formatDateRange, formatPrizePool } from '@/lib/format'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  return buildPageMetadata({
    title: `${game.toUpperCase()} Tournaments`,
    description: `Live, upcoming, and completed ${game.toUpperCase()} tournaments.`,
    path: `/${game}/tournaments`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

export default async function GameTournamentsPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const [tournaments, shell] = await Promise.all([
    cachedTournamentsList(gameSlug),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()

  const sorted = [...tournaments].sort((a, b) => {
    const order = { live: 0, upcoming: 1, completed: 2 }
    const diff = order[a.status] - order[b.status]
    if (diff !== 0) return diff
    if (a.status === 'upcoming') {
      return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
    }
    return new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
  })

  const items: TournamentDirectoryCardItem[] = sorted.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    shortName: t.shortName ?? null,
    status: t.status,
    tier: t.tier,
    bannerUrl: t.bannerUrl ?? null,
    logoUrl: t.logoUrl ?? null,
    prizeLabel: formatPrizePool(t.prizePoolInr, t.prizePoolUsd) ?? null,
    dateLabel: formatDateRange(t.startsAt, t.endsAt) ?? null,
    href: tournamentProfileHref(gameSlug, t.slug),
  }))

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Tournament Brackets Stage.jpg" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Tournaments' },
          ]}
        />
      </div>

      <TournamentsDirectoryClient
        gameSlug={gameSlug}
        gameName={gameName}
        items={items}
      />
    </div>
  )
}
