import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowRight,
  ArrowLeftRight,
  Building2,
  Shield,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import {
  cachedTeamsList,
  cachedPlayersList,
  cachedTeamRankings,
  cachedTransfersList,
  cachedShellData,
  cachedOrgsList,
  cachedEntityCredits,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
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

  const credits = await cachedEntityCredits('team', team.id)

  const { org: parentOrg, logoUrl } = resolveTeamOrg(team, orgs)

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const roster = players.filter((p) => p.currentTeamId === team.id)
  const rankRow = rankings.find((r) => r.teamId === team.id)
  const teamTransfers = transfers.filter(
    (tr) => tr.fromTeamName === team.name || tr.toTeamName === team.name
  )

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Teams and Organizations Banner.jpg" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Teams', href: `/${gameSlug}/teams` },
            { label: team.name },
          ]}
        />
      </div>

      {credits.length > 0 && (
        <div className="mb-4">
          <CreditsBar credits={credits} />
        </div>
      )}

      {/* HERO DOSSIER */}
      <section
        aria-label="Team dossier"
        className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Identity */}
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926] p-3 shadow-xl sm:h-32 sm:w-32">
              <Media
                src={logoUrl}
                alt={team.name}
                fallbackText={team.tag || team.name}
                priority
                className="h-full w-full"
                imgClassName="h-full w-full object-contain"
                rounded="none"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                  {gameName}
                </span>
                <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                  {team.tag}
                </span>
                <StatusPill status={team.status} />
              </div>

              <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {team.name}
              </h1>

              <p className="mt-1.5 text-sm text-white/75">
                {team.region} · {gameName} Division
              </p>

              {parentOrg && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <Link
                    href={`/orgs/${parentOrg.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#8E5CF6]/45 bg-[#5B2FA3]/25 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3]/45"
                  >
                    <Building2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                    <span>{parentOrg.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Right KPI Tiles */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[360px] lg:shrink-0">
            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-center">
              <Zap className="mx-auto h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Power
              </p>
              <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {team.powerRating}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-center">
              <Trophy className="mx-auto h-4 w-4 text-amber-300" aria-hidden="true" />
              <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Rank
              </p>
              <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {rankRow ? `#${rankRow.rank}` : '—'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-center">
              <Users className="mx-auto h-4 w-4 text-emerald-300" aria-hidden="true" />
              <p className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Roster
              </p>
              <p className="mt-0.5 font-heading text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                {roster.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN GRID */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Roster + Transfers + Results */}
        <div className="space-y-6 lg:col-span-8">
          {/* Active Roster */}
          <section
            id="roster"
            className="scroll-mt-24 rounded-3xl border border-white/15 bg-[#0B0814]/65 p-5 text-white backdrop-blur-xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
                  Squad Lineup
                </p>
                <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
                  Active Roster
                </h2>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs font-bold text-white/80">
                {roster.length} {roster.length === 1 ? 'Player' : 'Players'}
              </span>
            </div>

            {roster.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
                <Users className="mx-auto h-8 w-8 text-white/35" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-white">
                  No active players listed
                </p>
                <p className="mt-1 text-xs text-white/60">
                  Players assigned to {team.name} will appear here automatically.
                </p>
                <Link
                  href={`/${gameSlug}/players`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
                >
                  Browse {gameName} players
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {roster.map((p) => (
                  <Link
                    key={p.id}
                    href={playerProfileHref(gameSlug, p.slug)}
                    className="group flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 transition hover:-translate-y-0.5 hover:border-[#8E5CF6]/60 hover:bg-white/[0.08]"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#120926]">
                      <Media
                        src={p.photoUrl}
                        alt={p.ign}
                        fallbackText={p.ign}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover object-top"
                        rounded="none"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-heading text-sm font-bold text-white group-hover:text-[#C4A8FF]">
                        {p.ign}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-white/65">
                        {p.role || 'Player'}
                      </p>
                      {p.nationality && (
                        <p className="mt-1 font-mono text-[10px] text-white/45 uppercase">
                          {p.nationality}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Transfers */}
          <section
            id="transfers"
            className="scroll-mt-24 rounded-3xl border border-white/15 bg-[#0B0814]/65 p-5 text-white backdrop-blur-xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
                  Rostermania Log
                </p>
                <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
                  Transfers In / Out
                </h2>
              </div>
              <Link
                href={`/${gameSlug}/transfers`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C4A8FF] hover:text-white"
              >
                All transfers
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {teamTransfers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-7 text-center">
                <ArrowLeftRight className="mx-auto h-7 w-7 text-white/35" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-semibold text-white">
                  No recent transfers
                </p>
                <p className="mt-1 text-xs text-white/60">
                  Roster moves involving {team.name} will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10 rounded-2xl border border-white/12 bg-white/[0.03]">
                {teamTransfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <Link
                        href={playerProfileHref(gameSlug, tr.playerSlug)}
                        className="font-heading text-sm font-bold text-white hover:text-[#C4A8FF]"
                      >
                        {tr.playerIgn}
                      </Link>
                      <p className="mt-0.5 text-xs text-white/65">
                        {tr.fromTeamName ?? 'Free Agent'}{' '}
                        <span className="text-[#C4A8FF]">→</span>{' '}
                        {tr.toTeamName ?? 'Free Agent'}
                        {tr.announcedAt ? ` · ${formatDateShort(tr.announcedAt)}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <StatusPill status={tr.credibility} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Results */}
          <section
            id="results"
            className="scroll-mt-24 rounded-3xl border border-white/15 bg-[#0B0814]/65 p-5 text-white backdrop-blur-xl sm:p-6"
          >
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Competitive Circuit
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-white sm:text-2xl">
              Tournament History
            </h2>
            <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/12 bg-white/[0.03] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-white">
                  Explore {gameName} tournament standings
                </p>
                <p className="mt-1 text-xs text-white/65">
                  Match-by-match points, brackets, and prize placements are tracked on each tournament page.
                </p>
              </div>
              <Link
                href={`/${gameSlug}/tournaments`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#5B2FA3] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
              >
                View {gameName} tournaments
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>

        {/* Right Sidebar: Quick Facts & Navigation */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl sm:p-6">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <h2 className="font-mono text-xs font-bold tracking-[0.18em] text-[#C4A8FF] uppercase">
                Team Dossier
              </h2>
            </div>

            <dl className="mt-3 divide-y divide-white/10 text-sm">
              {parentOrg && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Organisation</dt>
                  <dd className="text-right font-semibold">
                    <Link
                      href={`/orgs/${parentOrg.slug}`}
                      className="text-[#C4A8FF] hover:text-white hover:underline"
                    >
                      {parentOrg.name}
                    </Link>
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-white/60">Title</dt>
                <dd className="font-semibold text-white">{gameName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-white/60">Tag</dt>
                <dd className="font-mono font-bold text-white">{team.tag}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-white/60">Region</dt>
                <dd className="font-medium text-white">{team.region}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-white/60">Power Rating</dt>
                <dd className="font-bold tabular-nums text-white">
                  {team.powerRating}
                </dd>
              </div>
              {rankRow && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-white/60">Current Rank</dt>
                  <dd className="font-bold tabular-nums text-[#C4A8FF]">
                    #{rankRow.rank}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-white/60">Status</dt>
                <dd>
                  <StatusPill status={team.status} />
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-3xl border border-white/15 bg-[#0B0814]/70 p-5 text-white backdrop-blur-xl sm:p-6">
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#C4A8FF] uppercase">
              Quick Navigation
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link
                href={`/${gameSlug}/teams`}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-[#8E5CF6]/50 hover:bg-white/[0.08]"
              >
                <span>All {gameName} Teams</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
              </Link>
              <Link
                href={`/${gameSlug}/rankings`}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-[#8E5CF6]/50 hover:bg-white/[0.08]"
              >
                <span>{gameName} Power Rankings</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
              </Link>
              <Link
                href={`/${gameSlug}/players`}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-[#8E5CF6]/50 hover:bg-white/[0.08]"
              >
                <span>{gameName} Pro Index</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C4A8FF]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
