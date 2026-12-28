import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import { cachedPlayersList, cachedTeamsList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Players`,
    description: `Pro players, roles, and sensitivity settings for ${game.toUpperCase()}.`,
  }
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
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/card-pro-index.jpg" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Players' },
          ]}
        />
      </div>

      {/* HERO HEADER */}
      <header className="mb-6 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              {gameName} Pro Index
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {gameName} Players
            </h1>
            <p className="mt-1.5 text-sm text-white/70">
              Verified competitive rosters, player roles, and career profiles.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/85">
            <Users className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{filtered.length}</span>
            <span>{filtered.length === 1 ? 'Player' : 'Players'}</span>
          </div>
        </div>

        {/* SEARCH & FILTERS */}
        <form
          method="GET"
          action={`/${gameSlug}/players`}
          className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12"
        >
          <div className="relative sm:col-span-2 lg:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search IGN or real name…"
              aria-label="Search players"
              className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/80 pr-4 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>

          <select
            name="role"
            defaultValue={role ?? ''}
            aria-label="Filter by role"
            className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/80 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none lg:col-span-3"
          >
            <option value="">All roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            name="team"
            defaultValue={team ?? ''}
            aria-label="Filter by team"
            className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/80 px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none lg:col-span-2"
          >
            <option value="">All teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-bold text-white transition hover:bg-[#6E3BC2] lg:col-span-2"
          >
            Apply
          </button>
        </form>
      </header>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
          <Users className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No players match this filter
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try clearing your search query or switching role and team filters.
          </p>
          <Link
            href={`/${gameSlug}/players`}
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            Reset filters
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => (
              <Link
                key={p.id}
                href={playerProfileHref(gameSlug, p.slug)}
                className="group overflow-hidden rounded-2xl border border-white/12 bg-[#0B0814]/70 text-white backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/85"
              >
                <div className="relative aspect-square w-full overflow-hidden border-b border-white/10 bg-[#120926]">
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    fallbackText={p.ign}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                    rounded="none"
                  />
                  {p.role && (
                    <span className="absolute right-2.5 bottom-2.5 rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase backdrop-blur-md">
                      {p.role}
                    </span>
                  )}
                </div>
                <div className="p-3.5 sm:p-4">
                  <h2 className="line-clamp-1 font-heading text-base font-bold text-white group-hover:text-[#C4A8FF]">
                    {p.ign}
                  </h2>
                  <p className="mt-1 line-clamp-1 text-xs text-white/65">
                    {p.teamName ?? 'Free Agent'}
                  </p>
                  {p.realName && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-white/45">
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
  )
}
