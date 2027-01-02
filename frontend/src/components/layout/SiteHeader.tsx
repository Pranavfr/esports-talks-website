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
  { id: 'games', label: 'Games', href: '/games' },
  { id: 'tournaments', label: 'Tournaments', href: '/tournaments' },
  { id: 'orgs', label: 'Orgs', href: '/orgs' },
  { id: 'players', label: 'Players', href: '/players' },
  { id: 'creators', label: 'Creators', href: '/creators' },
  { id: 'rankings', label: 'Rankings', href: '/rankings' },
  { id: 'rostermania', label: 'Rostermania', href: '/transfers' },
  { id: 'ewc', label: 'EWC', href: '/ewc' },
  { id: 'news', label: 'News', href: '/news' },
  { id: 'codex', label: 'Codex', href: '/codex' },
  { id: 'predictions', label: 'Predictions', href: '/predictions' },
]

function resolveEtNavLabel(href: string, originalLabel: string): string {
  const path = href.toLowerCase()
  if (path === '/games') return 'Games'
  if (path === '/news') return 'News'
  if (path === '/players') return 'Players'
  if (path === '/orgs') return 'Orgs'
  if (path === '/live') return 'Live'
  if (path === '/pickem' || path.startsWith('/predictions')) return 'Predictions'
  if (path === '/creators') return 'Creators'
  if (path === '/glossary') return 'Wiki'
  if (path === '/codex' || path.endsWith('/codex')) return 'Codex'
  if (path.endsWith('/rankings')) return 'Rankings'
  if (path.endsWith('/tournaments')) return 'Tournaments'
  if (path.endsWith('/transfers')) return 'Rostermania'
  return originalLabel
}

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

  const requiredMvpLinks = [
    { id: 'mvp-games', label: 'Games', href: '/games' },
    { id: 'mvp-tournaments', label: 'Tournaments', href: '/tournaments' },
    { id: 'mvp-orgs', label: 'Orgs', href: '/orgs' },
    { id: 'mvp-players', label: 'Players', href: '/players' },
    { id: 'mvp-creators', label: 'Creators', href: '/creators' },
    { id: 'mvp-codex', label: 'Codex', href: '/codex' },
    { id: 'mvp-ewc', label: 'EWC', href: '/ewc' },
    { id: 'mvp-rostermania', label: 'Rostermania', href: '/transfers' },
    { id: 'mvp-predictions', label: 'Predictions', href: '/predictions' },
  ]

  let mergedLinks = links.map((item) => {
      const lower = item.href.toLowerCase()
      if (lower === '/bgmi/tournaments') return { ...item, href: '/tournaments' }
      if (lower === '/bgmi/rankings') return { ...item, href: '/rankings' }
      if (lower === '/bgmi/transfers') return { ...item, href: '/transfers' }
      if (lower === '/pickem') return { ...item, href: '/predictions' }
      return item
    })
  for (const req of requiredMvpLinks) {
    if (!mergedLinks.some((item) => item.href.toLowerCase() === req.href)) {
      const entry = {
        ...req,
        location: 'header' as const,
        badgeText: null,
        sortOrder: mergedLinks.length,
        isVisible: true,
        openInNewTab: false,
      }
      if (req.href === '/games') {
        const tournamentsIdx = mergedLinks.findIndex((item) => item.href.toLowerCase() === '/tournaments')
        if (tournamentsIdx !== -1) {
          mergedLinks.splice(tournamentsIdx, 0, entry)
          continue
        }
        mergedLinks.unshift(entry)
        continue
      }
      if (req.href === '/creators') {
        const playersIdx = mergedLinks.findIndex((item) => item.href.toLowerCase() === '/players')
        if (playersIdx !== -1) {
          mergedLinks.splice(playersIdx + 1, 0, entry)
          continue
        }
      }
      if (req.href === '/ewc') {
        const transfersIdx = mergedLinks.findIndex((item) => item.href.toLowerCase() === '/transfers')
        if (transfersIdx !== -1) {
          mergedLinks.splice(transfersIdx + 1, 0, entry)
          continue
        }
      }
      mergedLinks.push(entry)
    }
  }

  const linksWithPlayers = mergedLinks.map((item) => ({
    ...item,
    label: resolveEtNavLabel(item.href, item.label),
  }))

  return (
    <header
      className={`${
        isHeroPage ? 'fixed top-0 right-0 left-0' : 'sticky top-0'
      } z-40 border-b text-white transition-all duration-200 ${
        isTransparent
          ? 'border-white/15 bg-[#0B0814]/92 sm:bg-black/25 sm:backdrop-blur-md'
          : 'border-white/12 bg-[#0B0814]/95 shadow-lg sm:bg-[#0B0814]/45 sm:backdrop-blur-xl'
      }`}
    >

      <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-5 xl:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4 xl:gap-6">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg pr-1 focus-visible:outline-white sm:gap-2.5 sm:pr-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.logoUrl || '/logo.webp'}
              alt={settings.siteName || 'EsportsTalks'}
              width={36}
              height={36}
              className="h-8 w-8 shrink-0 rounded-lg border border-white/25 object-cover sm:h-9 sm:w-9"
            />
            <span className="whitespace-nowrap font-heading text-base font-extrabold tracking-tight text-white sm:text-lg">
              {settings.siteName || 'EsportsTalks'}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="no-scrollbar hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto lg:flex xl:gap-1"
          >
            {linksWithPlayers.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                target={item.openInNewTab ? '_blank' : undefined}
                rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg px-1.5 py-2 text-[12.5px] font-semibold whitespace-nowrap text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-white xl:gap-1.5 xl:px-2.5 xl:text-[13.5px]"
              >
                {item.href === '/live' && (
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="et-pulse-ring absolute inline-flex h-full w-full rounded-full bg-rose-400" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                  </span>
                )}
                {item.href === '/ewc' ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src="/ewc-nav.webp"
                    alt="EWC"
                    width={52}
                    height={10}
                    className="h-[10px] w-auto object-contain xl:h-[11px]"
                  />
                ) : (
                  <span>{item.label}</span>
                )}
                {item.badgeText && item.href !== '/live' && (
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
            <span className="hidden xl:inline">Search</span>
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
                {item.href === '/ewc' ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src="/ewc-nav.webp"
                    alt="EWC"
                    width={52}
                    height={10}
                    className="h-[10px] w-auto object-contain xl:h-[11px]"
                  />
                ) : (
                  <span>{item.label}</span>
                )}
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
