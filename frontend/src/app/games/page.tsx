import type { Metadata } from 'next'
import { cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { EmptyState } from '@/components/ui/EmptyState'
import { GameCard } from '@/components/home/GameCard'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Games',
  description: 'Browse all esports games covered by EsportsTalks.',
}

export default async function GamesPage() {
  const shell = await cachedShellData()

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: 'Games' }]} />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
          All games
        </h1>
        <p className="mt-1.5 text-sm text-[#5F5875]">
          Browse players, teams, tournaments, and guides by game.
        </p>
      </header>

      {shell.games.length === 0 ? (
        <EmptyState
          title="No active games yet"
          description="Games will appear here once configured."
          actionLabel="Browse Glossary"
          actionHref="/glossary"
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {shell.games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  )
}
