import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { cachedShellData } from '@/lib/cache'
import { GameTabs } from '@/components/game/GameTabs'

export default async function GameLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const shell = await cachedShellData()
  const game = shell.games.find((g) => g.slug === gameSlug)

  if (!game) {
    notFound()
  }

  return (
    <div style={{ '--game-accent': game.accentColor || '#5B2FA3' } as CSSProperties}>
      <section
        aria-label={`${game.name} hub`}
        className="relative z-10 border-b border-white/12 bg-[#0B0814]/35 pt-20 text-white backdrop-blur-xl"
      >
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="flex items-center gap-4 py-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/25 bg-white/95 p-1.5 shadow-lg sm:h-20 sm:w-20">
              {game.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={game.logoUrl}
                  alt={game.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-mono text-xs font-extrabold text-[#190D33]">
                  {game.shortName || game.name.slice(0, 3).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--game-accent)' }}
                />
                <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                  {game.regionFocus === 'IN' ? 'India' : game.regionFocus}
                </span>
              </div>
              <h1 className="truncate font-heading text-2xl font-extrabold text-white sm:text-3xl">
                {game.name}
              </h1>
            </div>
          </div>

          <GameTabs gameSlug={gameSlug} />
        </div>
      </section>

      {children}
    </div>
  )
}
