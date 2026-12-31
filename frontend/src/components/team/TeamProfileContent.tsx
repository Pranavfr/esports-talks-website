import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  Building2,
  Crown,
  Medal,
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
  cachedTeamHistoryAndAchievements,
  cachedTeamRankings,
  cachedTeamsList,
  cachedTransfersList,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { getGameCardTheme } from '@/lib/game-theme'
import { playerProfileHref } from '@/lib/player-profile'
import { resolveTeamOrg, tournamentProfileHref } from '@/lib/profile-hrefs'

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

  const [teamCredits, orgCredits, teamHistoryData] = await Promise.all([
    cachedEntityCredits('team', team.id),
    parentOrg ? cachedEntityCredits('org', parentOrg.id) : Promise.resolve([]),
    cachedTeamHistoryAndAchievements(team.id),
  ])
  const credits = teamCredits.length > 0 ? teamCredits : orgCredits
  const {
    tournamentHistory,
    achievements: lineupAchievements,
    earnings: lineupEarnings,
  } = teamHistoryData
  const earningsLabel =
    lineupEarnings.estimatedTotalUsd >= 1_000_000
      ? `$${(lineupEarnings.estimatedTotalUsd / 1_000_000).toFixed(2)}M`
      : lineupEarnings.estimatedTotalUsd >= 1_000
        ? `$${(lineupEarnings.estimatedTotalUsd / 1_000).toFixed(1)}K`
        : lineupEarnings.estimatedTotalUsd > 0
          ? `$${lineupEarnings.estimatedTotalUsd.toLocaleString()}`
          : null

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
                {earningsLabel ? 'Est. Earnings' : 'Region'}
              </dt>
              <dd className={`mt-1 truncate font-black uppercase sm:text-lg ${earningsLabel ? 'font-mono text-amber-300 tabular-nums' : 'font-heading text-base text-white'}`}>
                {earningsLabel || team.region || 'Global'}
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

            {/* Tournament History (LIVE from D1 tournament_participants) */}
            <section
              id="results"
              className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
                <div>
                  <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                    Competitive Circuit
                  </p>
                  <h2 className="mt-0.5 font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                    Tournament History
                  </h2>
                </div>
                <span className="rounded-lg border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 font-mono text-[10px] font-bold text-[#9CA3AF] tabular-nums uppercase">
                  {tournamentHistory.length} {tournamentHistory.length === 1 ? 'Event' : 'Events'}
                </span>
              </div>

              {tournamentHistory.length === 0 ? (
                <div className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div>
                    <p className="font-heading text-sm font-bold text-white">
                      No tournament placements recorded for this lineup yet
                    </p>
                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      Results added via CMS or MCP (`add_tournament_teams` / `record_tournament_earnings`) appear here automatically.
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
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                    <thead className="border-b border-white/[0.08] bg-[#0B0B10] font-mono text-[10px] font-bold tracking-[0.14em] text-[#9CA3AF] uppercase">
                      <tr>
                        <th className="w-20 px-4 py-2.5">Place</th>
                        <th className="px-3 py-2.5">Tournament</th>
                        <th className="px-3 py-2.5 text-center">Tier</th>
                        <th className="px-3 py-2.5 text-right">Date</th>
                        <th className="px-4 py-2.5 text-right">Prize</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {tournamentHistory.map((ev) => {
                        const isGold = ev.finalPlacement === 1
                        const isSilver = ev.finalPlacement === 2
                        const isBronze = ev.finalPlacement === 3
                        const prizeStr = formatPrizePool(ev.prizeInr, ev.prizeUsd)
                        return (
                          <tr
                            key={ev.id}
                            className={`border-l-[3px] transition hover:bg-white/[0.03] ${
                              isGold
                                ? 'border-l-amber-400 bg-amber-500/[0.06]'
                                : isSilver
                                  ? 'border-l-slate-300 bg-white/[0.02]'
                                  : isBronze
                                    ? 'border-l-orange-400 bg-orange-500/[0.04]'
                                    : 'border-l-transparent'
                            }`}
                          >
                            <td className="px-4 py-3 font-mono text-xs font-black tabular-nums">
                              {ev.finalPlacement ? (
                                <span
                                  className={`inline-flex rounded border px-2 py-0.5 ${
                                    isGold
                                      ? 'border-amber-400/35 bg-amber-400/15 text-amber-300'
                                      : isSilver
                                        ? 'border-slate-300/30 bg-slate-300/10 text-slate-200'
                                        : isBronze
                                          ? 'border-orange-400/30 bg-orange-400/10 text-orange-300'
                                          : 'border-white/[0.08] bg-[#15151A] text-[#9CA3AF]'
                                  }`}
                                >
                                  #{ev.finalPlacement}
                                </span>
                              ) : (
                                <span className="text-[#71717A]">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <Link
                                href={tournamentProfileHref(gameSlug, ev.tournamentSlug)}
                                className="flex items-center gap-2.5 font-heading text-[13px] font-bold text-white transition hover:text-[#C4B5FD]"
                              >
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center">
                                  {ev.tournamentLogoUrl ? (
                                    /* eslint-disable-next-line @next/next/no-img-element */
                                    <img
                                      src={ev.tournamentLogoUrl}
                                      alt={ev.tournamentName}
                                      className="h-full w-full object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)]"
                                    />
                                  ) : (
                                    <Trophy className="h-3.5 w-3.5 text-amber-300/55" aria-hidden="true" />
                                  )}
                                </div>
                                <span className="truncate">{ev.tournamentName}</span>
                              </Link>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="rounded border border-white/[0.08] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#9CA3AF] uppercase">
                                {ev.tournamentTier}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                              {formatDateShort(ev.startsAt) ?? 'TBA'}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-bold text-emerald-400 tabular-nums">
                              {prizeStr || '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Per-Lineup Trophy Cabinet (Recent -> Old) */}
            {lineupAchievements.length > 0 && (
              <section
                id="achievements"
                className="scroll-mt-24 overflow-hidden rounded-2xl border border-t-2 border-white/[0.09] border-t-amber-400/75 bg-[#0B0B10]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-gradient-to-r from-[#1A150D] via-[#121116] to-[#111115] px-4 py-4 sm:px-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/15">
                      <Trophy className="h-5 w-5 text-amber-300" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                        Lineup Hall of Fame
                      </p>
                      <h2 className="font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                        Achievements &amp; Honors
                      </h2>
                    </div>
                  </div>
                  <span className="rounded-lg border border-white/[0.1] bg-[#15151A] px-2.5 py-1 font-mono text-[10px] font-bold text-zinc-200 tabular-nums uppercase">
                    {lineupAchievements.length} Honors
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
                  {lineupAchievements.map((ach) => {
                    const isChamp = ach.category === 'champion' || ach.placement === 1
                    const isRunner = ach.category === 'runner_up' || ach.placement === 2
                    const isPodium = ach.category === 'podium' || ach.placement === 3
                    const cardSurface = isChamp
                      ? 'border-amber-400/30 bg-gradient-to-br from-[#211A0E] via-[#141317] to-[#111115] hover:border-amber-300/60'
                      : isRunner
                        ? 'border-slate-300/25 bg-gradient-to-br from-[#1B1D22] via-[#141418] to-[#111115] hover:border-slate-200/50'
                        : isPodium
                          ? 'border-orange-400/25 bg-gradient-to-br from-[#21150F] via-[#141317] to-[#111115] hover:border-orange-300/55'
                          : 'border-white/[0.09] bg-gradient-to-br from-[#17161F] via-[#121217] to-[#111115] hover:border-[#C4B5FD]/40'
                    const medallionCls = isChamp
                      ? 'border-amber-300/50 bg-amber-400/15 text-amber-200'
                      : isRunner
                        ? 'border-slate-200/40 bg-slate-300/15 text-slate-100'
                        : isPodium
                          ? 'border-orange-300/45 bg-orange-400/15 text-orange-200'
                          : 'border-[#C4B5FD]/35 bg-[#C4B5FD]/15 text-[#C4B5FD]'
                    const rankLabel = isChamp
                      ? '1ST'
                      : isRunner
                        ? '2ND'
                        : isPodium
                          ? '3RD'
                          : ach.placement
                            ? `#${ach.placement}`
                            : 'MVP'
                    const MedalIcon = isChamp
                      ? Crown
                      : isRunner
                        ? Medal
                        : isPodium
                          ? Award
                          : Trophy
                    const prizeStr = formatPrizePool(ach.prizeInr, ach.prizeUsd)

                    return (
                      <article
                        key={ach.id}
                        className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-3.5 transition duration-200 hover:-translate-y-0.5 ${cardSurface}`}
                      >
                        <MedalIcon
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-20 w-20 text-white/[0.04]"
                        />
                        <div className="relative z-10 flex items-start gap-3">
                          <div className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${medallionCls}`}>
                            <MedalIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="mt-0.5 font-mono text-[8px] font-black leading-none">
                              {rankLabel}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            {ach.year && (
                              <p className="font-mono text-[9px] font-bold text-[#9CA3AF] tabular-nums uppercase">
                                {ach.year}
                                {ach.source === 'player' ? ' · Roster Award' : ''}
                              </p>
                            )}
                            <h3 className="mt-1 line-clamp-2 font-heading text-xs font-black leading-snug tracking-tight text-white uppercase sm:text-[13px]">
                              {ach.tournamentSlug ? (
                                <Link
                                  href={tournamentProfileHref(gameSlug, ach.tournamentSlug)}
                                  className="hover:text-amber-200 hover:underline"
                                >
                                  {ach.title}
                                </Link>
                              ) : (
                                ach.title
                              )}
                            </h3>
                          </div>
                        </div>
                        <div className="relative z-10 mt-3 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
                          <span className="truncate font-mono text-[10px] text-zinc-300">
                            {ach.holderName}
                          </span>
                          {prizeStr && (
                            <span className="shrink-0 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400 tabular-nums">
                              {prizeStr}
                            </span>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            )}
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
