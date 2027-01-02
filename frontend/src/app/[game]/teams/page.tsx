import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { Search, Shield } from 'lucide-react'
import { cachedTeamsList, cachedShellData, cachedOrgsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { Pagination } from '@/components/ui/Pagination'
import { paginate } from '@/lib/format'
import { resolveTeamOrg, teamProfileHref } from '@/lib/profile-hrefs'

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
    title: `${game.toUpperCase()} Teams`,
    description: `Active and historic ${game.toUpperCase()} esports teams.`,
    path: `/${game}/teams`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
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
    <div className="relative z-0 mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Teams' },
          ]}
        />
      </div>

      {/* HERO & FILTERS */}
      <header className="mb-6 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              {gameName} Competitive Division
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {gameName} Teams
            </h1>
            <p className="mt-1 text-sm text-white/70">
              Active squads, regional tags, and verified organization rosters.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-white/90">
            <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            <span className="tabular-nums">{filtered.length}</span>
            <span>{filtered.length === 1 ? 'Team' : 'Teams'}</span>
          </div>
        </div>

        <form
          method="GET"
          action={`/${gameSlug}/teams`}
          className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search team name or tag…"
              aria-label="Search teams"
              className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#15151A] pr-4 pl-10 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>

          <select
            name="region"
            defaultValue={region ?? ''}
            aria-label="Filter by region"
            className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#15151A] px-3.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none sm:col-span-4"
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
            className="h-11 w-full rounded-xl bg-[#5B2FA3] px-5 text-sm font-bold text-white transition hover:bg-[#6E3BC2] sm:col-span-2"
          >
            Filter
          </button>
        </form>
      </header>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-10 text-center text-white">
          <Shield className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-white">
            No teams found
          </h2>
          <p className="mt-1 text-sm text-white/65">
            Try clearing your search or region filter.
          </p>
          <Link
            href={`/${gameSlug}/teams`}
            className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
          >
            All teams
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((team) => {
              const { logoUrl } = resolveTeamOrg(team, orgs)
              return (
                <Link
                  key={team.id}
                  href={teamProfileHref(gameSlug, team.slug)}
                  className="group rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:-translate-y-1 hover:border-[#C4B5FD]/30 hover:bg-[#15151A]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#120926] p-2">
                      <Media
                        src={logoUrl}
                        alt={team.name}
                        fallbackText={team.tag || team.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-contain"
                        rounded="none"
                      />
                    </div>
                    <StatusPill status={team.status} />
                  </div>
                  <h2 className="mt-4 line-clamp-1 font-heading text-base font-bold text-white group-hover:text-[#C4A8FF]">
                    {team.name}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-white/60">
                    {team.tag} · {team.region}
                  </p>
                </Link>
              )
            })}
          </div>

          <div className="mt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              basePath={`/${gameSlug}/teams`}
              searchParams={{ q, region }}
            />
          </div>
        </>
      )}
    </div>
  )
}
