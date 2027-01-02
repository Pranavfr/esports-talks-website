import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowUpRight, GitCompare, Shield, Swords, Trophy } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Compare Pros',
  description: 'Head-to-head player comparison lab. Choose a game to compare pro players using stats tailored to that title.',
  path: '/compare',
})

export default async function CompareLandingPage() {
  const shell = await cachedShellData()
  const games = shell.games

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Purple Esports Arena Showdown.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Compare Pros' }]} />
      </div>

      {/* HERO */}
      <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            <GitCompare className="h-3 w-3" aria-hidden="true" />
            Head-to-Head Player Lab
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Compare Pros
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
            Pick a game below to compare two pro players side by side. Every title is evaluated using metrics built for how that game is actually played.
          </p>
        </div>

        <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Swords className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              Battle Royale &amp; Shooters
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              Eliminations, finishes per match, damage, matches played, and lobby placements.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
              MOBA Titles
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              MVPs, MVP rate, tournament titles, podium finishes, and playmaking assists.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4">
            <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
              <Shield className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Fighting, Sports &amp; Strategy
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              Championship wins, top-3 finishes, average placement, and career prize share.
            </p>
          </div>
        </div>
      </header>

      {/* GAME PICKER GRID */}
      <section aria-label="Select a game to compare players" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
              Select a Game
            </h2>
            <p className="mt-0.5 text-xs text-white/65 sm:text-sm">
              Choose any title below to search and compare its players.
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.05] px-3 py-1 font-mono text-[11px] font-bold text-[#C4A8FF]">
            {games.length} Titles
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {games.map((g) => (
            <Link
              key={g.id}
              href={`/${g.slug}/compare`}
              className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white shadow-lg transition hover:-translate-y-0.5 hover:border-[#8E5CF6] hover:bg-[#15151A] sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-transparent p-1.5 shadow-md sm:h-14 sm:w-14">
                  {g.logoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={g.logoUrl}
                      alt={g.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="font-mono text-xs font-extrabold text-[#C4B5FD]">
                      {(g.shortName || g.name).slice(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-white/35 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C4A8FF]"
                  aria-hidden="true"
                />
              </div>

              <div className="mt-3 min-w-0">
                <p className="truncate font-heading text-sm font-extrabold text-white sm:text-base">
                  {g.shortName || g.name}
                </p>
                <p className="truncate text-[11px] text-white/60 sm:text-xs">
                  {g.name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
