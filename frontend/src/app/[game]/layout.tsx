import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { getCachedShellData } from '@/lib/shell-cache'
import { GameHubChrome } from '@/components/game-hub-chrome'

export const revalidate = 60
export const dynamicParams = true

export async function generateStaticParams() {
  const { games } = await getCachedShellData()
  return games.slice(0, 6).map((g) => ({ game: g.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game: gameSlug } = await params
  const { games } = await getCachedShellData()
  const game = games.find((g) => g.slug === gameSlug)
  if (!game) return { title: 'Game Not Found' }
  return {
    title: {
      default: `${game.name} (${game.shortName}) Hub`,
      template: `%s · ${game.shortName} | EsportsTalks`,
    },
    description:
      game.description ||
      `${game.name} tournaments, power rankings, teams, players, transfers, and codex.`,
    openGraph: game.bannerUrl
      ? { images: [{ url: game.bannerUrl }] }
      : undefined,
  }
}

export default async function GameHubLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const { games } = await getCachedShellData()
  const game = games.find((g) => g.slug === gameSlug)
  if (!game) notFound()

  const accent = game.accentColor?.trim() || '#C6F135'

  return (
    <div style={{ '--game-accent': accent } as CSSProperties}>
      <GameHubChrome game={game}>{children}</GameHubChrome>
    </div>
  )
}
