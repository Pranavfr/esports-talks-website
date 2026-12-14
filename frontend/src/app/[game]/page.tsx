import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Trophy, BarChart3, BookOpen, GitCompare } from 'lucide-react'
import {
  cachedShellData,
  cachedTournamentsList,
  cachedTeamRankings,
  cachedTransfersList,
  cachedPublishedArticles,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { InShort } from '@/components/wiki/InShort'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateShort, formatPrizePool } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'
import { getGameEngineMeta } from '@esportstalks/backend'

export const revalidate = 60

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

  const engineMeta = getGameEngineMeta(game.engineType)
  const liveCount = tournaments.filter((t) => t.status === 'live').length
  const topTeam = rankings[0]?.teamName ?? null

  const featuredTournaments = [
    ...tournaments.filter((t) => t.isFeatured),
    ...tournaments.filter((t) => !t.isFeatured),
  ].slice(0, 3)

  return (
    <div className="mx-auto max-w-[1240px] space-y-8 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: game.shortName || game.name }]} />

      {/* 1. InShort */}
      <InShort
        clauses={[
          `${game.name} is a ${engineMeta.shortLabel} game.`,
          liveCount > 0
            ? `${liveCount} tournament${liveCount > 1 ? 's are' : ' is'} running.`
            : `${tournaments.length} tournaments tracked.`,
          topTeam ? `${topTeam} is ranked #1.` : null,
        ]}
      />

      {/* 3. Four quick-link tiles */}
      <section aria-label="Quick links" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href={`/${gameSlug}/tournaments`}
          className="et-card group p-5 transition hover:border-[#5B2FA3]"
        >
          <Trophy className="h-5 w-5 text-[#5B2FA3]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
            Tournaments
          </h2>
          <p className="mt-1 text-xs text-[#5F5875]">
            Live scores, brackets, and schedules
          </p>
        </Link>

        <Link
          href={`/${gameSlug}/rankings`}
          className="et-card group p-5 transition hover:border-[#5B2FA3]"
        >
          <BarChart3 className="h-5 w-5 text-[#5B2FA3]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
            Rankings
          </h2>
          <p className="mt-1 text-xs text-[#5F5875]">
            Top teams and players by recent points
          </p>
        </Link>

        <Link
          href={`/${gameSlug}/codex`}
          className="et-card group p-5 transition hover:border-[#5B2FA3]"
        >
          <BookOpen className="h-5 w-5 text-[#5B2FA3]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
            Codex
          </h2>
          <p className="mt-1 text-xs text-[#5F5875]">
            Weapons, maps, and terms explained simply
          </p>
        </Link>

        <Link
          href={`/${gameSlug}/compare`}
          className="et-card group p-5 transition hover:border-[#5B2FA3]"
        >
          <GitCompare className="h-5 w-5 text-[#5B2FA3]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
            Compare
          </h2>
          <p className="mt-1 text-xs text-[#5F5875]">
            Side-by-side head-to-head player stats
          </p>
        </Link>
      </section>

      {/* 4. Featured tournaments */}
      <section aria-label="Featured tournaments">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#2A1556]">
            Featured tournaments
          </h2>
          <Link
            href={`/${gameSlug}/tournaments`}
            className="text-sm font-semibold text-[#5B2FA3] hover:underline"
          >
            All tournaments →
          </Link>
        </div>
        {featuredTournaments.length === 0 ? (
          <EmptyState
            title="No tournaments yet"
            description="Tournaments for this game will appear here."
            actionLabel="Browse News"
            actionHref="/news"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {featuredTournaments.map((t) => {
              const prize = formatPrizePool(t.prizePoolInr, t.prizePoolUsd)
              return (
                <Link
                  key={t.id}
                  href={tournamentProfileHref(gameSlug, t.slug)}
                  className="et-card group overflow-hidden transition hover:border-[#5B2FA3]"
                >
                  <Media
                    src={t.bannerUrl || t.logoUrl}
                    alt={t.name}
                    fallbackText={t.shortName || t.name}
                    className="aspect-video w-full"
                    rounded="none"
                  />
                  <div className="p-4">
                    <StatusPill status={t.status} />
                    <h3 className="mt-2 font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                      {t.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#5F5875]">
                      {[t.tier, prize].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* 5. Two columns: Top teams | Recent transfers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-label="Top teams" className="et-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#2A1556]">Top teams</h2>
            <Link
              href={`/${gameSlug}/rankings`}
              className="text-xs font-semibold text-[#5B2FA3] hover:underline"
            >
              Full rankings →
            </Link>
          </div>
          {rankings.length === 0 ? (
            <p className="text-sm text-[#5F5875]">No rankings published yet.</p>
          ) : (
            <ul className="divide-y divide-[#E4DCF4]">
              {rankings.slice(0, 4).map((r) => (
                <li key={r.teamId} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-5 font-bold tabular-nums text-[#5F5875]">
                      #{r.rank}
                    </span>
                    <Link
                      href={teamProfileHref(gameSlug, r.teamSlug)}
                      className="font-bold text-[#2A1556] hover:text-[#5B2FA3]"
                    >
                      {r.teamName}
                    </Link>
                  </div>
                  <span className="font-bold tabular-nums text-[#5B2FA3]">
                    {r.points} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Recent transfers" className="et-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#2A1556]">
              Recent transfers
            </h2>
            <Link
              href={`/${gameSlug}/transfers`}
              className="text-xs font-semibold text-[#5B2FA3] hover:underline"
            >
              All transfers →
            </Link>
          </div>
          {transfers.length === 0 ? (
            <p className="text-sm text-[#5F5875]">No recent transfers.</p>
          ) : (
            <ul className="divide-y divide-[#E4DCF4]">
              {transfers.slice(0, 4).map((tr) => (
                <li key={tr.id} className="py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={playerProfileHref(gameSlug, tr.playerSlug)}
                      className="font-bold text-[#2A1556] hover:text-[#5B2FA3]"
                    >
                      {tr.playerIgn}
                    </Link>
                    <StatusPill status={tr.credibility} />
                  </div>
                  <p className="mt-0.5 text-xs text-[#5F5875]">
                    {tr.fromTeamName ?? 'Free Agent'} → {tr.toTeamName ?? 'Free Agent'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 6. Latest news for this game */}
      <section aria-label="Latest news">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#2A1556]">
            Latest {game.shortName} news
          </h2>
          <Link
            href={`/news?game=${gameSlug}`}
            className="text-sm font-semibold text-[#5B2FA3] hover:underline"
          >
            All news →
          </Link>
        </div>
        {articles.length === 0 ? (
          <EmptyState
            title="No articles for this game yet"
            description="Check out all news across EsportsTalks."
            actionLabel="All news"
            actionHref="/news"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {articles.slice(0, 3).map((a) => (
              <Link
                key={a.id}
                href={`/news/${a.slug}`}
                className="et-card group overflow-hidden transition hover:border-[#5B2FA3]"
              >
                <Media
                  src={a.coverImageUrl}
                  alt={a.title}
                  fallbackText={a.category}
                  className="aspect-video w-full"
                  rounded="none"
                />
                <div className="p-4">
                  <span className="text-xs font-semibold text-[#5B2FA3]">
                    {a.category}
                  </span>
                  <h3 className="mt-1 line-clamp-2 font-heading text-base font-bold text-[#2A1556] group-hover:text-[#5B2FA3]">
                    {a.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#5F5875]">
                    {formatDateShort(a.publishedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
