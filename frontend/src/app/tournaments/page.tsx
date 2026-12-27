import type { Metadata } from 'next'
import { cachedTournamentsList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import {
  TournamentsDirectoryClient,
  type TournamentDirectoryCardItem,
} from '@/components/tournament/TournamentsDirectoryClient'
import { formatDateRange, formatPrizePool } from '@/lib/format'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 180

export const metadata: Metadata = {
  title: 'All Tournaments',
  description: 'Live, upcoming, and completed esports tournaments across every game on EsportsTalks.',
}

export default async function AllTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; game?: string }>
}) {
  const { status, game } = await searchParams
  const [tournaments, shell] = await Promise.all([
    cachedTournamentsList(),
    cachedShellData(),
  ])

  const gameMap = new Map(shell.games.map((g) => [g.slug, g]))

  const sorted = [...tournaments].sort((a, b) => {
    const order = { live: 0, upcoming: 1, completed: 2 }
    const diff = order[a.status] - order[b.status]
    if (diff !== 0) return diff
    if (a.status === 'upcoming') {
      return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
    }
    return new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
  })

  const items: TournamentDirectoryCardItem[] = sorted.map((t) => {
    const g = gameMap.get(t.gameSlug)
    return {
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
      href: tournamentProfileHref(t.gameSlug, t.slug),
      gameSlug: t.gameSlug,
      gameName: g?.shortName || g?.name || t.gameSlug.toUpperCase(),
      gameLogoUrl: g?.logoUrl ?? null,
    }
  })

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Tournament Brackets Stage.jpg" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Tournaments' }]} />
      </div>

      <TournamentsDirectoryClient
        gameName="All Games"
        subtitle="Every live, upcoming, and completed esports tournament across all titles."
        items={items}
        initialStatus={status ?? ''}
        initialGame={game ?? ''}
        showGameFilter
      />
    </div>
  )
}
