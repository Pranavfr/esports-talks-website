import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { ArrowUpRight, GitCompare, Shield, Swords, Trophy } from 'lucide-react'
import { cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { getGameCardTheme } from '@/lib/game-theme'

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
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="[&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs items={[{ label: 'Compare Pros' }]} />
        </div>

        {/* HERO */}
        <header className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0B10] p-6 text-white sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C4B5FD]/60 to-transparent"
          />
          <div className="relative max-w-3xl">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              Head-to-Head Player Lab
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
              Compare Pros
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
              Pick a game below to visually compare two pro players side by side — complete with head-to-head stat bars, tournament honours, and achievements tailored to each title.
            </p>
          </div>

          <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-black text-white uppercase">
                <Swords className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
                Battle Royale &amp; Shooters
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                Eliminations, finishes per match, damage, tournament titles, and individual awards.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-black text-white uppercase">
                <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                MOBA Titles
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                MVPs, MVP rate, tournament titles, podium finishes, and playmaking assists.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#14141B] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-black text-white uppercase">
                <Shield className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Fighting, Sports &amp; Strategy
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                Championship wins, top-3 finishes, average placement, and career prize share.
              </p>
            </div>
          </div>
        </header>

        {/* GAME PICKER GRID WITH BANNERS */}
        <section aria-label="Select a game to compare players" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-black text-white uppercase sm:text-2xl">
                Select a Game
              </h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF] sm:text-sm">
                Choose any title below to search and compare its players visually.
              </p>
            </div>
            <span className="rounded-lg border border-white/[0.09] bg-[#14141B] px-3 py-1 font-mono text-[10px] font-bold text-[#C4B5FD] uppercase">
              {games.length} Titles
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {games.map((g) => {
              const theme = getGameCardTheme(g.slug)
              return (
                <Link
                  key={g.id}
                  href={`/${g.slug}/compare`}
                  className={`group relative flex min-h-[156px] flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] bg-[#101014] p-4 text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.24] sm:p-5 ${theme.topRailClass}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={theme.backdrop}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-50"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/75 to-[#09090D]/35"
                  />
                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14">
                      {g.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={g.logoUrl}
                          alt={g.name}
                          className="h-full w-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
                        />
                      ) : (
                        <span className={`font-mono text-xs font-black uppercase ${theme.textClass}`}>
                          {(g.shortName || g.name).slice(0, 3)}
                        </span>
                      )}
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="relative z-10 mt-5 min-w-0">
                    <p className={`font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                      {g.shortName || g.slug}
                    </p>
                    <p className="truncate font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                      {g.name}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
