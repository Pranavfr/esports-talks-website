import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Gamepad2 } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { GamesDirectoryClient } from '@/components/game/GamesDirectoryClient'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Games',
  description: 'Browse all esports games covered by EsportsTalks.',
  path: '/games',
})

const FEATURED_GAME_ORDER = [
  'bgmi',
  'valorant',
  'cs2',
  'lol',
  'dota2',
  'free-fire',
  'pubgm',
  'pubg',
  'mlbb',
  'r6',
  'codm',
  'apex',
  'rocket-league',
  'hok',
  'fortnite',
  'ow2',
]
const ORDER_IDX = new Map(FEATURED_GAME_ORDER.map((s, i) => [s, i]))

export default async function GamesPage() {
  const shell = await cachedShellData()
  const sortedGames = [...shell.games].sort((a, b) => {
    const ra = ORDER_IDX.get(a.slug.toLowerCase()) ?? 999
    const rb = ORDER_IDX.get(b.slug.toLowerCase()) ?? 999
    if (ra !== rb) return ra - rb
    return a.name.localeCompare(b.name)
  })
  const regionCount = new Set(
    sortedGames.map((g) => (g.regionFocus ?? '').trim()).filter(Boolean)
  ).size

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-5 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="[&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs items={[{ label: 'Games' }]} />
        </div>

        {/* MATTE EDITORIAL HERO */}
        <header className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0B10] p-5 text-white sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/60 to-transparent"
          />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                Competitive Titles Directory
              </p>
              <h1 className="mt-1.5 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
                All Games
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs text-[#9CA3AF] sm:text-sm">
                Explore dedicated hubs for rosters, tournaments, power rankings, transfers, and codex guides across every covered title.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-4 py-2.5">
                <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                  Active Titles
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-white tabular-nums sm:text-xl">
                  {sortedGames.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#15151A] px-4 py-2.5">
                <p className="font-mono text-[9px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                  Regions
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-[#C4B5FD] tabular-nums sm:text-xl">
                  {regionCount || 'Global'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {sortedGames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
            <Gamepad2 className="mx-auto h-9 w-9 text-[#9CA3AF]/50" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
              No active games yet
            </h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Esports titles will appear here once configured in the CMS.
            </p>
            <Link
              href="/codex"
              className="mt-5 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-white uppercase transition hover:border-white/30"
            >
              Browse Codex
            </Link>
          </div>
        ) : (
          <GamesDirectoryClient games={sortedGames} />
        )}
      </div>
    </div>
  )
}
