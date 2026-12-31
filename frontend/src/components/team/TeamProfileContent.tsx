import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Shield,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import {
  cachedEntityCredits,
  cachedOrgsList,
  cachedPlayersList,
  cachedShellData,
  cachedTeamRankings,
  cachedTeamsList,
  cachedTransfersList,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
import { GameAtmosphere } from '@/components/game/GameAtmosphere'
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

  const [teamCredits, orgCredits] = await Promise.all([
    cachedEntityCredits('team', team.id),
    parentOrg ? cachedEntityCredits('org', parentOrg.id) : Promise.resolve([]),
  ])
  const credits = teamCredits.length > 0 ? teamCredits : orgCredits

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const theme = getGameCardTheme(gameSlug)
  const roster = players.filter((p) => p.currentTeamId === team.id)
  const rankRow = rankings.find((r) => r.teamId === team.id)
  const teamTransfers = transfers.filter(
    (tr) => tr.fromTeamName === team.name || tr.toTeamName === team.name
  )

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        <div className="mb-3 [&_a]:text-[#C4B5FD] [&_a:hover]:text-white [&_span]:text-[#9CA3AF]">
          <Breadcrumbs
            items={[
              { label: gameName, href: `/${gameSlug}` },
              { label: 'Teams', href: `/${gameSlug}/teams` },
              { label: team.name },
            ]}
          />
        </div>

        {/* GAME-THEMED MATTE OBSIDIAN HERO */}
        <header
          className={`mb-6 overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#0B0B10] ${theme.topRailClass}`}
        >
          {/* Game Backdrop Banner */}
          <div className="relative h-[130px] w-full overflow-hidden border-b border-white/[0.08] bg-[#111115] sm:h-[175px] md:h-[210px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={theme.backdrop}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center opacity-70"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(108deg, rgba(11,11,16,0.92) 0%, rgba(11,11,16,0.55) 55%, ${theme.washRgba} 100%)`,
              }}
            />
            <GameAtmosphere gameSlug={gameSlug} intensity="bold" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B10] via-transparent to-transparent"
            />
          </div>

          {/* Identity Bar */}
          <div className="relative -mt-10 px-4 pb-5 sm:-mt-12 sm:px-6 sm:pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4 sm:gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center sm:h-24 sm:w-24">
                  <Media
                    src={logoUrl}
                    alt={team.name}
                    fallbackText={team.tag || team.name}
                    priority
                    className="h-full w-full"
                    imgClassName="h-full w-full object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)]"
                    rounded="none"
                  />
                </div>

                <div className="min-w-0 pb-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span
                      className={`rounded-md border border-white/[0.1] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}
                    >
                      {gameName}
                    </span>
                    <span className="rounded-md border border-white/[0.08] bg-[#15151A] px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-200 uppercase">
                      {team.tag}
                    </span>
                    <StatusPill status={team.status} />
                  </div>

                  <h1 className="mt-2 font-heading text-2xl font-black leading-[1.05] tracking-tight text-white uppercase sm:text-4xl">
                    {team.name}
                  </h1>
                  <p className="mt-1 font-mono text-xs text-[#9CA3AF] uppercase">
                    {team.region} · {gameName} Division
                  </p>
                </div>
              </div>

              {parentOrg && (
                <Link
                  href={`/orgs/${parentOrg.slug}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/[0.1] bg-[#15151A] px-4 py-2.5 text-xs font-bold text-white transition hover:border-white/[0.22] hover:bg-white/[0.06]"
                >
                  <Building2 className={`h-4 w-4 ${theme.textClass}`} aria-hidden="true" />
                  <span>{parentOrg.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* 4-Stat KPI Strip */}
          <dl className="grid grid-cols-2 border-t border-white/[0.08] bg-[#111115] sm:grid-cols-4">
            <div className="border-r border-b border-white/[0.08] px-4 py-3.5 sm:border-b-0 sm:px-5">
              <dt className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                <Zap className={`h-3 w-3 ${theme.textClass}`} aria-hidden="true" />
                Power Rating
              </dt>
              <dd className="mt-1 font-mono text-xl font-black text-white tabular-nums sm:text-2xl">
                {team.powerRating}
              </dd>
            </div>
            <div className="border-b border-white/[0.08] px-4 py-3.5 sm:border-r sm:border-b-0 sm:px-5">
              <dt className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
                Current Rank
              </dt>
              <dd className="mt-1 font-mono text-xl font-black text-amber-300 tabular-nums sm:text-2xl">
                {rankRow ? `#${rankRow.rank}` : '—'}
              </dd>
            </div>
            <div className="border-r border-white/[0.08] px-4 py-3.5 sm:px-5">
              <dt className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                <Users className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                Active Roster
              </dt>
              <dd className="mt-1 font-mono text-xl font-black text-emerald-400 tabular-nums sm:text-2xl">
                {roster.length}
              </dd>
            </div>
            <div className="px-4 py-3.5 sm:px-5">
              <dt className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                <Shield className="h-3 w-3 text-[#C4B5FD]" aria-hidden="true" />
                Region
              </dt>
              <dd className="mt-1 truncate font-heading text-base font-black text-white uppercase sm:text-lg">
                {team.region || 'Global'}
              </dd>
            </div>
          </dl>
        </header>

        {/* MAIN FULL-WIDTH GRID */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left: Roster, Transfers, Results */}
          <div className="space-y-5 lg:col-span-8 lg:space-y-6">
            {/* Active Roster */}
            <section
              id="roster"
              className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
                <div>
                  <p className={`font-mono text-[9px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                    Squad Lineup
                  </p>
                  <h2 className="mt-0.5 font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                    Active Roster
                  </h2>
                </div>
                <span className="rounded-lg border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-zinc-300 uppercase">
                  {roster.length} {roster.length === 1 ? 'Player' : 'Players'}
                </span>
              </div>

              <div className="p-4 sm:p-5">
                {roster.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0B0B10] p-8 text-center">
                    <Users className="mx-auto h-8 w-8 text-[#9CA3AF]/50" aria-hidden="true" />
                    <p className="mt-3 font-heading text-sm font-black text-white uppercase">
                      No active players listed
                    </p>
                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      Players assigned to {team.name} will appear here automatically.
                    </p>
                    <Link
                      href={`/${gameSlug}/players`}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/[0.25]"
                    >
                      Browse {gameName} players
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {roster.map((p) => (
                      <Link
                        key={p.id}
                        href={playerProfileHref(gameSlug, p.slug)}
                        className={`group flex items-center gap-3.5 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B10] p-3 transition duration-150 hover:-translate-y-0.5 hover:bg-[#15151A] ${theme.playerHoverBorder}`}
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#15151A]">
                          <Media
                            src={p.photoUrl}
                            alt={p.ign}
                            fallbackText={p.ign}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                            rounded="none"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-heading text-sm font-black tracking-tight text-white">
                              {p.ign}
                            </p>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF] opacity-0 transition group-hover:opacity-100 group-hover:text-white"
                              aria-hidden="true"
                            />
                          </div>
                          <p className={`mt-0.5 truncate font-mono text-[10px] font-bold tracking-wider uppercase ${theme.textClass}`}>
                            {p.role || 'Active Player'}
                          </p>
                          {p.nationality && (
                            <p className="mt-1 truncate font-mono text-[9px] font-semibold text-[#9CA3AF] uppercase">
                              {p.nationality}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Transfers In / Out */}
            <section
              id="transfers"
              className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
                <div>
                  <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                    Rostermania Log
                  </p>
                  <h2 className="mt-0.5 font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                    Transfers In / Out
                  </h2>
                </div>
                <Link
                  href={`/${gameSlug}/transfers`}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#C4B5FD] uppercase transition hover:text-white"
                >
                  All transfers
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="p-4 sm:p-5">
                {teamTransfers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0B0B10] p-7 text-center">
                    <ArrowLeftRight className="mx-auto h-7 w-7 text-[#9CA3AF]/50" aria-hidden="true" />
                    <p className="mt-2.5 font-heading text-sm font-black text-white uppercase">
                      No recent transfers
                    </p>
                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      Roster moves involving {team.name} will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B10]">
                    {teamTransfers.map((tr) => (
                      <div
                        key={tr.id}
                        className="flex flex-col gap-2 px-4 py-3.5 transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <Link
                            href={playerProfileHref(gameSlug, tr.playerSlug)}
                            className="font-heading text-sm font-black text-white hover:text-[#C4B5FD]"
                          >
                            {tr.playerIgn}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11px] text-[#9CA3AF]">
                            {tr.fromTeamName ?? 'Free Agent'}{' '}
                            <span className={theme.textClass}>→</span>{' '}
                            <span className="text-zinc-200">
                              {tr.toTeamName ?? 'Free Agent'}
                            </span>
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
              </div>
            </section>

            {/* Tournament History */}
            <section
              id="results"
              className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]"
            >
              <div className="border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
                <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                  Competitive Circuit
                </p>
                <h2 className="mt-0.5 font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                  Tournament History
                </h2>
              </div>
              <div className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <div>
                  <p className="font-heading text-sm font-bold text-white">
                    Explore {gameName} tournament standings &amp; brackets
                  </p>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    Match-by-match scores, brackets, and prize placements are tracked on each event page.
                  </p>
                </div>
                <Link
                  href={`/${gameSlug}/tournaments`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#15151A] px-4 py-2.5 font-mono text-[11px] font-bold text-white uppercase transition hover:border-white/[0.25] hover:bg-white/[0.06]"
                >
                  View {gameName} tournaments
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-5 lg:col-span-4 lg:space-y-6">
            {/* Team Dossier */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]">
              <div className="flex items-center gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
                <Shield className={`h-4 w-4 ${theme.textClass}`} aria-hidden="true" />
                <h2 className="font-mono text-[10px] font-bold tracking-[0.18em] text-white uppercase">
                  Team Dossier
                </h2>
              </div>

              <dl className="divide-y divide-white/[0.06] px-4 text-sm sm:px-5">
                {parentOrg && (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Organisation</dt>
                    <dd className="text-right font-heading font-bold">
                      <Link
                        href={`/orgs/${parentOrg.slug}`}
                        className="text-[#C4B5FD] hover:text-white hover:underline"
                      >
                        {parentOrg.name}
                      </Link>
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Title</dt>
                  <dd className="font-heading font-bold text-white">{gameName}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Tag</dt>
                  <dd className="font-mono text-xs font-bold text-white uppercase">{team.tag}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Region</dt>
                  <dd className="font-medium text-white">{team.region}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Power Rating</dt>
                  <dd className="font-mono font-bold tabular-nums text-white">
                    {team.powerRating}
                  </dd>
                </div>
                {rankRow && (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Current Rank</dt>
                    <dd className="font-mono font-bold tabular-nums text-amber-300">
                      #{rankRow.rank}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-mono text-[11px] text-[#9CA3AF] uppercase">Status</dt>
                  <dd>
                    <StatusPill status={team.status} />
                  </dd>
                </div>
              </dl>
            </div>

            {/* Quick Navigation */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]">
              <div className="border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
                  Quick Navigation
                </p>
              </div>
              <div className="flex flex-col gap-2 p-4 sm:p-5">
                <Link
                  href={`/${gameSlug}/teams`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B0B10] px-3.5 py-2.5 font-heading text-xs font-bold text-white uppercase transition hover:border-white/[0.2] hover:bg-[#15151A]"
                >
                  <span>All {gameName} Teams</span>
                  <ArrowRight className={`h-3.5 w-3.5 ${theme.textClass}`} aria-hidden="true" />
                </Link>
                <Link
                  href={`/${gameSlug}/rankings`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B0B10] px-3.5 py-2.5 font-heading text-xs font-bold text-white uppercase transition hover:border-white/[0.2] hover:bg-[#15151A]"
                >
                  <span>{gameName} Power Rankings</span>
                  <ArrowRight className={`h-3.5 w-3.5 ${theme.textClass}`} aria-hidden="true" />
                </Link>
                <Link
                  href={`/${gameSlug}/players`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B0B10] px-3.5 py-2.5 font-heading text-xs font-bold text-white uppercase transition hover:border-white/[0.2] hover:bg-[#15151A]"
                >
                  <span>{gameName} Pro Index</span>
                  <ArrowRight className={`h-3.5 w-3.5 ${theme.textClass}`} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* Contributors / Credits Bar (always rendered; falls back to parent org credits if team has none) */}
        <div className="mt-6">
          <CreditsBar credits={credits} />
        </div>
      </div>
    </div>
  )
}
