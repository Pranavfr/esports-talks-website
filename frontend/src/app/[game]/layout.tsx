import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { cachedShellData } from '@/lib/cache'
import { Media } from '@/components/ui/Media'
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
        aria-label={`${game.name} banner`}
        className="relative isolate overflow-hidden bg-gradient-to-br from-[#5B2FA3] to-[#3B1D6E] text-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={game.bannerUrl || '/Futuristic Purple Esports Arena.png'}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1E1633]/85 via-[#2A1556]/40 to-[#1E1633]/45"
        />
        <div className="relative z-10 mx-auto flex min-h-[260px] max-w-[1240px] items-end gap-4 px-4 pb-8 pt-28 sm:min-h-[300px] sm:px-6 sm:pb-10 sm:pt-36">
          <Media
            src={game.logoUrl}
            alt={game.name}
            fallbackText={game.shortName || game.name}
            className="h-16 w-16 shrink-0 border border-white/30 bg-white/10 sm:h-20 sm:w-20"
            rounded="2xl"
          />
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: 'var(--game-accent)' }}
              />
              <span className="text-xs font-bold uppercase tracking-wider text-white/85">
                {game.regionFocus === 'IN' ? 'India' : game.regionFocus}
              </span>
            </div>
            <h1 className="truncate font-heading text-2xl font-extrabold text-white drop-shadow-sm sm:text-4xl">
              {game.name}
            </h1>
          </div>
        </div>
      </section>

      <div className="border-b border-[#E4DCF4] bg-white">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <GameTabs gameSlug={game.slug} />
        </div>
      </div>

      {children}
    </div>
  )
}
