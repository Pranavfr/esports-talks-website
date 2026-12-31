import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { cachedShellData } from '@/lib/cache'
import { GameTabs } from '@/components/game/GameTabs'
import {
  GAME_SIGNATURE_LABEL,
  GameAtmosphere,
  resolveGameMotif,
} from '@/components/game/GameAtmosphere'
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
  const motif = resolveGameMotif(gameSlug)
  const signatureLabel = GAME_SIGNATURE_LABEL[motif]

  return (
    <div
      className="min-h-screen bg-[#07060B]"
      style={{ '--game-accent': theme.accentHex } as CSSProperties}
    >
      <section
        aria-label={`${game.name} hub`}
        className={`relative z-10 overflow-hidden border-t-2 border-b border-white/[0.08] bg-[#0B0B10] pt-20 text-white ${theme.topRailClass}`}
      >
        {/* Game-world matte backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.backdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(100deg, rgba(11,11,16,0.96) 0%, rgba(11,11,16,0.82) 52%, ${theme.washRgba} 100%)`,
          }}
        />
        {/* Bespoke in-game SVG HUD / weapon / tactical motif */}
        <GameAtmosphere gameSlug={gameSlug} intensity="bold" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B0B10] to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-[1600px] px-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center sm:h-20 sm:w-20">
              {game.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={game.logoUrl}
                  alt={game.name}
                  className="h-full w-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)]"
                />
              ) : (
                <span className={`font-mono text-sm font-black ${theme.textClass}`}>
                  {game.shortName || game.name.slice(0, 3).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: theme.accentHex }}
                />
                <span className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                  {signatureLabel}
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#9CA3AF] uppercase">
                  {game.regionFocus === 'IN' ? 'India' : game.regionFocus}
                </span>
              </div>
              <h1 className="mt-1 truncate font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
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
