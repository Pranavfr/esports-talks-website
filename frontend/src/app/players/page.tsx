import type { Metadata } from 'next'
import Link from 'next/link'
import { Crosshair, Globe2, Shield, Trophy, Users } from 'lucide-react'
import { cachedOrgsList, cachedPlayersList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { PlayerSearchBar } from '@/components/players/PlayerSearchBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { playerProfileHref, isNonElimGame } from '@/lib/player-profile'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Players',
  description: 'Directory of esports players across all supported games.',
}

export default async function GlobalPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; game?: string; page?: string }>
}) {
  const { q, game, page } = await searchParams
  const [players, shell, orgs] = await Promise.all([
    cachedPlayersList(game || undefined),
    cachedShellData(),
    cachedOrgsList(),
  ])

  const gameBySlug = new Map(shell.games.map((g) => [g.slug.toLowerCase(), g]))
  const orgByName = new Map(orgs.map((o) => [o.name.trim().toLowerCase(), o]))
  const orgByTag = new Map(orgs.map((o) => [o.shortCode.trim().toLowerCase(), o]))

  const query = (q ?? '').trim().toLowerCase()
  const filtered = players.filter((p) => {
    if (!query) return true
    return (
      p.ign.toLowerCase().includes(query) ||
      (p.realName ?? '').toLowerCase().includes(query) ||
      (p.teamName ?? '').toLowerCase().includes(query)
    )
  })

  const quickGames = shell.games.slice(0, 8)
  const { items, currentPage, totalPages } = paginate(filtered, page)

  const searchItems = players.map((p) => ({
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
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Purple Esports Gamer Silhouette.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Players' }]} />
      </div>

      {/* HERO & SEARCH */}
      <header className="relative z-20 mb-7 rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
        >
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Players
            </h1>
            <p className="mt-1 text-sm text-white/75">
              Verified competitive athletes, active rosters, stats, and sensitivity setups.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
            <Users className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{filtered.length}</span>
            <span>{filtered.length === 1 ? 'Player' : 'Players'}</span>
          </div>
        </div>

        <form
          method="GET"
          action="/players"
          className="relative mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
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
            className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none sm:col-span-4"
          >
            <option value="">All games</option>
            {shell.games.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.shortName || g.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-bold text-white transition hover:bg-[#6E3BC2] sm:col-span-2"
          >
            Search
          </button>
        </form>

        {/* Quick Game Pills */}
        {quickGames.length > 0 && (
          <div className="no-scrollbar -mx-1 mt-4 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <Link
              href={q ? `/players?q=${encodeURIComponent(q)}` : '/players'}
              className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition ${
                !game
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                  : 'border-white/12 bg-white/[0.04] text-white/70 hover:border-white/30 hover:text-white'
              }`}
            >
              ALL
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
                  className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                      : 'border-white/12 bg-white/[0.04] text-white/70 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {g.shortName || g.slug}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Users className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No players found
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try another IGN, real name, or clear your game filter.
          </p>
          <Link
            href="/players"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <>
          {/* Pro Athlete Cards Grid */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => {
              const gameObj = gameBySlug.get(p.gameSlug.toLowerCase())
              const orgObj =
                (p.teamName ? orgByName.get(p.teamName.trim().toLowerCase()) : undefined) ??
                (p.teamTag ? orgByTag.get(p.teamTag.trim().toLowerCase()) : undefined)
              const isNonElim = isNonElimGame(p.gameSlug)

              return (
                <Link
                  key={p.id}
                  href={playerProfileHref(p.gameSlug, p.slug)}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#8E5CF6]/75 hover:bg-[#120926]/90"
                >
                  {/* Studio Portrait Stage */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#120926]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(142,92,246,0.28),transparent_70%)] opacity-80 transition-opacity group-hover:opacity-100"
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
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0814] via-transparent to-transparent"
                    />

                    {/* Top-left Game Logo + Tag */}
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/65 px-2 py-1 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase backdrop-blur-xs">
                      {gameObj?.logoUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={gameObj.logoUrl}
                          alt={gameObj.shortName || p.gameSlug}
                          className="h-3.5 w-3.5 rounded-xs object-contain"
                        />
                      )}
                      <span>{gameObj?.shortName || p.gameSlug}</span>
                    </span>

                    {/* Top-right Role Badge */}
                    {p.role && (
                      <span className="absolute top-2.5 right-2.5 hidden rounded-md border border-[#8E5CF6]/50 bg-[#5B2FA3]/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white uppercase backdrop-blur-xs sm:inline-block">
                        {p.role}
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                    <div>
                      <h2 className="line-clamp-1 font-heading text-base font-extrabold text-white transition-colors group-hover:text-[#C4A8FF] sm:text-lg">
                        {p.ign}
                      </h2>

                      {p.realName && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-white/55 sm:text-xs">
                          {p.realName}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1 text-[11px] font-semibold text-white/85">
                          {(p.orgLogoUrl ?? orgObj?.logoUrl) ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={(p.orgLogoUrl ?? orgObj?.logoUrl)!}
                              alt={p.orgName ?? orgObj?.name ?? p.teamName ?? 'Organization'}
                              className="h-4 w-4 shrink-0 rounded-xs object-contain"
                            />
                          ) : (
                            <Shield className="h-3.5 w-3.5 shrink-0 text-[#C4A8FF]" aria-hidden="true" />
                          )}
                          <span className="truncate">
                            {p.orgName ?? orgObj?.name ?? p.teamName ?? 'Free Agent'}
                          </span>
                        </span>
                        <StatusPill status={p.status} />
                      </div>
                    </div>

                    {/* Bottom Stats Strip (Genre-Aware) */}
                    <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                      {isNonElim ? (
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1.5 text-center">
                          <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold tracking-wider text-white/50 uppercase">
                            <Globe2 className="h-2.5 w-2.5 text-[#C4A8FF]" aria-hidden="true" />
                            <span>Country</span>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-white sm:text-sm">
                            {p.nationality || 'Global'}
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1.5 text-center">
                          <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold tracking-wider text-white/50 uppercase">
                            <Crosshair className="h-2.5 w-2.5 text-[#C4A8FF]" aria-hidden="true" />
                            <span>Elims</span>
                          </div>
                          <p className="mt-0.5 font-mono text-xs font-extrabold tabular-nums text-white sm:text-sm">
                            {p.totalElims.toLocaleString()}
                          </p>
                        </div>
                      )}

                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1.5 text-center">
                        <div className="flex items-center justify-center gap-1 font-mono text-[9px] font-bold tracking-wider text-white/50 uppercase">
                          <Trophy className="h-2.5 w-2.5 text-amber-300" aria-hidden="true" />
                          <span>Matches</span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs font-extrabold tabular-nums text-white sm:text-sm">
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
  )
}
