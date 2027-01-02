import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { cachedShellData } from '@/lib/cache'
import { GameTabs } from '@/components/game/GameTabs'
import { GameHeaderBreadcrumb } from '@/components/game/GameHeaderBreadcrumb'
import { getGameCardTheme } from '@/lib/game-theme'

function formatHubLabel(regionFocus?: string | null): string {
  const region = (regionFocus || '').trim().toUpperCase()
  if (region === 'IN') return 'India Hub'
  if (region === 'GLOBAL' || region === 'INTL') return 'Global Hub'
  if (region === 'BOTH') return 'Global & India Hub'
  return region ? `${region} Hub` : 'Esports Hub'
}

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
  const hubLabel = formatHubLabel(game.regionFocus)

  return (
    <div style={{ '--game-accent': gameAccent } as CSSProperties}>
      {/* Unified Game Hub Section — breadcrumb, game identity, and tabs in one seamless surface */}
      <section
        aria-label={`${game.name} hub`}
        className="relative z-10 overflow-hidden border-b border-white/[0.09] bg-[#0B0A11] pt-16 text-white shadow-[0_12px_32px_-20px_rgba(0,0,0,0.95)]"
      >
        {/* Subtle game artwork backdrop spanning the entire unified header */}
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
            background: `linear-gradient(90deg, rgba(11,10,17,0.95) 0%, rgba(11,10,17,0.82) 55%, ${theme.washRgba} 100%)`,
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
          {/* Integrated breadcrumb — no separate strip or accent line */}
          <GameHeaderBreadcrumb
            gameSlug={gameSlug}
            gameName={game.name}
            shortName={game.shortName || game.name}
            embedded
          />

          {/* Game identity */}
          <div className="flex items-center gap-3 pt-1.5 pb-2.5 sm:gap-3.5 sm:pt-2 sm:pb-3">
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
                  className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase"
                  style={{ color: gameAccent }}
                >
                  {hubLabel}
                </span>
              </div>
              <p className="truncate font-heading text-lg leading-tight font-black tracking-tight text-white uppercase sm:text-xl">
                {game.name}
              </p>
            </div>
          </div>

          {/* Full-width tab bar */}
          <div className="border-t border-white/[0.08]">
            <GameTabs gameSlug={gameSlug} />
          </div>
        </div>
      </section>

      {children}
    </div>
  )
}
