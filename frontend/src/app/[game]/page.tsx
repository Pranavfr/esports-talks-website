import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, ArrowUpRight, Trophy, BarChart3, BookOpen, GitCompare } from 'lucide-react'
import {
  cachedShellData,
  cachedTournamentsList,
  cachedTeamRankings,
  cachedTransfersList,
  cachedPublishedArticles,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { GameArsenalStrip } from '@/components/game/GameArsenalStrip'
import { GameAtmosphere } from '@/components/game/GameAtmosphere'
import { getGameCardTheme } from '@/lib/game-theme'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game: gameSlug } = await params
  const shell = await cachedShellData()
  const game = shell.games.find((g) => g.slug === gameSlug)
  if (!game) return { title: 'Game not found' }

  return {
    title: `${game.name} — Tournaments, Rankings & Guides`,
    description:
      game.description ||
      `Live ${game.name} tournaments, team rankings, players, transfers, and Codex.`,
    openGraph: {
      title: game.name,
      images: game.bannerUrl
        ? [game.bannerUrl]
        : game.logoUrl
          ? [game.logoUrl]
          : ['/logo.png'],
    },
  }
}

export default async function GameOverviewPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const [shell, tournaments, rankings, transfers, articles] = await Promise.all([
    cachedShellData(),
    cachedTournamentsList(gameSlug),
    cachedTeamRankings(gameSlug),
    cachedTransfersList(gameSlug),
    cachedPublishedArticles(gameSlug),
  ])

  const game = shell.games.find((g) => g.slug === gameSlug)
  if (!game) notFound()

  const featuredTournaments = [
    ...tournaments.filter((t) => t.isFeatured),
    ...tournaments.filter((t) => !t.isFeatured),
  ]
  const leadTournament = featuredTournaments[0] ?? null
  const moreTournaments = featuredTournaments.slice(1, 4)

  const maxTeamPoints = rankings[0]?.points ? Math.max(rankings[0].points, 1) : 1
  const theme = getGameCardTheme(gameSlug)

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-3.5 py-6 sm:px-6 lg:px-8">
      <div className="[&_a]:text-[#C4B5FD] [&_span]:text-[#9CA3AF]">
        <Breadcrumbs items={[{ label: game.shortName || game.name }]} />
      </div>

      {/* Real In-Game Weapons / Agents / Heroes / Legends Showcase Strip (from D1 Codex) */}
      <GameArsenalStrip
        gameSlug={gameSlug}
        gameName={game.shortName || game.name}
      />

      {/* 1. Asymmetric Spotlight Row: Lead Tournament (Left) + 2x2 Game Command Tiles (Right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        {leadTournament ? (
          <Link
            href={tournamentProfileHref(gameSlug, leadTournament.slug)}
            className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white shadow-xl transition hover:border-[#A855F7]"
          >
            {leadTournament.bannerUrl &&
            leadTournament.bannerUrl !== '/hero-banner.png' ? (
              <Media
                src={leadTournament.bannerUrl}
                alt={leadTournament.name}
                fallbackText={leadTournament.shortName || leadTournament.name}
                priority
                className="aspect-[16/7] w-full border-b border-white/10"
                imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
                rounded="none"
              />
            ) : leadTournament.logoUrl ? (
              <div className="relative flex aspect-[16/7] w-full items-center justify-center overflow-hidden border-b border-white/[0.08] bg-[#0B0B10] p-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={theme.backdrop}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(120deg, rgba(11,11,16,0.85) 0%, ${theme.washRgba} 100%)`,
                  }}
                />
                <GameAtmosphere gameSlug={gameSlug} intensity="bold" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={leadTournament.logoUrl}
                  alt={leadTournament.name}
                  className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)] transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            ) : (
              <Media
                src="/Tournament Pass and Trophy.jpg"
                alt={leadTournament.name}
                fallbackText={leadTournament.shortName || leadTournament.name}
                priority
                className="aspect-[16/7] w-full border-b border-white/10"
                imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
                rounded="none"
              />
            )}

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusPill status={leadTournament.status} />
                  <span className="rounded-md bg-[#5B2FA3] px-2 py-0.5 font-mono text-[10px] font-bold text-white uppercase">
                    {leadTournament.tier}
                  </span>
                </div>
                <span className="font-mono text-xs text-white/65">
                  {formatPrizePool(
                    leadTournament.prizePoolInr,
                    leadTournament.prizePoolUsd
                  ) ??
                    formatDateShort(leadTournament.startsAt) ??
                    'Featured Event'}
                </span>
              </div>
              <h2 className="mt-3 font-heading text-xl font-extrabold text-white group-hover:text-[#C4A8FF] sm:text-2xl">
                {leadTournament.name}
              </h2>
              {leadTournament.formatSummary && (
                <p className="mt-1 line-clamp-1 text-xs text-white/70">
                  {leadTournament.formatSummary}
                </p>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs font-bold text-[#C4A8FF]">
                <span>Open Standings &amp; Brackets</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        ) : (
          <div className="flex flex-col justify-center rounded-2xl border border-white/[0.08] bg-[#111115] p-8 text-white">
            <span className="font-mono text-xs font-bold tracking-widest text-[#C4A8FF] uppercase">
              {game.shortName} Hub
            </span>
            <h2 className="mt-2 font-heading text-2xl font-extrabold text-white">
              {game.name} Command Center
            </h2>
            <p className="mt-2 text-sm text-white/75">
              Explore live rosters, power rankings, codex guides, and player comparisons.
            </p>
          </div>
        )}

        {/* Right: 2x2 Compact Game Command Tiles */}
        <div className="grid grid-cols-2 gap-3.5">
          <Link
            href={`/${gameSlug}/tournaments`}
            className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#111115]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15151A] text-[#C4A8FF]">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-mono text-xs font-bold text-white/60 tabular-nums">
                {tournaments.length}
              </span>
            </div>
            <div className="mt-4">
              <h2 className="font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF]">
                Tournaments
              </h2>
              <p className="mt-0.5 text-xs text-white/65">
                Brackets &amp; standings
              </p>
            </div>
          </Link>

          <Link
            href={`/${gameSlug}/rankings`}
            className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#111115]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15151A] text-[#C4A8FF]">
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-mono text-xs font-bold text-white/60 tabular-nums">
                {rankings.length}
              </span>
            </div>
            <div className="mt-4">
              <h2 className="font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF]">
                Power Rankings
              </h2>
              <p className="mt-0.5 text-xs text-white/65">
                Teams &amp; fraggers
              </p>
            </div>
          </Link>

          <Link
            href={`/${gameSlug}/codex`}
            className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#111115]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-white/40 group-hover:text-white" />
            </div>
            <div className="mt-4">
              <h2 className="font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF]">
                Game Codex
              </h2>
              <p className="mt-0.5 text-xs text-white/65">
                Weapons, maps &amp; rules
              </p>
            </div>
          </Link>

          <Link
            href={`/${gameSlug}/compare`}
            className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white transition hover:-translate-y-0.5 hover:border-[#A855F7] hover:bg-[#111115]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15151A] text-[#C4A8FF]">
                <GitCompare className="h-5 w-5" aria-hidden="true" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-white/40 group-hover:text-white" />
            </div>
            <div className="mt-4">
              <h2 className="font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF]">
                Compare Pros
              </h2>
              <p className="mt-0.5 text-xs text-white/65">
                1v1 stats &amp; sensitivity
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* 2. More Tournaments Row (if > 1) */}
      {moreTournaments.length > 0 && (
        <section aria-label="More tournaments">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-xl font-extrabold text-white">
              More {game.shortName} Tournaments
            </h2>
            <Link
              href={`/${gameSlug}/tournaments`}
              className="text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
            >
              All tournaments →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {moreTournaments.map((t) => {
              const hasRealBanner = Boolean(
                t.bannerUrl && t.bannerUrl !== '/hero-banner.png'
              )
              return (
                <Link
                  key={t.id}
                  href={tournamentProfileHref(gameSlug, t.slug)}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white transition hover:-translate-y-0.5 hover:border-[#A855F7]"
                >
                  {hasRealBanner ? (
                    <Media
                      src={t.bannerUrl}
                      alt={t.name}
                      fallbackText={t.shortName || t.name}
                      className="aspect-video w-full border-b border-white/10"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  ) : t.logoUrl ? (
                    <div className="flex aspect-video w-full items-center justify-center border-b border-white/10 bg-[#120926] p-6">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={t.logoUrl}
                        alt={t.name}
                        className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <Media
                      src="/Tournament Pass and Trophy.jpg"
                      alt={t.name}
                      fallbackText={t.shortName || t.name}
                      className="aspect-video w-full border-b border-white/10"
                      imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      rounded="none"
                    />
                  )}
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={t.status} />
                      <span className="font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                        {t.tier}
                      </span>
                    </div>
                    <h3 className="mt-2.5 line-clamp-1 font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF]">
                      {t.name}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-white/65">
                      {formatPrizePool(t.prizePoolInr, t.prizePoolUsd) ??
                        formatDateShort(t.startsAt) ??
                        'Schedule TBA'}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* 3. Rankings (with momentum bars) + Rostermania */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label="Top ranked teams"
          className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-extrabold text-white">
              Top Ranked Teams
            </h2>
            <Link
              href={`/${gameSlug}/rankings`}
              className="text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
            >
              Full board →
            </Link>
          </div>
          {rankings.length === 0 ? (
            <p className="text-sm text-white/65">Rankings updating soon.</p>
          ) : (
            <div className="space-y-3">
              {rankings.slice(0, 5).map((r) => {
                const pct = Math.max(12, Math.round((r.points / maxTeamPoints) * 100))
                return (
                  <Link
                    key={r.teamId}
                    href={teamProfileHref(gameSlug, r.teamSlug)}
                    className="group block rounded-xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-[#A855F7]"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-7 items-center justify-center rounded-md font-mono text-xs font-extrabold tabular-nums ${
                            r.rank === 1
                              ? 'bg-amber-400 text-[#190D33]'
                              : 'bg-white/10 text-[#C4A8FF]'
                          }`}
                        >
                          #{r.rank}
                        </span>
                        <span className="truncate font-heading font-bold text-white group-hover:text-[#C4A8FF]">
                          {r.teamName}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-emerald-300">
                        {r.points} pts
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#C084FC]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        <section
          aria-label="Recent transfers"
          className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-extrabold text-white">
              Rostermania Moves
            </h2>
            <Link
              href={`/${gameSlug}/transfers`}
              className="text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
            >
              All transfers →
            </Link>
          </div>
          {transfers.length === 0 ? (
            <p className="text-sm text-white/65">No recent transfers.</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {transfers.slice(0, 4).map((tr) => (
                <li key={tr.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={playerProfileHref(tr.gameSlug, tr.playerSlug)}
                      className="truncate font-heading text-sm font-bold text-white hover:text-[#C4A8FF]"
                    >
                      {tr.playerIgn}
                    </Link>
                    <StatusPill status={tr.credibility} />
                  </div>
                  <p className="mt-1 truncate text-xs text-white/70">
                    {tr.fromTeamName ?? 'Free Agent'} ➔ {tr.toTeamName ?? 'Free Agent'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 4. Game News */}
      {articles.length > 0 && (
        <section aria-label={`${game.shortName} news`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-xl font-extrabold text-white">
              Latest {game.shortName} Stories
            </h2>
            <Link
              href={`/news?game=${gameSlug}`}
              className="text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
            >
              All news →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 3).map((a) => (
              <Link
                key={a.id}
                href={`/news/${a.slug}`}
                className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] text-white transition hover:border-[#A855F7]"
              >
                <Media
                  src={a.coverImageUrl}
                  alt={a.title}
                  fallbackText={a.category}
                  className="aspect-video w-full border-b border-white/10"
                  imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  rounded="none"
                />
                <div className="p-4">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                    {a.category}
                  </span>
                  <h3 className="mt-1 line-clamp-2 font-heading text-sm font-bold text-white group-hover:text-[#C4A8FF]">
                    {a.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
