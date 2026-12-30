'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface GameTabsProps {
  gameSlug: string
}

const BR_MAP_GAMES = new Set(['bgmi', 'pubg', 'pubgm'])

const BASE_TABS = [
  { label: 'Overview', path: '' },
  { label: 'Tournaments', path: '/tournaments' },
  { label: 'Rankings', path: '/rankings' },
  { label: 'Teams', path: '/teams' },
  { label: 'Players', path: '/players' },
  { label: 'Transfers', path: '/transfers' },
  { label: 'Codex', path: '/codex' },
  { label: 'Patches', path: '/patches' },
  { label: 'Maps', path: '/maps', brOnly: true },
  { label: 'Compare', path: '/compare' },
]

export function GameTabs({ gameSlug }: GameTabsProps) {
  const pathname = usePathname()
  const base = `/${gameSlug}`
  const isBrMapGame = BR_MAP_GAMES.has(gameSlug.toLowerCase())
  const tabs = BASE_TABS.filter((t) => !t.brOnly || isBrMapGame)

  return (
    <nav
      aria-label="Game sections"
      className="no-scrollbar -mx-4 -mb-px flex snap-x items-center gap-1 overflow-x-auto px-4 sm:-mx-6 sm:gap-2 sm:px-6 lg:mx-0 lg:px-0"
    >
      {tabs.map((tab) => {
        const href = `${base}${tab.path}`
        const isActive =
          tab.path === ''
            ? pathname === base || pathname === `${base}/`
            : pathname === href || pathname.startsWith(`${href}/`)

        return (
          <Link
            key={tab.label}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex min-h-[44px] shrink-0 snap-start items-center border-b-[3px] px-3 py-2.5 text-xs font-bold whitespace-nowrap transition sm:px-3.5 sm:text-sm ${
              isActive
                ? 'border-[#A855F7] text-white'
                : 'border-transparent text-white/65 hover:text-white'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
