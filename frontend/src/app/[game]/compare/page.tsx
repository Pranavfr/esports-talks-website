import type { Metadata } from 'next'
import { GitCompare } from 'lucide-react'
import { getPlayersList } from '@esportstalks/backend'
import { CompareView } from '@/components/compare-view'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: 'Player Comparison',
    description: `Side-by-side statistical comparison of ${game.toUpperCase()} pro players.`,
  }
}

export default async function GameComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ a?: string; b?: string }>
}) {
  const { game: gameSlug } = await params
  const sp = await searchParams
  const players = await getPlayersList(gameSlug)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <GitCompare
          className="h-5 w-5 text-[var(--game-accent,#C6F135)]"
          aria-hidden="true"
        />
        <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
          Head-to-Head Player Comparison
        </h2>
      </div>

      <CompareView
        gameSlug={gameSlug}
        players={players}
        initialA={sp.a}
        initialB={sp.b}
      />
    </div>
  )
}
