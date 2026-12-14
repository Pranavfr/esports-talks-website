'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Search, X } from 'lucide-react'
import type { NavItemData, SiteSettingsData } from '@esportstalks/backend'
import { openCommandPalette } from './CommandPalette'

interface SiteHeaderProps {
  settings: SiteSettingsData
  navItems: NavItemData[]
  gameSlugs: string[]
}

const FALLBACK_NAV = [
  { id: 'news', label: 'News', href: '/news' },
  { id: 'players', label: 'Players', href: '/players' },
  { id: 'orgs', label: 'Orgs', href: '/orgs' },
  { id: 'creators', label: 'Creators', href: '/creators' },
  { id: 'live', label: 'Live', href: '/live' },
  { id: 'glossary', label: 'Glossary', href: '/glossary' },
]

export function SiteHeader({ settings, navItems, gameSlugs }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const isHome = pathname === '/'
  const isGamePage = gameSlugs.includes(pathname.split('/')[1] ?? '')
  const isHeroPage = isHome || isGamePage

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isTransparent = isHeroPage && !scrolled && !mobileOpen

  const headerNav = navItems.filter((n) => n.location === 'header' && n.isVisible)
  const links =
    headerNav.length > 0
      ? headerNav
      : FALLBACK_NAV.map((n, idx) => ({
          ...n,
          location: 'header' as const,
          badgeText: null,
          sortOrder: idx,
          isVisible: true,
          openInNewTab: false,
        }))
  const linksWithPlayers =
    links.some((item) => item.href === '/players')
      ? links
      : [
          ...links.slice(0, 1),
          {
            id: 'players-directory',
            label: 'Players',
            href: '/players',
            location: 'header' as const,
            badgeText: null,
            sortOrder: 1,
            isVisible: true,
            openInNewTab: false,
          },
          ...links.slice(1),
        ]

  return (
    <header
      className={`${
        isHeroPage ? 'fixed top-0 right-0 left-0' : 'sticky top-0'
      } z-40 border-b text-white transition-all duration-200 ${
        isTransparent
          ? 'border-white/15 bg-black/20 backdrop-blur-xs'
          : 'border-white/10 bg-[#5B2FA3] shadow-sm'
      }`}
    >
      {settings.announcementActive && settings.announcementText && (
        <div className="bg-[#3B1D6E] px-4 py-1.5 text-center text-xs font-medium text-white">
          {settings.announcementUrl ? (
            <Link href={settings.announcementUrl} className="underline-offset-2 hover:underline">
              {settings.announcementText}
            </Link>
          ) : (
            <span>{settings.announcementText}</span>
          )}
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <Link
            href="/"
            className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-lg pr-1 focus-visible:outline-white sm:gap-2.5 sm:pr-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.logoUrl || '/logo.png'}
              alt={settings.siteName || 'EsportsTalks'}
              className="h-8 w-8 shrink-0 rounded-lg border border-white/25 object-cover sm:h-9 sm:w-9"
            />
            <span className="truncate font-heading text-base font-extrabold tracking-tight text-white sm:text-lg">
              {settings.siteName || 'EsportsTalks'}
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
            {linksWithPlayers.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                target={item.openInNewTab ? '_blank' : undefined}
                rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold whitespace-nowrap text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-white xl:px-3"
              >
                <span>{item.label}</span>
                {item.badgeText && (
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                    {item.badgeText}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Search site (Command+K)"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/20 focus-visible:outline-white"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] lg:inline">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/contribute"
            className="hidden min-h-[44px] items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#3B1D6E] shadow-sm transition hover:bg-[#F6F3FC] focus-visible:outline-white sm:inline-flex"
          >
            Contribute
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-white hover:bg-white/10 focus-visible:outline-white lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-white/15 bg-[#3B1D6E] px-4 py-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {linksWithPlayers.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"
              >
                <span>{item.label}</span>
                {item.badgeText && (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                    {item.badgeText}
                  </span>
                )}
              </Link>
            ))}
            <Link
              href="/contribute"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#3B1D6E]"
            >
              Contribute
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
