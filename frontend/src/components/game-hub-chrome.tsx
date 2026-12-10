'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import type { GameData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Breadcrumbs } from '@/components/ui/primitives'
import { GameTabs } from '@/components/game-tabs'

const HUB_SEGMENTS = new Set([
  'tournaments',
  'rankings',
  'teams',
  'players',
  'transfers',
  'codex',
  'compare',
])

export function GameHubChrome({
  game,
  children,
}: {
  game: GameData
  children: ReactNode
}) {
  const pathname = usePathname()
  const parts = pathname.split('/').filter(Boolean)
  const isDetailPage =
    parts.length >= 3 && HUB_SEGMENTS.has(parts[1] ?? '')

  if (isDetailPage) {
    return <>{children}</>
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: game.name },
        ]}
      />

      {/* Game Hero Banner matching screenshot */}
      <section className="relative overflow-hidden rounded-[14px] border border-[#232B3D] bg-[#141925]">
        <div className="relative h-44 w-full sm:h-52">
          <Media
            src={game.bannerUrl}
            alt={`${game.name} banner`}
            slug={`${game.slug}-banner`}
            fallbackText={game.shortName}
            variant="banner"
            className="h-full w-full rounded-none"
            sizes="(max-width: 1280px) 100vw, 1280px"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/65 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 sm:p-6">
            <Media
              src={game.logoUrl}
              alt={game.name}
              slug={game.slug}
              fallbackText={game.shortName}
              variant="logo"
              className="h-16 w-16 shrink-0 border border-[#232B3D] shadow-lg sm:h-20 sm:w-20"
              sizes="80px"
              priority
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-3xl">
                {game.name}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#9AA6BF]">
                {game.engineType.replace(/_/g, ' ')} · {game.regionFocus}
              </p>
            </div>
          </div>
        </div>
      </section>

      <GameTabs gameSlug={game.slug} />

      <div>{children}</div>
    </div>
  )
}
