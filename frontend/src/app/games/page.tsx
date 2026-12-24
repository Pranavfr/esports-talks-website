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
    <div className="relative z-0 min-h-screen">
      {/* Full-page fixed background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[#0B0814]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/Purple Esports World Map Montage.png"
          alt=""
          className="h-full w-full object-cover object-center opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0814]/70 via-[#120926]/70 to-[#0B0814]/90" />
      </div>

      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
          <Breadcrumbs items={[{ label: 'Games' }]} />
        </div>

        <header className="mb-6">
          <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
            All games
          </h1>
          <p className="mt-1.5 text-sm text-white/80">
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
    </div>
  )
}
