import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedPlayersList, cachedTeamsList, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Media } from '@/components/ui/Media'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'

export const revalidate = 60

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
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: gameName, href: `/${gameSlug}` },
          { label: 'Players' },
        ]}
      />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
          {gameName} Players
        </h1>
      </header>

      <form
        method="GET"
        action={`/${gameSlug}/players`}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
      >
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search players…"
          aria-label="Search players"
          className="h-11 w-full min-w-[180px] flex-1 rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633]"
        />
        <select
          name="role"
          defaultValue={role ?? ''}
          aria-label="Filter by role"
          className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] sm:w-auto"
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
          className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] sm:w-auto"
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
          className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-semibold text-white sm:w-auto"
        >
          Filter
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title="No players match this filter"
          description="Try clearing your filters."
          actionLabel="All players"
          actionHref={`/${gameSlug}/players`}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((p) => (
              <Link
                key={p.id}
                href={playerProfileHref(gameSlug, p.slug)}
                className="et-card group overflow-hidden text-center transition hover:-translate-y-0.5 hover:border-[#5B2FA3] hover:shadow-md"
              >
                <Media
                  src={p.photoUrl}
                  alt={p.ign}
                  fallbackText={p.ign}
                  className="aspect-square w-full border-b border-[#E4DCF4]"
                  imgClassName="h-full w-full object-cover object-top"
                  rounded="none"
                />
                <div className="p-4">
                  <h2 className="line-clamp-1 font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                    {p.ign}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs text-[#5F5875]">
                    {[p.teamName ?? 'Free Agent', p.role].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath={`/${gameSlug}/players`}
            searchParams={{ q, role, team }}
          />
        </>
      )}
    </div>
  )
}
