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
      className="no-scrollbar -mx-3.5 -mb-px flex min-w-0 snap-x items-center gap-0.5 overflow-x-auto px-3.5 sm:-mx-6 sm:px-6 lg:mx-0 lg:gap-1 lg:px-0"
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
            className={`inline-flex min-h-[42px] shrink-0 snap-start items-center border-b-2 px-2.5 py-2 text-xs font-bold whitespace-nowrap transition lg:min-h-[52px] lg:px-2.5 lg:text-[13px] ${
              isActive
                ? 'border-[#A855F7] text-white'
                : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
