'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  ArrowRightLeft,
  Award,
  BookOpen,
  Building2,
  Gamepad2,
  Home,
  LayoutGrid,
  Newspaper,
  Radio,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { CommandPalette } from '@/components/command-palette'

const PRIMARY_DOCK = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Events', href: '/tournaments', icon: Trophy },
  { label: 'Orgs', href: '/orgs', icon: Building2 },
  { label: 'Players', href: '/players', icon: Users },
]

const MORE_ITEMS = [
  { label: 'Creators & Talent', href: '/creators', icon: Sparkles, desc: 'Streamers, Casters & Coaches' },
  { label: 'Game Codex', href: '/codex', icon: BookOpen, desc: 'Weapons, Maps, Heroes & Specs' },
  { label: 'Power Rankings', href: '/rankings', icon: Award, desc: 'Top Teams & Players' },
  { label: 'Transfers', href: '/transfers', icon: ArrowRightLeft, desc: 'Rostermania Moves' },
  { label: 'Newsroom', href: '/news', icon: Newspaper, desc: 'Stories & Recaps' },
  { label: 'Live Streams', href: '/live', icon: Radio, desc: 'Watch Active Matches' },
  { label: "Pick'Em", href: '/pickem', icon: Gamepad2, desc: 'Predictions & Leaderboard' },
  { label: 'Contributors', href: '/contributors', icon: UserCheck, desc: 'Community Editors' },
]

export function MobileBottomNav() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <>
      {/* Sticky Mobile Bottom Dock */}
      <nav
        aria-label="Mobile quick dock"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#232B3D] bg-[#0B0E14]/95 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-lg lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {PRIMARY_DOCK.map((item) => {
            const Icon = item.icon
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition active:scale-95 ${
                  active
                    ? 'bg-[#1C2333] text-[var(--game-accent,#C6F135)]'
                    : 'text-[#9AA6BF] hover:text-[#E8ECF4]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition active:scale-95 ${
              moreOpen
                ? 'bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
                : 'text-[#9AA6BF] hover:text-[#E8ECF4]'
            }`}
          >
            {moreOpen ? (
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <LayoutGrid className="h-4.5 w-4.5" aria-hidden="true" />
            )}
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Slide-Up Mobile Ecosystem Sheet */}
      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All EsportsTalks sections"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="max-h-[82vh] overflow-y-auto rounded-t-[24px] border-t border-[#2E3952] bg-[#141925] p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#3A4763]" />

            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#C6F135]">
                  Ecosystem Navigation
                </p>
                <h2 className="font-display text-lg font-bold text-[#E8ECF4]">
                  Explore All Sections
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close sections menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#232B3D] bg-[#0B0E14] text-[#9AA6BF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false)
                setSearchOpen(true)
              }}
              className="mb-4 flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-[#2A3142] bg-[#0B0E14] px-4 text-left text-xs font-medium text-[#9AA6BF]"
            >
              <Search className="h-4 w-4 text-[#C6F135]" />
              <span>Search players, orgs, games, codex, tournaments...</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex flex-col gap-1.5 rounded-xl border p-3.5 transition active:scale-[0.98] ${
                      active
                        ? 'border-[#C6F135]/60 bg-[#1C2333]'
                        : 'border-[#232B3D] bg-[#0B0E14] hover:border-[#3A4763]'
                    }`}
                  >
                    <Icon
                      className={`h-4.5 w-4.5 ${
                        active ? 'text-[#C6F135]' : 'text-[#38BDF8]'
                      }`}
                    />
                    <span className="font-display text-sm font-bold text-[#E8ECF4]">
                      {item.label}
                    </span>
                    <span className="text-[11px] leading-snug text-[#9AA6BF]">
                      {item.desc}
                    </span>
                  </Link>
                )
              })}
            </div>

            <Link
              href="/contribute"
              onClick={() => setMoreOpen(false)}
              className="mt-4 flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#C6F135] text-sm font-bold text-[#0B0E14]"
            >
              Become an Editorial Contributor →
            </Link>
          </div>
        </div>
      )}

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
