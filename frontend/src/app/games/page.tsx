import type { Metadata } from 'next'
import Link from 'next/link'
import { Gamepad2 } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { GameCard } from '@/components/home/GameCard'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Games',
  description: 'Browse all esports games covered by EsportsTalks.',
}

export default async function GamesPage() {
  const shell = await cachedShellData()

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Purple Esports World Map Montage.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Games' }]} />
      </div>

      {/* HERO HEADER */}
      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Competitive Titles
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              All Games
            </h1>
            <p className="mt-1.5 text-sm text-white/75">
              Browse players, teams, tournaments, power rankings, and game codex hubs by title.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
            <Gamepad2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{shell.games.length}</span>
            <span>{shell.games.length === 1 ? 'Title' : 'Titles'}</span>
          </div>
        </div>
      </header>

      {shell.games.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Gamepad2 className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No active games yet
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Esports titles will appear here once configured in the CMS.
          </p>
          <Link
            href="/glossary"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Browse Glossary
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {shell.games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  )
}
