import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import { cachedPlayersList, cachedTeamsList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Media } from '@/components/ui/Media'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  return buildPageMetadata({
    title: `${game.toUpperCase()} Players`,
    description: `Pro players, roles, and sensitivity settings for ${game.toUpperCase()}.`,
    path: `/${game}/players`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

export default async function GamePlayersPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ q?: string; role?: string; team?: string; page?: string }>
}) {
  const { game: gameSlug } = await params
  const { q, role, team, page } = await searchParams
  const [players, teams, shell] = await Promise.all([
    cachedPlayersList(gameSlug),
    cachedTeamsList(gameSlug),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const theme = getGameCardTheme(gameSlug)
  const roles = Array.from(new Set(players.map((p) => p.role).filter(Boolean)))
  const query = (q ?? '').trim().toLowerCase()

  const filtered = players.filter((p) => {
    if (role && p.role !== role) return false
    if (team && p.currentTeamId !== team) return false
    if (
      query &&
      !p.ign.toLowerCase().includes(query) &&
      !(p.realName ?? '').toLowerCase().includes(query)
    ) {
      return false
    }
    return true
  })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="mb-3 [&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs
            items={[
              { label: gameName, href: `/${gameSlug}` },
              { label: 'Players' },
            ]}
          />
        </div>

        {/* GAME-THEMED MATTE HERO HEADER */}
        <header
          className={`mb-6 overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#0B0B10] ${theme.topRailClass}`}
        >
          <div className="relative overflow-hidden border-b border-white/[0.08] p-5 sm:p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={theme.backdrop}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-30"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(105deg, rgba(11,11,16,0.96) 0%, rgba(11,11,16,0.82) 55%, ${theme.washRgba} 100%)`,
              }}
            />
            <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className={`flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                  {gameObj?.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={gameObj.logoUrl} alt="" className="h-3.5 w-3.5 object-contain" />
                  )}
                  {gameName} Pro Index
                </p>
                <h1 className="mt-1 font-heading text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
                  {gameName} Players
                </h1>
                <p className="mt-1 text-xs text-[#9CA3AF] sm:text-sm">
                  Verified competitive rosters, player roles, and career profiles.
                </p>
              </div>
              <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/[0.1] bg-[#15151A]/90 px-3.5 py-2 font-mono text-xs font-bold text-white uppercase tabular-nums">
                <Users className={`h-4 w-4 ${theme.textClass}`} aria-hidden="true" />
                <span>{filtered.length.toLocaleString()}</span>
                <span className="text-[#9CA3AF]">{filtered.length === 1 ? 'Player' : 'Players'}</span>
              </div>
            </div>
          </div>

          <form
            method="GET"
            action={`/${gameSlug}/players`}
            className="grid grid-cols-1 gap-2.5 bg-[#111115] p-4 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="relative sm:col-span-2 lg:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                defaultValue={q ?? ''}
                placeholder="Search IGN or real name…"
                aria-label="Search players"
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] pr-4 pl-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#C4B5FD]/60 focus:outline-none"
              />
            </div>

            <select
              name="role"
              defaultValue={role ?? ''}
              aria-label="Filter by role"
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] px-3.5 font-mono text-xs font-bold text-white uppercase focus:border-[#C4B5FD]/60 focus:outline-none lg:col-span-3"
            >
              <option value="" className="bg-[#111115] text-white">All Roles</option>
              {roles.map((r) => (
                <option key={r} value={r} className="bg-[#111115] text-white">
                  {r}
                </option>
              ))}
            </select>

            <select
              name="team"
              defaultValue={team ?? ''}
              aria-label="Filter by team"
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#15151A] px-3.5 font-mono text-xs font-bold text-white uppercase focus:border-[#C4B5FD]/60 focus:outline-none lg:col-span-2"
            >
              <option value="" className="bg-[#111115] text-white">All Teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#111115] text-white">
                  {t.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="h-10 w-full rounded-xl bg-white px-5 font-mono text-xs font-black tracking-wider text-[#07060B] uppercase transition hover:bg-zinc-200 lg:col-span-2"
            >
              Apply
            </button>
          </form>
        </header>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] p-10 text-center text-white">
            <Users className="mx-auto h-9 w-9 text-[#9CA3AF]/50" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-black text-white uppercase">
              No players match this filter
            </h2>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Try clearing your search query or switching role and team filters.
            </p>
            <Link
              href={`/${gameSlug}/players`}
              className="mt-5 inline-flex items-center rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2.5 font-mono text-xs font-bold text-white uppercase transition hover:border-white/[0.25]"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {items.map((p) => (
                <Link
                  key={p.id}
                  href={playerProfileHref(gameSlug, p.slug)}
                  className={`group overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A] ${theme.topRailClass}`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
                    <Media
                      src={p.photoUrl}
                      alt={p.ign}
                      fallbackText={p.ign}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111115] via-transparent to-transparent"
                    />
                  </div>
                  <div className="p-3.5">
                    {p.role && (
                      <p className={`font-mono text-[9px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                        {p.role}
                      </p>
                    )}
                    <h2 className="mt-0.5 truncate font-heading text-sm font-black text-white uppercase group-hover:text-[#C4B5FD] sm:text-base">
                      {p.ign}
                    </h2>
                    <p className="mt-1 truncate font-mono text-[10px] font-semibold text-[#9CA3AF]">
                      {p.teamName ?? 'Free Agent'}
                    </p>
                    {p.realName && (
                      <p className="mt-0.5 truncate text-[10px] text-[#71717A]">
                        {p.realName}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-6">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                basePath={`/${gameSlug}/players`}
                searchParams={{ q, role, team }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
