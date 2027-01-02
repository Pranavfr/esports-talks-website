import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Crosshair, Globe2, Shield, Trophy, Users } from 'lucide-react'
import { cachedPublicPlayersPage, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PlayerSearchBar } from '@/components/players/PlayerSearchBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Pagination } from '@/components/ui/Pagination'
import { getGameCardTheme } from '@/lib/game-theme'
import { playerProfileHref, isNonElimGame } from '@/lib/player-profile'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Players',
  description: 'Directory of esports players across all supported games.',
  path: '/players',
})

const TOP_SLUGS = ['bgmi', 'valorant', 'cs2', 'lol', 'dota2', 'free-fire', 'pubgm', 'mlbb']
const TOP_IDX = new Map(TOP_SLUGS.map((s, i) => [s, i]))

export default async function GlobalPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; game?: string; page?: string }>
}) {
  const { q, game, page } = await searchParams
  const pageNum = Math.max(1, Number.parseInt(page ?? '1', 10) || 1)
  const [{ items, totalCount, page: currentPage, totalPages }, shell] = await Promise.all([
    cachedPublicPlayersPage({
      gameSlug: game || undefined,
      q: q || undefined,
      page: pageNum,
      pageSize: 24,
    }),
    cachedShellData(),
  ])

  const gameBySlug = new Map(shell.games.map((g) => [g.slug.toLowerCase(), g]))
  const orderedGames = [...shell.games].sort(
    (a, b) => (TOP_IDX.get(a.slug) ?? 999) - (TOP_IDX.get(b.slug) ?? 999)
  )
  const quickGames = orderedGames.slice(0, 8)

  const searchItems = items.slice(0, 8).map((p) => ({
    id: p.id,
    slug: p.slug,
    gameSlug: p.gameSlug,
    ign: p.ign,
    realName: p.realName,
    teamName: p.teamName,
    role: p.role,
    photoUrl: p.photoUrl,
  }))

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="mb-3 [&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs items={[{ label: 'Players' }]} />
        </div>

        {/* MATTE EDITORIAL HERO & COMPACT SEARCH */}
        <header className="relative z-20 mb-6 overflow-visible rounded-2xl border border-white/[0.08] bg-[#0B0B10] p-4 text-white sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Global Pro Index
              </p>
              <h1 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
                Players
              </h1>
              <p className="mt-1 text-xs text-[#9CA3AF] sm:text-sm">
                Verified competitive athletes, active rosters, stats, and sensitivity setups.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 py-2 font-mono text-xs font-bold text-white uppercase tabular-nums">
              <Users className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
              <span>{totalCount.toLocaleString()}</span>
              <span className="text-[#9CA3AF]">{totalCount === 1 ? 'Player' : 'Players'}</span>
            </div>
          </div>

          <form
            method="GET"
            action="/players"
            className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <PlayerSearchBar
              players={searchItems}
              initialQuery={q ?? ''}
              game={game ?? ''}
            />
            <select
              name="game"
              defaultValue={game ?? ''}
              aria-label="Filter by game"
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] px-3.5 font-mono text-xs font-bold text-white uppercase focus:border-[#C4B5FD]/60 focus:outline-none sm:col-span-4"
            >
              <option value="" className="bg-[#111115] text-white">
                All Games ({shell.games.length})
              </option>
              {orderedGames.map((g) => (
                <option key={g.id} value={g.slug} className="bg-[#111115] text-white">
                  {g.shortName || g.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-10 w-full rounded-xl bg-white px-5 font-mono text-xs font-black tracking-wider text-[#07060B] uppercase transition hover:bg-zinc-200 sm:col-span-2"
            >
              Search
            </button>
          </form>

          {/* Compact Top Game Shortcuts */}
          {quickGames.length > 0 && (
            <div className="no-scrollbar mt-3.5 flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.07] pt-3.5 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <Link
                href={q ? `/players?q=${encodeURIComponent(q)}` : '/players'}
                className={`inline-flex shrink-0 items-center rounded-lg border px-3 py-1 font-mono text-[10px] font-bold uppercase transition ${
                  !game
                    ? 'border-white/30 bg-white text-[#07060B]'
                    : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
                }`}
              >
                All
              </Link>
              {quickGames.map((g) => {
                const active = game?.toLowerCase() === g.slug.toLowerCase()
                const qs = new URLSearchParams()
                if (q) qs.set('q', q)
                qs.set('game', g.slug)
                return (
                  <Link
                    key={g.id}
                    href={`/players?${qs.toString()}`}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-[10px] font-bold uppercase transition ${
                      active
                        ? 'border-white/30 bg-white text-[#07060B]'
                        : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF] hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {g.logoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={g.logoUrl} alt="" className="h-3 w-3 object-contain" />
                    )}
                    {g.shortName || g.slug}
                  </Link>
                )
              })}
            </div>
          )}
        </header>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
            <Users className="mx-auto h-9 w-9 text-[#9CA3AF]/50" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
              No players found
            </h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Try another IGN, real name, or clear your game filter.
            </p>
            <Link
              href="/players"
              className="mt-5 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-white uppercase transition hover:border-white/[0.25]"
            >
              Clear Filters
            </Link>
          </div>
        ) : (
          <>
            {/* Matte Pro Athlete Cards Grid */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {items.map((p) => {
                const gameObj = gameBySlug.get(p.gameSlug.toLowerCase())
                const theme = getGameCardTheme(p.gameSlug)
                const isNonElim = isNonElimGame(p.gameSlug)

                return (
                  <Link
                    key={p.id}
                    href={playerProfileHref(p.gameSlug, p.slug)}
                    className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A] ${theme.topRailClass}`}
                  >
                    {/* Clean Portrait Stage (no bulky boxes covering head) */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-40"
                        style={{
                          background: `radial-gradient(circle at 50% 30%, ${theme.washRgba}, transparent 72%)`,
                        }}
                      />
                      <Media
                        src={p.photoUrl}
                        alt={p.ign}
                        fallbackText={p.ign}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        rounded="none"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111115] via-transparent to-transparent"
                      />
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className={`inline-flex items-center gap-1 font-mono text-[9px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                            {gameObj?.logoUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={gameObj.logoUrl}
                                alt={gameObj.shortName || p.gameSlug}
                                className="h-3 w-3 shrink-0 object-contain"
                              />
                            )}
                            {gameObj?.shortName || p.gameSlug}
                          </span>
                          {p.role && (
                            <span className="truncate font-mono text-[9px] font-semibold text-[#9CA3AF] uppercase">
                              {p.role}
                            </span>
                          )}
                        </div>

                        <h2 className="mt-1.5 truncate font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-[#C4B5FD] sm:text-base">
                          {p.ign}
                        </h2>

                        {p.realName && (
                          <p className="truncate text-[11px] text-[#9CA3AF]">
                            {p.realName}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-lg border border-white/[0.08] bg-[#0B0B10] px-2 py-1 text-[10px] font-bold text-zinc-200">
                            {p.orgLogoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={p.orgLogoUrl}
                                alt={p.orgName ?? p.teamName ?? 'Organization'}
                                className="h-3.5 w-3.5 shrink-0 object-contain"
                              />
                            ) : (
                              <Shield className={`h-3 w-3 shrink-0 ${theme.textClass}`} aria-hidden="true" />
                            )}
                            <span className="truncate">
                              {p.orgName ?? p.teamName ?? 'Free Agent'}
                            </span>
                          </span>
                          <StatusPill status={p.status} />
                        </div>
                      </div>

                      {/* Bottom Stats Strip */}
                      <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-white/[0.06] pt-2.5">
                        {isNonElim ? (
                          <div className="rounded-lg bg-[#0B0B10] px-2 py-1.5 text-center">
                            <p className="flex items-center justify-center gap-1 font-mono text-[8px] font-bold text-[#9CA3AF] uppercase">
                              <Globe2 className={`h-2.5 w-2.5 ${theme.textClass}`} aria-hidden="true" />
                              Region
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[11px] font-black text-white">
                              {p.nationality || 'Global'}
                            </p>
                          </div>
                        ) : (
                          <div className="rounded-lg bg-[#0B0B10] px-2 py-1.5 text-center">
                            <p className="flex items-center justify-center gap-1 font-mono text-[8px] font-bold text-[#9CA3AF] uppercase">
                              <Crosshair className={`h-2.5 w-2.5 ${theme.textClass}`} aria-hidden="true" />
                              Elims
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] font-black text-white tabular-nums">
                              {p.totalElims.toLocaleString()}
                            </p>
                          </div>
                        )}
                        <div className="rounded-lg bg-[#0B0B10] px-2 py-1.5 text-center">
                          <p className="flex items-center justify-center gap-1 font-mono text-[8px] font-bold text-[#9CA3AF] uppercase">
                            <Trophy className="h-2.5 w-2.5 text-amber-300" aria-hidden="true" />
                            Matches
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-black text-white tabular-nums">
                            {p.matchesPlayed.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>

            <div className="mt-6">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                basePath="/players"
                searchParams={{ q, game }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
