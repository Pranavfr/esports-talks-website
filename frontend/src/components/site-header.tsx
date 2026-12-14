'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Menu, Search, X } from 'lucide-react'
import type { PublicShellData } from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { CommandPalette } from '@/components/command-palette'

const FALLBACK_NAV = [
  { label: 'News', href: '/news' },
  { label: 'Tournaments', href: '/tournaments' },
  { label: 'Rankings', href: '/rankings' },
  { label: 'Transfers', href: '/transfers' },
  { label: 'Live', href: '/live' },
  { label: 'Codex', href: '/codex' },
  { label: 'Orgs', href: '/orgs' },
  { label: 'Players', href: '/players' },
  { label: 'Creators', href: '/creators' },
  { label: "Pick'Em", href: '/pickem' },
]

export function SiteHeader({ shell }: { shell: PublicShellData }) {
  const pathname = usePathname()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const headerNav = shell.navItems.filter((n) => n.location === 'header')

  const baseLabels = new Set(FALLBACK_NAV.map((n) => n.label.toLowerCase()))
  const customNav = headerNav
    .filter((n) => {
      const lbl = n.label.toLowerCase().trim()
      if (lbl === 'rostermania' || lbl === 'roster mania') return false
      return !baseLabels.has(lbl)
    })
    .map((n) => ({
      label: n.label,
      href: n.href,
      badgeText: n.badgeText,
      openInNewTab: n.openInNewTab,
    }))

  const headerMap = new Map(
    headerNav.map((n) => [n.label.toLowerCase(), n])
  )

  const navLinks = [
    ...FALLBACK_NAV.map((n) => {
      const dbItem = headerMap.get(n.label.toLowerCase())
      return {
        label: n.label,
        href: n.href,
        badgeText: dbItem?.badgeText ?? (null as string | null),
        openInNewTab: dbItem?.openInNewTab ?? false,
      }
    }),
    ...customNav,
  ]

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    function onOpenPalette() {
      setPaletteOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('esportstalks:open-search', onOpenPalette)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('esportstalks:open-search', onOpenPalette)
    }
  }, [])

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#232B3D] bg-[#0B0E14]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-2.5">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-[10px] pr-2"
          >
            <Media
              src={shell.settings.logoUrl}
              alt={shell.settings.siteName}
              slug="esportstalks"
              fallbackText="ET"
              variant="logo"
              className="h-9 w-9"
              sizes="36px"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#E8ECF4]">
              {shell.settings.siteName}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav
            aria-label="Primary navigation"
            className="no-scrollbar hidden items-center gap-1 overflow-x-auto lg:flex"
          >
            {navLinks.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`)
              return (
                <Link
                  key={`${item.href}-${item.label}`}
                  href={item.href}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#1C2333] text-[var(--game-accent,#C6F135)] font-semibold'
                      : 'text-[#9AA6BF] hover:bg-[#141925] hover:text-[#E8ECF4]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badgeText && (
                    <span className="rounded-full bg-[#FF5A36]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF876C]">
                      {item.badgeText}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search site (Command K)"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#2A3142] bg-[#141925] px-3 text-xs font-medium text-[#9AA6BF] transition hover:border-[#3D4861] hover:text-[#E8ECF4]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded bg-[#1C2333] px-1.5 py-0.5 font-mono text-[10px] text-[#9AA6BF] md:inline">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/contribute"
              className="hidden min-h-[44px] items-center rounded-[10px] bg-[var(--game-accent,#C6F135)] px-3.5 text-xs font-semibold text-[#0B0E14] transition hover:brightness-95 sm:inline-flex"
            >
              Contribute
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#2A3142] bg-[#141925] text-[#E8ECF4] lg:hidden"
            >
              {drawerOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="border-t border-[#232B3D] bg-[#141925] px-4 py-4 sm:px-6 lg:hidden">
            <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
              {navLinks.map((item) => {
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`)
                return (
                  <Link
                    key={`mobile-${item.href}-${item.label}`}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex min-h-[44px] items-center justify-between rounded-[10px] border px-3 text-sm font-medium ${
                      active
                        ? 'border-[var(--game-accent,#C6F135)]/50 bg-[#1C2333] text-[var(--game-accent,#C6F135)]'
                        : 'border-[#232B3D] bg-[#0B0E14] text-[#E8ECF4]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
            <div className="mt-3">
              <Link
                href="/contribute"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-[var(--game-accent,#C6F135)] text-sm font-semibold text-[#0B0E14]"
              >
                Become a Contributor
              </Link>
            </div>
          </div>
        )}
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  )
}
