import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  cachedTeamsList,
  cachedPlayersList,
  cachedTeamRankings,
  cachedTransfersList,
  cachedShellData,
  cachedOrgsList,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { WikiLayout } from '@/components/wiki/WikiLayout'
import { InShort } from '@/components/wiki/InShort'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { resolveTeamOrg } from '@/lib/profile-hrefs'

export default async function TeamProfileContent({
  gameSlug,
  slug,
}: {
  gameSlug: string
  slug: string
}) {
  const [teams, players, rankings, transfers, shell, orgs] = await Promise.all([
    cachedTeamsList(gameSlug),
    cachedPlayersList(gameSlug),
    cachedTeamRankings(gameSlug),
    cachedTransfersList(gameSlug),
    cachedShellData(),
    cachedOrgsList(),
  ])

  const team = teams.find((t) => t.slug === slug)
  if (!team) notFound()

  const { org: parentOrg, logoUrl } = resolveTeamOrg(team, orgs)

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const roster = players.filter((p) => p.currentTeamId === team.id)
  const rankRow = rankings.find((r) => r.teamId === team.id)
  const teamTransfers = transfers.filter(
    (tr) => tr.fromTeamName === team.name || tr.toTeamName === team.name
  )

  const toc = [
    { id: 'roster', label: 'Active roster' },
    { id: 'results', label: 'Recent results' },
    { id: 'transfers', label: 'Transfers' },
  ]

  const infobox = (
    <div className="et-card overflow-hidden">
      <div className="border-b border-[#E4DCF4] bg-[#F6F3FC] px-5 py-3">
        <h2 className="text-sm font-bold text-[#2A1556]">Quick facts</h2>
      </div>
      <div className="p-5">
        <Media
          src={logoUrl}
          alt={team.name}
          fallbackText={team.tag || team.name}
          className="aspect-square w-full border border-[#E4DCF4]"
          imgClassName="h-full w-full object-contain p-4"
          rounded="2xl"
        />
        <dl className="mt-5 divide-y divide-[#E4DCF4] text-sm">
          {parentOrg && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Organisation</dt>
              <dd className="text-right font-semibold">
                <Link
                  href={`/orgs/${parentOrg.slug}`}
                  className="text-[#5B2FA3] hover:underline"
                >
                  {parentOrg.name}
                </Link>
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Region</dt>
            <dd className="font-medium text-[#1E1633]">{team.region}</dd>
          </div>
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Power rating</dt>
            <dd className="font-bold tabular-nums text-[#2A1556]">
              {team.powerRating}
            </dd>
          </div>
          {rankRow && (
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-[#5F5875]">Current rank</dt>
              <dd className="font-bold tabular-nums text-[#5B2FA3]">
                #{rankRow.rank}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-3 py-2.5">
            <dt className="text-[#5F5875]">Status</dt>
            <dd>
              <StatusPill status={team.status} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: gameName, href: `/${gameSlug}` },
          { label: 'Teams', href: `/${gameSlug}/teams` },
          { label: team.name },
        ]}
      />

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
            {team.name}
          </h1>
          <StatusPill status={team.status} />
        </div>
        <p className="mt-1 text-sm text-[#5F5875]">
          {team.tag} · {team.region} · {gameName}
        </p>
      </header>

      <WikiLayout
        toc={toc}
        infobox={infobox}
        inShort={
          <InShort
            clauses={[
              `${team.name} (${team.tag}) is a ${gameName} team in ${team.region}.`,
              rankRow ? `Currently ranked #${rankRow.rank}.` : null,
              roster.length > 0 ? `${roster.length} active players on the roster.` : null,
            ]}
          />
        }
      >
        <section id="roster" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Active roster</h2>
          {roster.length === 0 ? (
            <EmptyState
              title="No active players listed"
              description="Players assigned to this team will appear here."
              actionLabel={`All ${gameName} players`}
              actionHref={`/${gameSlug}/players`}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {roster.map((p) => (
                <Link
                  key={p.id}
                  href={playerProfileHref(gameSlug, p.slug)}
                  className="et-card flex flex-col items-center p-4 text-center transition hover:border-[#5B2FA3]"
                >
                  <Media
                    src={p.photoUrl}
                    alt={p.ign}
                    fallbackText={p.ign}
                    className="h-16 w-16 border border-[#E4DCF4]"
                    rounded="full"
                  />
                  <p className="mt-2.5 truncate text-sm font-bold text-[#2A1556]">
                    {p.ign}
                  </p>
                  <p className="text-xs text-[#5F5875]">{p.role}</p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section id="results" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">Recent results</h2>
          <EmptyState
            title="Team tournament history coming soon"
            description="Individual tournament standings are available on each tournament page."
            actionLabel={`View ${gameName} tournaments`}
            actionHref={`/${gameSlug}/tournaments`}
          />
        </section>

        <section id="transfers" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl font-bold text-[#2A1556]">
            Transfers in / out
          </h2>
          {teamTransfers.length === 0 ? (
            <EmptyState
              title="No recent transfers"
              description="Roster moves involving this team will appear here."
              actionLabel="All transfers"
              actionHref={`/${gameSlug}/transfers`}
            />
          ) : (
            <div className="et-card divide-y divide-[#E4DCF4]">
              {teamTransfers.map((tr) => (
                <div
                  key={tr.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
                >
                  <div>
                    <Link
                      href={playerProfileHref(gameSlug, tr.playerSlug)}
                      className="font-bold text-[#2A1556] hover:text-[#5B2FA3]"
                    >
                      {tr.playerIgn}
                    </Link>
                    <p className="text-xs text-[#5F5875]">
                      {tr.fromTeamName ?? 'Free Agent'} →{' '}
                      {tr.toTeamName ?? 'Free Agent'} ·{' '}
                      {formatDateShort(tr.announcedAt)}
                    </p>
                  </div>
                  <StatusPill status={tr.credibility} />
                </div>
              ))}
            </div>
          )}
        </section>
      </WikiLayout>
    </div>
  )
}
