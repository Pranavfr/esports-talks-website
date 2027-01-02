import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveOgImage } from '@/lib/seo'
import { cachedPlayerSummaryBySlug, cachedPlayerProfile } from '@/lib/cache'
import { playerProfileHref } from '@/lib/player-profile'
import PlayerProfileContent from '@/components/player/PlayerProfileContent'

export const revalidate = 300

async function findPlayer(slug: string, gameSlug?: string) {
  return cachedPlayerSummaryBySlug(slug, gameSlug)
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ game?: string }>
}): Promise<Metadata> {
  const [{ slug }, { game }] = await Promise.all([params, searchParams])
  const playerSummary = await findPlayer(slug, game)
  if (!playerSummary) return { title: 'Player not found' }

  const player = await cachedPlayerProfile(playerSummary.gameSlug, slug)
  if (!player) return { title: 'Player not found' }

  const title = `${player.ign}${player.teamName ? ` (${player.teamName})` : ''} — ${playerSummary.gameSlug.toUpperCase()} Player Profile`
  const description = [
    player.realName,
    player.role,
    player.teamName ? `Plays for ${player.teamName}` : null,
    `${player.totalElims} career eliminations`,
  ]
    .filter(Boolean)
    .join(' · ')

  const img = resolveOgImage(player.photoUrl)
  return {
    title,
    description,
    alternates: {
      canonical: playerProfileHref(playerSummary.gameSlug, slug),
    },
    openGraph: {
      title,
      description,
      type: 'profile',
      siteName: 'EsportsTalks',
      url: playerProfileHref(playerSummary.gameSlug, slug),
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

export default async function DirectPlayerProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ game?: string }>
}) {
  const [{ slug }, { game }] = await Promise.all([params, searchParams])
  const player = await findPlayer(slug, game)

  if (!player) notFound()

  return <PlayerProfileContent gameSlug={player.gameSlug} slug={player.slug} />
}
