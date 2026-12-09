import { notFound } from 'next/navigation'
import { getPublicShellData } from '@esportstalks/backend'

export default async function GameHubLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const { games } = await getPublicShellData()
  const game = games.find((g) => g.slug === gameSlug)
  if (!game) notFound()

  return <>{children}</>
}
