import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedTeamsList, cachedShellData, cachedOrgsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { resolveTeamOrg, teamProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Teams`,
    description: `Active and historic ${game.toUpperCase()} esports teams.`,
  }
}

export default async function GameTeamsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ q?: string; region?: string; page?: string }>
}) {
  const { game: gameSlug } = await params
  const { q, region, page } = await searchParams
  const [teams, shell, orgs] = await Promise.all([
    cachedTeamsList(gameSlug),
    cachedShellData(),
    cachedOrgsList(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const regions = Array.from(new Set(teams.map((t) => t.region).filter(Boolean)))
  const query = (q ?? '').trim().toLowerCase()

  const filtered = teams.filter((t) => {
    if (region && t.region !== region) return false
    if (
      query &&
      !t.name.toLowerCase().includes(query) &&
      !t.tag.toLowerCase().includes(query)
    ) {
      return false
    }
    return true
  })

  const { items, currentPage, totalPages } = paginate(filtered, page)

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Teams' },
          ]}
        />
      </div>

      <header className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          {gameName} Teams
        </h1>
      </header>

      <form
        method="GET"
        action={`/${gameSlug}/teams`}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
      >
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search teams…"
          aria-label="Search teams"
          className="h-11 w-full min-w-[200px] flex-1 rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633]"
        />
        <select
          name="region"
          defaultValue={region ?? ''}
          aria-label="Filter by region"
          className="h-11 w-full rounded-xl border border-[#E4DCF4] bg-white px-4 text-sm text-[#1E1633] sm:w-auto"
        >
          <option value="">All regions</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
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
          title="No teams found"
          description="Try clearing your search or region filter."
          actionLabel="All teams"
          actionHref={`/${gameSlug}/teams`}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((team) => {
              const { logoUrl } = resolveTeamOrg(team, orgs)
              return (
                <Link
                  key={team.id}
                  href={teamProfileHref(gameSlug, team.slug)}
                  className="et-card p-5 transition hover:border-[#5B2FA3]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Media
                      src={logoUrl}
                      alt={team.name}
                      fallbackText={team.tag || team.name}
                      className="h-16 w-16 shrink-0 border border-[#E4DCF4]"
                      imgClassName="h-full w-full object-contain p-1.5"
                      rounded="xl"
                    />
                    <StatusPill status={team.status} />
                  </div>
                  <h2 className="mt-3 font-heading text-base font-bold text-[#2A1556]">
                    {team.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#5F5875]">
                    {team.tag} · {team.region}
                  </p>
                </Link>
              )
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            basePath={`/${gameSlug}/teams`}
            searchParams={{ q, region }}
          />
        </>
      )}
    </div>
  )
}
