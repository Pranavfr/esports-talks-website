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
        className="relative z-10 border-b border-white/[0.08] bg-[#0B0B10] pt-16 text-white"
      >
        <div className="mx-auto flex max-w-[1600px] flex-col px-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:px-8">
          <div className="flex min-w-0 shrink-0 items-center gap-2.5 py-2.5 lg:py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center sm:h-9 sm:w-9">
              {game.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={game.logoUrl}
                  alt={game.name}
                  className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                />
              ) : (
                <span className="font-mono text-[10px] font-black text-[#C4B5FD]">
                  {game.shortName || game.name.slice(0, 3).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--game-accent)' }}
                />
                <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  {game.regionFocus === 'IN' ? 'India' : game.regionFocus}
                </span>
              </div>
              <p className="truncate font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                {game.name}
              </p>
            </div>
          </div>

          <GameTabs gameSlug={gameSlug} />
        </div>
      </section>

      {children}
    </div>
  )
}
