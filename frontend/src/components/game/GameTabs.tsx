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
      className="no-scrollbar flex min-w-0 snap-x items-center gap-0.5 overflow-x-auto"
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
            style={
              isActive
                ? {
                    backgroundColor: 'var(--game-accent)',
                    color: '#07060B',
                  }
                : undefined
            }
            className={`inline-flex h-9 shrink-0 snap-start items-center rounded-lg px-2.5 font-mono text-[11px] font-bold tracking-wider whitespace-nowrap uppercase transition lg:px-3 ${
              isActive
                ? 'shadow-sm'
                : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
