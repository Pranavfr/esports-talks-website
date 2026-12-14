import Link from 'next/link'
import { ArrowRight, Tv, Users, BookOpen, Trophy, ArrowLeftRight } from 'lucide-react'
import {
  cachedShellData,
  cachedHomeSections,
  cachedTournamentsList,
  cachedPublishedArticles,
  cachedTeamRankings,
  cachedTransfersList,
} from '@/lib/cache'
import { HeroSearchButton } from '@/components/home/HeroSearchButton'
import { GameCard } from '@/components/home/GameCard'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 60

export default async function HomePage() {
  const [shell, homeSections, tournaments, articles, transfers] =
    await Promise.all([
      cachedShellData(),
      cachedHomeSections(),
      cachedTournamentsList(),
      cachedPublishedArticles(),
      cachedTransfersList(),
    ])

  const defaultGameSlug = shell.games[0]?.slug ?? 'bgmi'
  const rankings = await cachedTeamRankings(defaultGameSlug)
  const featuredGames = shell.games.slice(0, 6)

  const liveTournaments = tournaments.filter((t) => t.status === 'live').slice(0, 3)
  const upcomingTournaments = tournaments
    .filter((t) => t.status === 'upcoming')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 3)

  const latestArticles = articles.slice(0, 4)
  const topTeams = rankings.slice(0, 5)
  const newTransfers = transfers.slice(0, 3)

  const knownKeys = new Set([
    'hero',
    'start_here',
    'live_now',
    'pick_a_game',
    'latest_news',
    'top_teams',
    'new_transfers',
  ])
  const extraSections = homeSections.filter(
    (s) => s.isEnabled && !knownKeys.has(s.sectionKey)
  )

  return (
    <div>
      {/* 1. Hero (full-bleed banner visible behind transparent navbar at top) */}
      <section
        aria-label="Welcome to EsportsTalks"
        className="relative overflow-hidden bg-gradient-to-br from-[#5B2FA3] to-[#3B1D6E] pt-28 pb-20 text-white sm:pt-36 sm:pb-24"
      >
        {shell.settings.heroBannerUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shell.settings.heroBannerUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#1E1633]/45 via-[#2A1556]/35 to-[#3B1D6E]/65"
            />
          </>
        )}
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl">
              {shell.settings.heroHeadline || 'Esports, explained simply.'}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed font-medium text-white drop-shadow-sm sm:text-lg">
              {shell.settings.heroSubheadline ||
                'Every player, team, tournament and rank in one place, with plain-language summaries.'}
            </p>
            <HeroSearchButton />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* 2. Start-here cards (overlapping hero by 32px) */}
        <section
          aria-label="Start here"
          className="relative z-20 -mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
        >
          <Link
            href="/live"
            className="et-card group flex items-center gap-4 bg-white p-5 shadow-md transition hover:-translate-y-0.5 hover:border-[#5B2FA3] hover:shadow-lg"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#991B1B]">
              <Tv className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                Watch what is live now
              </p>
              <p className="mt-0.5 text-xs text-[#5F5875]">
                Official streams and live scoreboards
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#5F5875] group-hover:text-[#5B2FA3]" aria-hidden="true" />
          </Link>

          <Link
            href="/players"
            className="et-card group flex items-center gap-4 bg-white p-5 shadow-md transition hover:-translate-y-0.5 hover:border-[#5B2FA3] hover:shadow-lg"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EDE6FA] text-[#5B2FA3]">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                Look someone up
              </p>
              <p className="mt-0.5 text-xs text-[#5F5875]">
                Player profiles, rosters, and sensitivity settings
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#5F5875] group-hover:text-[#5B2FA3]" aria-hidden="true" />
          </Link>

          <Link
            href={`/${defaultGameSlug}/codex`}
            className="et-card group flex items-center gap-4 bg-white p-5 shadow-md transition hover:-translate-y-0.5 hover:border-[#5B2FA3] hover:shadow-lg sm:col-span-2 lg:col-span-1"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                Learn a game
              </p>
              <p className="mt-0.5 text-xs text-[#5F5875]">
                Weapons, maps, and terms in plain English
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#5F5875] group-hover:text-[#5B2FA3]" aria-hidden="true" />
          </Link>
        </section>

        {/* 3. Live now (or Next up if none live) */}
        {(liveTournaments.length > 0 || upcomingTournaments.length > 0) && (
          <section aria-label={liveTournaments.length > 0 ? 'Live now' : 'Next up'} className="mt-10">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-[#2A1556]">
                {liveTournaments.length > 0 ? 'Live now' : 'Next up'}
              </h2>
              <Link
                href={`/${defaultGameSlug}/tournaments`}
                className="text-sm font-semibold text-[#5B2FA3] hover:underline"
              >
                All tournaments →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(liveTournaments.length > 0 ? liveTournaments : upcomingTournaments).map((t) => {
                const leader = t.standings?.[0]?.teamName ?? null
                return (
                  <Link
                    key={t.id}
                    href={tournamentProfileHref(t.gameSlug, t.slug)}
                    className="et-card group flex flex-col justify-between overflow-hidden transition hover:-translate-y-0.5 hover:border-[#5B2FA3] hover:shadow-md"
                  >
                    <div>
                      <Media
                        src={t.bannerUrl || t.logoUrl}
                        alt={t.name}
                        fallbackText={t.shortName || t.name}
                        className="aspect-video w-full"
                        imgClassName="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                        rounded="none"
                      />
                      <div className="p-5 pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <StatusPill status={t.status} />
                          <span className="text-xs font-semibold uppercase text-[#5F5875]">
                            {t.gameSlug}
                          </span>
                        </div>
                        <h3 className="mt-3 font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                          {t.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#5F5875]">
                          {t.formatSummary || t.tier}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[#E4DCF4] px-5 py-3 text-xs text-[#5F5875]">
                      {leader ? (
                        <span>
                          Leader: <strong className="text-[#1E1633]">{leader}</strong>
                        </span>
                      ) : (
                        <span>
                          Starts {formatDateShort(t.startsAt) ?? 'Soon'}
                        </span>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* 4. Pick a game */}
        <section aria-label="Pick a game" className="mt-12">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#2A1556]">Pick a game</h2>
              <p className="mt-1 text-sm text-[#5F5875]">
                Explore players, teams, and tournaments in a featured game.
              </p>
            </div>
            <Link
              href="/games"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#5B2FA3] px-4 text-sm font-semibold text-white transition hover:bg-[#3B1D6E]"
            >
              View all games
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {shell.games.length === 0 ? (
            <EmptyState
              title="No active games yet"
              description="Games will appear here once configured."
              actionLabel="Browse Glossary"
              actionHref="/glossary"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
              {featuredGames.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          )}
        </section>

        {/* 5 & 6. Latest news + Right rail (Top teams & New transfers) */}
        <section aria-label="Latest news and rankings" className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-[#2A1556]">Latest news</h2>
              <Link
                href="/news"
                className="text-sm font-semibold text-[#5B2FA3] hover:underline"
              >
                All news →
              </Link>
            </div>

            {latestArticles.length === 0 ? (
              <EmptyState
                title="No articles published yet"
                description="Stories, match recaps, and explainers will appear here."
                actionLabel="Browse Players"
                actionHref="/players"
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {latestArticles.map((article, idx) => (
                  <Link
                    key={article.id}
                    href={`/news/${article.slug}`}
                    className="et-card group overflow-hidden transition hover:border-[#5B2FA3]"
                  >
                    <Media
                      src={article.coverImageUrl}
                      alt={article.title}
                      fallbackText={article.category}
                      priority={idx === 0}
                      className="aspect-video w-full"
                      imgClassName="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                      rounded="none"
                    />
                    <div className="p-4">
                      <span className="inline-block rounded-full bg-[#EDE6FA] px-2.5 py-0.5 text-xs font-semibold text-[#5B2FA3]">
                        {article.category}
                      </span>
                      <h3 className="mt-2 line-clamp-2 font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                        {article.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <aside aria-label="Rankings and transfers" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-1 lg:self-start">
            {/* Top teams */}
            <div className="et-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#5B2FA3]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-[#2A1556]">Top teams</h2>
                </div>
                <Link
                  href={`/${defaultGameSlug}/rankings`}
                  className="text-xs font-semibold text-[#5B2FA3] hover:underline"
                >
                  Full table →
                </Link>
              </div>
              {topTeams.length === 0 ? (
                <p className="text-sm text-[#5F5875]">Rankings updating soon.</p>
              ) : (
                <ul className="divide-y divide-[#E4DCF4]">
                  {topTeams.map((row) => (
                    <li key={row.teamId} className="flex items-center justify-between py-2.5 text-sm">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-5 font-bold tabular-nums text-[#5F5875]">
                          #{row.rank}
                        </span>
                        <Link
                          href={teamProfileHref(defaultGameSlug, row.teamSlug)}
                          className="truncate font-semibold text-[#2A1556] hover:text-[#5B2FA3]"
                        >
                          {row.teamName}
                        </Link>
                      </div>
                      <span className="ml-2 shrink-0 font-bold tabular-nums text-[#5B2FA3]">
                        {row.points} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* New transfers */}
            <div className="et-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 text-[#5B2FA3]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-[#2A1556]">New transfers</h2>
                </div>
                <Link
                  href={`/${defaultGameSlug}/transfers`}
                  className="text-xs font-semibold text-[#5B2FA3] hover:underline"
                >
                  All moves →
                </Link>
              </div>
              {newTransfers.length === 0 ? (
                <p className="text-sm text-[#5F5875]">No recent transfers.</p>
              ) : (
                <ul className="divide-y divide-[#E4DCF4]">
                  {newTransfers.map((tr) => (
                    <li key={tr.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={playerProfileHref(tr.gameSlug, tr.playerSlug)}
                          className="truncate text-sm font-bold text-[#2A1556] hover:text-[#5B2FA3]"
                        >
                          {tr.playerIgn}
                        </Link>
                        <StatusPill status={tr.credibility} />
                      </div>
                      <p className="mt-1 truncate text-xs text-[#5F5875]">
                        {tr.fromTeamName ?? 'Free Agent'} → {tr.toTeamName ?? 'Free Agent'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </section>

        {/* Extra CMS-configured home_sections */}
        {extraSections.map((sec) => (
          <section key={sec.id} className="et-card mt-10 p-6">
            <h2 className="text-lg font-bold text-[#2A1556]">{sec.title}</h2>
            {sec.subtitle && (
              <p className="mt-1 text-sm text-[#5F5875]">{sec.subtitle}</p>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}
