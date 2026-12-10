'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { GameData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'

export function GameSwitcher({ games }: { games: GameData[] }) {
  const pathname = usePathname()
  if (!games || games.length === 0) return null

  return (
    <div className="border-b border-[#232B3D] bg-[#0B0E14]/95">
      <div className="no-scrollbar mx-auto flex max-w-[1280px] items-center gap-2 overflow-x-auto px-6 py-2">
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
          Games:
        </span>
        {games.map((g) => {
          const active = pathname === `/${g.slug}` || pathname.startsWith(`/${g.slug}/`)
          return (
            <Link
              key={g.id}
              href={`/${g.slug}`}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'border-transparent bg-[var(--game-accent,#C6F135)] text-[#0B0E14] font-semibold'
                  : 'border-[#232B3D] bg-[#141925] text-[#E8ECF4] hover:border-[#3A4763] hover:bg-[#1C2333]'
              }`}
            >
              <Media
                src={g.logoUrl}
                alt={g.shortName}
                slug={g.slug}
                fallbackText={g.shortName}
                variant="logo"
                className="h-4 w-4 rounded-full"
                sizes="16px"
              />
              <span>{g.shortName}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
