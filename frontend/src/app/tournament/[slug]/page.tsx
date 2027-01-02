import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveOgImage } from '@/lib/seo'
import {
  cachedTournamentDetail,
  cachedTournamentSummaryBySlug,
} from '@/lib/cache'
import {
  formatDateRange,
  formatPrizePool,
} from '@/lib/format'
import { tournamentProfileHref } from '@/lib/profile-hrefs'
import TournamentProfileContent from '@/components/tournament/TournamentProfileContent'

export const revalidate = 300

async function findTournament(slug: string, gameSlug?: string) {
  return cachedTournamentSummaryBySlug(slug, gameSlug)
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ game?: string }>
}): Promise<Metadata> {
  const [{ slug }, { game }] = await Promise.all([params, searchParams])
  const tournamentSummary = await findTournament(slug, game)
  if (!tournamentSummary) return { title: 'Tournament not found' }

  const tournament = await cachedTournamentDetail(
    tournamentSummary.gameSlug,
    slug
  )
  if (!tournament) return { title: 'Tournament not found' }

  const prize = formatPrizePool(tournament.prizePoolInr, tournament.prizePoolUsd)
  const description = [
    tournament.tier,
    prize ? `Prize pool ${prize}` : null,
    tournament.venue,
    formatDateRange(tournament.startsAt, tournament.endsAt),
  ]
    .filter(Boolean)
    .join(' · ')

  const title = `${tournament.name} — ${tournamentSummary.gameSlug.toUpperCase()} Tournament`
  const img = resolveOgImage(tournament.bannerUrl, tournament.logoUrl)
  const canonical = tournamentProfileHref(
    tournamentSummary.gameSlug,
    tournament.slug
  )

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      siteName: 'EsportsTalks',
      url: canonical,
      images: [{ url: img, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [img],
    },
  }
}

export default async function DirectTournamentProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ game?: string; stage?: string }>
}) {
  const [{ slug }, { game, stage }] = await Promise.all([params, searchParams])
  const tournament = await findTournament(slug, game)

  if (!tournament) notFound()

  return (
    <TournamentProfileContent
      gameSlug={tournament.gameSlug}
      slug={tournament.slug}
      stageParam={stage}
    />
  )
}
