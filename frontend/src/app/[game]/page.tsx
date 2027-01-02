import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { resolveOgImage } from '@/lib/seo'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calendar,
  GitCompare,
  Map as MapIcon,
  Newspaper,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react'
import {
  cachedShellData,
  cachedTournamentsList,
  cachedTeamRankings,
  cachedPlayerRankings,
  cachedTeamsList,
  cachedPlayersList,
  cachedTransfersList,
  cachedPublishedArticles,
} from '@/lib/cache'
import { getGameCardTheme } from '@/lib/game-theme'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

const BR_MAP_GAMES = new Set(['bgmi', 'pubg', 'pubgm'])

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game: gameSlug } = await params
  const shell = await cachedShellData()
  const game = shell.games.find((g) => g.slug === gameSlug)
  if (!game) return { title: 'Game not found' }

  const title = `${game.name} — Tournaments, Rankings & Guides`
  const description =
    game.description ||
    `Live ${game.name} tournaments, team & player power rankings, transfers, news, and Codex.`
  const img = resolveOgImage(game.bannerUrl, game.logoUrl)

  return {
    title,
    description,
    alternates: { canonical: `/${game.slug}` },
    openGraph: {
      title: `${title} | EsportsTalks`,
      description,
      siteName: 'EsportsTalks',
      url: `/${game.slug}`,
      images: [{ url: img, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | EsportsTalks`,
      description,
      images: [img],
    },
  }
}

export default async function GameOverviewPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const [
    shell,
    tournaments,
    rankings,
    playerRankings,
    teams,
    players,
    transfers,
    articles,
  ] = await Promise.all([
    cachedShellData(),
    cachedTournamentsList(gameSlug),
    cachedTeamRankings(gameSlug),
    cachedPlayerRankings(gameSlug),
    cachedTeamsList(gameSlug),
    cachedPlayersList(gameSlug),
    cachedTransfersList(gameSlug),
    cachedPublishedArticles(gameSlug),
  ])

  const game = shell.games.find((g) => g.slug === gameSlug)
  if (!game) notFound()

  const theme = getGameCardTheme(gameSlug)
  const isBrMapGame = BR_MAP_GAMES.has(gameSlug.toLowerCase())

  const featuredTournaments = [
    ...tournaments.filter((t) => t.status === 'live'),
    ...tournaments.filter((t) => t.status !== 'live' && t.isFeatured),
    ...tournaments.filter((t) => t.status !== 'live' && !t.isFeatured),
  ]
  const leadTournament = featuredTournaments[0] ?? null
  const moreTournaments = featuredTournaments.slice(1, 5)

  const liveCount = tournaments.filter((t) => t.status === 'live').length
  const totalPrizeUsd = tournaments.reduce((sum, t) => sum + (t.prizePoolUsd || 0), 0)
  const totalPrizeInr = tournaments.reduce((sum, t) => sum + (t.prizePoolInr || 0), 0)
  const totalPrizeLabel = formatPrizePool(totalPrizeInr, totalPrizeUsd)

  const teamLogoById = new Map(teams.map((t) => [t.id, t.logoUrl ?? null]))
  const playerById = new Map(players.map((p) => [p.id, p]))
  const playerBySlug = new Map(players.map((p) => [p.slug, p]))

  const topPlayers = playerRankings.slice(0, 6).map((pr) => {
    const p = playerById.get(pr.playerId) ?? playerBySlug.get(pr.playerSlug)
    return {
      ...pr,
      photoUrl: p?.photoUrl ?? null,
      teamName: p?.teamName ?? null,
      role: p?.role ?? null,
    }
  })

  const maxTeamPoints = rankings[0]?.points ? Math.max(rankings[0].points, 1) : 1
  const gameName = game.shortName || game.name

  return (
    <div className="min-h-screen w-full bg-[#07060B] pb-16 text-white">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3.5 pt-5 sm:space-y-8 sm:px-6 lg:px-8">
        {/* 1. BENTO COMMAND CENTER HERO */}
        <section
          aria-label={`${game.name} spotlight`}
          className="grid grid-cols-1 gap-4 lg:grid-cols-[1.45fr_1fr]"
        >
          {/* LEFT: Lead Tournament Spotlight */}
          {leadTournament ? (
            <Link
              href={tournamentProfileHref(gameSlug, leadTournament.slug)}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.1] bg-[#0D0D12] text-white transition duration-200 hover:border-white/[0.24] ${theme.topRailClass}`}
            >
              <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-white/[0.08] bg-[#09090D]">
                {leadTournament.bannerUrl &&
                leadTournament.bannerUrl !== '/hero-banner.webp' ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={leadTournament.bannerUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-2xl"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={leadTournament.bannerUrl}
                      alt={leadTournament.name}
                      className="relative z-10 h-full w-full object-contain object-center p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={theme.backdrop}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(120deg, rgba(13,13,18,0.88) 0%, ${theme.washRgba} 100%)`,
                      }}
                    />
                    {leadTournament.logoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={leadTournament.logoUrl}
                        alt={leadTournament.name}
                        className="absolute inset-0 z-10 m-auto max-h-[62%] max-w-[62%] object-contain drop-shadow-[0_6px_22px_rgba(0,0,0,0.8)] transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </>
                )}
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={leadTournament.status} />
                    <span className={`font-mono text-[10px] font-bold tracking-[0.14em] uppercase ${theme.textClass}`}>
                      · {leadTournament.tier}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-black text-amber-300 tabular-nums">
                    {formatPrizePool(
                      leadTournament.prizePoolInr,
                      leadTournament.prizePoolUsd
                    ) ??
                      formatDateShort(leadTournament.startsAt) ??
                      'Featured Event'}
                  </span>
                </div>

                <h1 className="mt-2.5 font-heading text-2xl font-black tracking-tight text-white uppercase group-hover:text-amber-100 sm:text-3xl">
                  {leadTournament.name}
                </h1>
                {leadTournament.formatSummary && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                    {leadTournament.formatSummary}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 font-mono text-[11px] font-bold text-zinc-200 uppercase">
                  <span>Open Standings &amp; Brackets</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>
              </div>
            </Link>
          ) : (
            <div className={`relative flex flex-col justify-end overflow-hidden rounded-2xl border border-t-2 border-white/[0.1] bg-[#0D0D12] p-6 sm:p-8 ${theme.topRailClass}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={theme.backdrop}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D12] via-[#0D0D12]/80 to-transparent" />
              <div className="relative z-10">
                <p className={`font-mono text-[10px] font-bold tracking-[0.2em] uppercase ${theme.textClass}`}>
                  {gameName} Command Center
                </p>
                <h1 className="mt-1 font-heading text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
                  {game.name}
                </h1>
                <p className="mt-2 max-w-xl text-sm text-zinc-300">
                  Explore live rosters, power rankings, codex guides, and head-to-head player comparisons.
                </p>
              </div>
            </div>
          )}

          {/* RIGHT: Live Telemetry + 2x2 Action Deck */}
          <div className="flex flex-col gap-3.5">
            {/* 4 Live KPI Counters */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.08] bg-[#101014] px-4 py-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  <Trophy className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  Events Tracked
                </p>
                <p className="mt-1 flex items-baseline gap-2 font-mono text-2xl font-black text-white tabular-nums">
                  {tournaments.length}
                  {liveCount > 0 && (
                    <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold text-rose-400">
                      {liveCount} LIVE
                    </span>
                  )}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#101014] px-4 py-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  <Shield className={`h-3 w-3 ${theme.textClass}`} aria-hidden="true" />
                  Teams
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
                  {teams.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#101014] px-4 py-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  <Users className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  Pro Players
                </p>
                <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
                  {players.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#101014] px-4 py-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  <Sparkles className="h-3 w-3 text-[#C4B5FD]" aria-hidden="true" />
                  Tracked Prize
                </p>
                <p className="mt-1 truncate font-mono text-xl font-black text-amber-300 tabular-nums sm:text-2xl">
                  {totalPrizeLabel || `${transfers.length} moves`}
                </p>
              </div>
            </div>

            {/* 2x2 Quick Command Tiles */}
            <div className="grid flex-1 grid-cols-2 gap-2.5">
              <Link
                href={`/${gameSlug}/rankings`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101014] p-4 transition hover:-translate-y-0.5 hover:border-white/[0.22] hover:bg-[#15151C]"
              >
                <div className="flex items-center justify-between">
                  <BarChart3 className={`h-5 w-5 ${theme.textClass}`} aria-hidden="true" />
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <h2 className="font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                    Power Rankings
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                    {rankings.length} teams · {playerRankings.length} pros
                  </p>
                </div>
              </Link>

              <Link
                href={`/${gameSlug}/compare`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101014] p-4 transition hover:-translate-y-0.5 hover:border-white/[0.22] hover:bg-[#15151C]"
              >
                <div className="flex items-center justify-between">
                  <GitCompare className="h-5 w-5 text-sky-300" aria-hidden="true" />
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <h2 className="font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                    Compare Pros
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                    Broadcast VS poster
                  </p>
                </div>
              </Link>

              <Link
                href={`/${gameSlug}/codex`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101014] p-4 transition hover:-translate-y-0.5 hover:border-white/[0.22] hover:bg-[#15151C]"
              >
                <div className="flex items-center justify-between">
                  <BookOpen className="h-5 w-5 text-amber-300" aria-hidden="true" />
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <h2 className="font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                    Game Codex
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                    Weapons, maps &amp; meta
                  </p>
                </div>
              </Link>

              <Link
                href={isBrMapGame ? `/${gameSlug}/maps` : `/${gameSlug}/patches`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101014] p-4 transition hover:-translate-y-0.5 hover:border-white/[0.22] hover:bg-[#15151C]"
              >
                <div className="flex items-center justify-between">
                  {isBrMapGame ? (
                    <MapIcon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Newspaper className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                  )}
                  <ArrowUpRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <h2 className="font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
                    {isBrMapGame ? 'Map Studio' : 'Patch Notes'}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                    {isBrMapGame ? '8K drops & rotations' : 'Latest meta updates'}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. TOP RANKED PLAYERS SHOWCASE (Frameless Portraits) */}
        {topPlayers.length > 0 && (
          <section aria-label={`Top ${gameName} players`} className="space-y-3.5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                  Player Power Index
                </p>
                <h2 className="mt-0.5 font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                  Top {gameName} Players
                </h2>
              </div>
              <Link
                href={`/${gameSlug}/rankings?type=players`}
                className="font-mono text-[11px] font-bold text-[#9CA3AF] uppercase transition hover:text-white"
              >
                Full Player Board →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {topPlayers.map((p, idx) => (
                <Link
                  key={p.playerId}
                  href={playerProfileHref(gameSlug, p.playerSlug)}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#101014] transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.22] ${
                    idx === 0
                      ? 'border-t-amber-300'
                      : idx === 1
                        ? 'border-t-zinc-300'
                        : idx === 2
                          ? 'border-t-orange-400'
                          : theme.topRailClass
                  }`}
                >
                  <div className="relative h-32 w-full overflow-hidden pt-2 sm:h-36">
                    <span
                      className={`absolute top-2.5 left-2.5 z-10 inline-flex h-5 min-w-[22px] items-center justify-center rounded px-1 font-mono text-[10px] font-black tabular-nums ${
                        idx === 0
                          ? 'bg-amber-300 text-[#07060B]'
                          : idx === 1
                            ? 'bg-zinc-200 text-[#07060B]'
                            : idx === 2
                              ? 'bg-orange-400 text-[#07060B]'
                              : 'bg-black/70 text-zinc-300'
                      }`}
                    >
                      #{p.rank}
                    </span>
                    <Media
                      src={p.photoUrl}
                      alt={p.playerIgn}
                      fallbackText={p.playerIgn}
                      className="h-full w-full bg-transparent"
                      imgClassName="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  </div>
                  <div className="border-t border-white/[0.07] bg-[#0B0B0F] p-3">
                    <p className="truncate font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-amber-200">
                      {p.playerIgn}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="truncate text-[#9CA3AF]">
                        {p.teamName || p.role || 'Pro'}
                      </span>
                      <span className="shrink-0 font-black text-emerald-400 tabular-nums">
                        {p.points}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 3. RANKINGS + ROSTERMANIA WIRE (Matching Homepage Signature Style) */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Top Ranked Teams */}
          <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101014] p-5 text-white">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div>
                <p className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
                  Team Power Index
                </p>
                <h2 className="mt-0.5 font-heading text-lg font-black tracking-tight text-white uppercase">
                  Top Ranked Teams
                </h2>
              </div>
              <Link
                href={`/${gameSlug}/rankings`}
                className="font-mono text-[10px] font-bold text-[#9CA3AF] uppercase hover:text-white"
              >
                Full Board →
              </Link>
            </div>
            {rankings.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#9CA3AF]">Rankings updating soon.</p>
            ) : (
              <div className="space-y-2.5">
                {rankings.slice(0, 6).map((r) => {
                  const pct = Math.max(10, Math.round((r.points / maxTeamPoints) * 100))
                  const logo = teamLogoById.get(r.teamId) ?? null
                  return (
                    <Link
                      key={r.teamId}
                      href={teamProfileHref(gameSlug, r.teamSlug)}
                      className="group block rounded-xl border border-white/[0.07] bg-[#0B0B0F] p-3 transition hover:border-white/[0.2]"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`inline-flex h-6 w-7 shrink-0 items-center justify-center rounded font-mono text-[11px] font-black tabular-nums ${
                              r.rank === 1
                                ? 'bg-amber-300 text-[#07060B]'
                                : r.rank === 2
                                  ? 'bg-zinc-200 text-[#07060B]'
                                  : r.rank === 3
                                    ? 'bg-orange-400 text-[#07060B]'
                                    : 'bg-[#16161D] text-zinc-400'
                            }`}
                          >
                            #{r.rank}
                          </span>
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-white/[0.08] bg-black p-0.5">
                            <Media
                              src={logo}
                              alt={r.teamName}
                              fallbackText={r.teamName}
                              className="h-full w-full bg-transparent"
                              imgClassName="h-full w-full object-contain"
                              rounded="none"
                            />
                          </div>
                          <span className="truncate font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-amber-100">
                            {r.teamName}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-black tabular-nums text-emerald-400">
                          {r.points} PTS
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: r.rank === 1 ? '#F5C84B' : theme.accentHex,
                          }}
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>

          {/* Rostermania Wire */}
          <div className="relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101014]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500/80 via-amber-400/50 to-transparent" />
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#14141B] px-5 py-3.5">
              <h2 className="flex items-center gap-2 font-heading text-sm font-black tracking-tight text-white uppercase">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0">
                  <defs>
                    <linearGradient id={`rm-game-${gameSlug}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FBBF24" />
                      <stop offset="100%" stopColor="#F43F5E" />
                    </linearGradient>
                  </defs>
                  <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#rm-game-${gameSlug})`} fillOpacity="0.16" stroke={`url(#rm-game-${gameSlug})`} strokeWidth="1.5" />
                  <path d="M6.5 9.2h9.2l-2-2M17.5 14.8H8.3l2 2" fill="none" stroke={`url(#rm-game-${gameSlug})`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="17.2" cy="9.2" r="1.2" fill="#FBBF24" />
                  <circle cx="6.8" cy="14.8" r="1.2" fill="#F43F5E" />
                </svg>
                {gameName} Rostermania Wire
              </h2>
              <Link href={`/${gameSlug}/transfers`} className="font-mono text-[10px] font-bold text-[#9CA3AF] uppercase hover:text-white">
                All Moves →
              </Link>
            </div>
            {transfers.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-[#9CA3AF]">No recent transfers recorded.</p>
            ) : (
              <div className="flex flex-1 flex-col divide-y divide-white/[0.05]">
                {transfers.slice(0, 6).map((tr) => {
                  const pl = playerBySlug.get(tr.playerSlug)
                  return (
                    <Link
                      key={tr.id}
                      href={playerProfileHref(tr.gameSlug, tr.playerSlug)}
                      className="group flex min-h-[68px] flex-1 items-center justify-between gap-3 overflow-hidden border-l-2 border-l-transparent pr-4 transition hover:border-l-amber-400 hover:bg-white/[0.04]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3 self-stretch">
                        <div className="relative flex w-14 shrink-0 items-center justify-center self-stretch overflow-hidden">
                          {pl?.photoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={pl.photoUrl}
                              alt={tr.playerIgn}
                              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center bg-[#15151C] font-heading text-xs font-black text-[#9CA3AF] uppercase">
                              {tr.playerIgn.slice(0, 2)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 py-2">
                          <p className="truncate font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-amber-200">
                            {tr.playerIgn}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10px] text-[#9CA3AF]">
                            <span>{tr.fromTeamName ?? 'Free Agent'}</span>
                            <span className="mx-1.5 text-amber-400">→</span>
                            <span className="font-semibold text-white">{tr.toTeamName ?? 'Free Agent'}</span>
                          </p>
                        </div>
                      </div>
                      <StatusPill status={tr.credibility} />
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* 4. MORE TOURNAMENTS GRID */}
        {moreTournaments.length > 0 && (
          <section aria-label="More tournaments" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                More {gameName} Tournaments
              </h2>
              <Link
                href={`/${gameSlug}/tournaments`}
                className="font-mono text-[11px] font-bold text-[#9CA3AF] uppercase hover:text-white"
              >
                All Events →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {moreTournaments.map((t) => {
                const hasRealBanner = Boolean(
                  t.bannerUrl && t.bannerUrl !== '/hero-banner.webp'
                )
                return (
                  <Link
                    key={t.id}
                    href={tournamentProfileHref(gameSlug, t.slug)}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101014] text-white transition hover:-translate-y-0.5 hover:border-white/[0.22]"
                  >
                    <div>
                      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
                        {hasRealBanner ? (
                          <Media
                            src={t.bannerUrl}
                            alt={t.name}
                            fallbackText={t.shortName || t.name}
                            className="h-full w-full"
                            imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            rounded="none"
                          />
                        ) : t.logoUrl ? (
                          <div className="flex h-full w-full items-center justify-center bg-[#0D0D12] p-5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={t.logoUrl}
                              alt={t.name}
                              className="max-h-full max-w-[70%] object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#0D0D12] p-5">
                            <Trophy className="h-9 w-9 text-white/20" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="p-3.5 pb-2">
                        <div className="mb-1.5 flex items-center gap-2">
                          <StatusPill status={t.status} />
                          <span className={`font-mono text-[9px] font-bold uppercase ${theme.textClass}`}>
                            · {t.tier}
                          </span>
                        </div>
                        <h3 className="line-clamp-2 font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-amber-100">
                          {t.name}
                        </h3>
                      </div>
                    </div>
                    <div className="mx-3.5 mb-3.5 flex items-center justify-between border-t border-white/[0.07] pt-2.5 font-mono text-[10px]">
                      <span className="font-bold text-amber-300 tabular-nums">
                        {formatPrizePool(t.prizePoolInr, t.prizePoolUsd) ?? 'Prize TBA'}
                      </span>
                      <span className="flex items-center gap-1 text-[#9CA3AF]">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {formatDateShort(t.startsAt) ?? 'TBA'}
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* 5. LATEST NEWS & PATCH NOTES */}
        {articles.length > 0 && (
          <section aria-label={`${gameName} news`} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-black tracking-tight text-white uppercase sm:text-2xl">
                Latest {gameName} Stories
              </h2>
              <Link
                href={`/news?game=${gameSlug}`}
                className="font-mono text-[11px] font-bold text-[#9CA3AF] uppercase hover:text-white"
              >
                All News →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {articles.slice(0, 3).map((a) => (
                <Link
                  key={a.id}
                  href={`/news/${a.slug}`}
                  className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101014] text-white transition hover:-translate-y-0.5 hover:border-white/[0.22]"
                >
                  <div className="aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0B10]">
                    <Media
                      src={a.coverImageUrl}
                      alt={a.title}
                      fallbackText={a.category}
                      className="h-full w-full"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className={`font-bold tracking-wider uppercase ${theme.textClass}`}>
                        {a.category}
                      </span>
                      {a.publishedAt && (
                        <span className="text-[#71717A]">
                          · {formatDateShort(a.publishedAt)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 font-heading text-sm font-black tracking-tight text-white uppercase group-hover:text-amber-100 sm:text-base">
                      {a.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
