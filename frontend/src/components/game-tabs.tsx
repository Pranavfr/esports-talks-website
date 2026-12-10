'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function GameTabs({ gameSlug }: { gameSlug: string }) {
  const pathname = usePathname()
  const base = `/${gameSlug}`

  const tabs = [
    { label: 'Overview', href: base, exact: true },
    { label: 'Tournaments', href: `${base}/tournaments`, exact: false },
    { label: 'Rankings', href: `${base}/rankings`, exact: false },
    { label: 'Teams', href: `${base}/teams`, exact: false },
    { label: 'Players', href: `${base}/players`, exact: false },
    { label: 'Transfers', href: `${base}/transfers`, exact: false },
    { label: 'Codex', href: `${base}/codex`, exact: false },
    { label: 'Compare', href: `${base}/compare`, exact: false },
  ]

  return (
    <nav
      aria-label="Game hub sections"
      className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-[#232B3D]"
    >
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`relative inline-flex min-h-[44px] shrink-0 items-center text-xs font-semibold transition ${
              active
                ? 'text-[#E8ECF4]'
                : 'text-[#9AA6BF] hover:text-[#E8ECF4]'
            }`}
          >
            <span>{tab.label}</span>
            {active && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--game-accent,#C6F135)]"
              />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
