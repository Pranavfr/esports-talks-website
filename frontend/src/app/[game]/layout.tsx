import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { cachedShellData } from '@/lib/cache'
import { GameTabs } from '@/components/game/GameTabs'
import { GameHeaderBreadcrumb } from '@/components/game/GameHeaderBreadcrumb'
import { getGameCardTheme } from '@/lib/game-theme'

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

  const theme = getGameCardTheme(gameSlug)
  const gameAccent = game.accentColor || theme.accentHex || '#8B5CF6'

  return (
    <div style={{ '--game-accent': gameAccent } as CSSProperties}>
      {/* Breadcrumb sits immediately below the top navbar */}
      <div className="pt-16">
        <GameHeaderBreadcrumb
          gameSlug={gameSlug}
          gameName={game.name}
          shortName={game.shortName || game.name}
        />
      </div>

      {/* Distinct Game Hub Navigation Bar — themed with game artwork & accent */}
      <section
        aria-label={`${game.name} hub`}
        className="relative z-10 overflow-hidden border-t-2 border-b border-white/[0.1] bg-[#0D0B14] text-white shadow-[0_10px_30px_-18px_rgba(0,0,0,0.9)]"
        style={{ borderTopColor: gameAccent }}
      >
        {/* Subtle game artwork backdrop so it visually reads as its own Game Bar */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.backdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.22]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(90deg, rgba(13,11,20,0.96) 0%, rgba(13,11,20,0.82) 55%, ${theme.washRgba} 100%)`,
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2.5 py-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 shrink-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center sm:h-11 sm:w-11">
                {game.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={game.logoUrl}
                    alt={game.name}
                    className="h-full w-full object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                  />
                ) : (
                  <span className="font-mono text-xs font-black text-white">
                    {game.shortName || game.name.slice(0, 3).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: gameAccent }}
                  />
                  <span
                    className="font-mono text-[9px] font-bold tracking-[0.18em] uppercase"
                    style={{ color: gameAccent }}
                  >
                    {game.regionFocus === 'IN' ? 'India' : game.regionFocus} Hub
                  </span>
                </div>
                <p className="truncate font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                  {game.name}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-black/45 p-1 backdrop-blur-sm">
              <GameTabs gameSlug={gameSlug} />
            </div>
          </div>
        </div>
      </section>

      {children}
    </div>
  )
}
