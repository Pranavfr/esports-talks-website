import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import {
  getPlayersList,
  getPublishedArticles,
  getTeamRankings,
  getTeamsList,
  getTournamentsList,
  getTransfersList,
} from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Card, EmptyState, SectionHeader } from '@/components/ui/primitives'
import { formatDate, formatNumber, formatPrizePool } from '@/lib/format'

export const revalidate = 60

export default async function GameOverviewPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params

  const [tournaments, rankings, articles, transfers, teams, players] =
    await Promise.all([
      getTournamentsList(gameSlug),
      getTeamRankings(gameSlug),
      getPublishedArticles(gameSlug),
      getTransfersList(gameSlug),
      getTeamsList(gameSlug),
      getPlayersList(gameSlug),
    ])

  const teamLogoMap = new Map(teams.map((t) => [t.id, t.logoUrl]))
  const playerPhotoMap = new Map(players.map((p) => [p.slug, p.photoUrl]))

  const quickTiles = [
    { label: 'Tournaments', href: `/${gameSlug}/tournaments` },
    { label: 'Power rankings', href: `/${gameSlug}/rankings` },
    { label: 'Codex', href: `/${gameSlug}/codex` },
    { label: 'Compare players', href: `/${gameSlug}/compare` },
  ]

  const featuredTournaments = tournaments.slice(0, 3)
  const topRankings = rankings.slice(0, 5)
  const latestNews = articles.slice(0, 3)
  const recentTransfers = transfers.slice(0, 5)

  return (
    <div className="space-y-8">
      {/* 4 Quick-link Row Buttons */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickTiles.map((tile) => (
          <Link key={tile.href} href={tile.href} className="group block">
            <Card
              hover
              className="flex min-h-[52px] items-center justify-between px-4 py-3"
            >
              <span className="font-display text-sm font-semibold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                {tile.label}
              </span>
              <ArrowRight
                className="h-4 w-4 text-[#9AA6BF] transition group-hover:translate-x-0.5 group-hover:text-[var(--game-accent,#C6F135)]"
                aria-hidden="true"
              />
            </Card>
          </Link>
        ))}
      </section>

      {/* Featured Tournaments */}
      <section className="space-y-4">
        <SectionHeader
          title="Featured tournaments"
          href={`/${gameSlug}/tournaments`}
          linkLabel="All"
        />
        {featuredTournaments.length === 0 ? (
          <EmptyState
            title="No tournaments tracked yet"
            description="Tournaments for this title will appear here once scheduled."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {featuredTournaments.map((t) => {
              const prize =
                t.prizePoolInr > 0
                  ? formatPrizePool(t.prizePoolInr, 'INR')
                  : t.prizePoolUsd > 0
                    ? formatPrizePool(t.prizePoolUsd, 'USD')
                    : 'TBA'
              return (
                <Link
                  key={t.id}
                  href={`/${gameSlug}/tournaments/${t.slug}`}
                  className="group block"
                >
                  <Card hover className="flex h-full flex-col overflow-hidden">
                    <Media
                      src={t.bannerUrl || t.logoUrl}
                      alt={t.name}
                      slug={t.slug}
                      fallbackText={t.shortName}
                      variant="banner"
                      className="aspect-[16/9] w-full rounded-none"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                    <div className="space-y-1 p-4">
                      <h3 className="line-clamp-1 font-display text-base font-bold text-[#E8ECF4] group-hover:text-[var(--game-accent,#C6F135)]">
                        {t.name}
                      </h3>
                      <p className="text-xs text-[#9AA6BF]">
                        {t.tier} · {prize} · {t.status}
                      </p>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* 2-Col Split: Team Rankings + Latest News */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Team Rankings */}
        <Card className="flex flex-col overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#232B3D] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#E8ECF4]">
              Team rankings
            </h2>
            <Link
              href={`/${gameSlug}/rankings`}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
            >
              <span>Full table</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex-1 px-5 py-2">
            {topRankings.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#9AA6BF]">
                No rankings published yet.
              </p>
            ) : (
              <div className="divide-y divide-[#232B3D]">
                {topRankings.map((r) => {
                  const delta =
                    r.previousRank !== null ? r.previousRank - r.rank : 0
                  return (
                    <Link
                      key={r.teamId}
                      href={`/${gameSlug}/teams/${r.teamSlug}`}
                      className="group grid min-h-[52px] w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 font-mono text-xs font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                          #{r.rank}
                        </span>
                        <Media
                          src={teamLogoMap.get(r.teamId) ?? null}
                          alt={r.teamName}
                          slug={r.teamSlug}
                          fallbackText={r.teamTag}
                          variant="logo"
                          className="h-7 w-7 shrink-0"
                          sizes="28px"
                        />
                        <span className="rounded bg-[#1C2333] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#9AA6BF]">
                          {r.teamTag}
                        </span>
                      </div>

                      <span className="truncate font-semibold text-[#E8ECF4] transition group-hover:text-[var(--game-accent,#C6F135)]">
                        {r.teamName}
                      </span>

                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-[#E8ECF4]">
                          {formatNumber(r.points)} pts
                        </span>
                        <span
                          className={`min-w-[28px] rounded px-1.5 py-0.5 text-center text-[11px] font-semibold ${
                            delta > 0
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : delta < 0
                                ? 'bg-[#FF5A36]/15 text-[#FF876C]'
                                : 'bg-[#1C2333] text-[#9AA6BF]'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta < 0 ? delta : '—'}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Latest News */}
        <Card className="flex flex-col overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#232B3D] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#E8ECF4]">
              Latest news
            </h2>
            <Link
              href={`/news?game=${encodeURIComponent(gameSlug)}`}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
            >
              <span>All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-1 flex-col justify-center px-5 py-2">
            {latestNews.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#9AA6BF]">
                No articles published for this title yet.
              </p>
            ) : (
              <div className="divide-y divide-[#232B3D]">
                {latestNews.map((a) => (
                  <Link
                    key={a.id}
                    href={`/news/${a.slug}`}
                    className="group grid min-h-[52px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Media
                        src={a.coverImageUrl}
                        alt={a.title}
                        slug={a.slug}
                        fallbackText={a.category}
                        variant="cover"
                        className="h-9 w-12 shrink-0 rounded-[8px]"
                        sizes="48px"
                      />
                      <span className="shrink-0 rounded bg-[#1C2333] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                        {a.category}
                      </span>
                      <span className="truncate font-medium text-[#E8ECF4] transition group-hover:text-[var(--game-accent,#C6F135)]">
                        {a.title}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#9AA6BF]">
                      {formatDate(a.publishedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Rostermania · recent moves */}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="font-display text-base font-bold text-[#E8ECF4]">
            Rostermania · recent moves
          </h2>
          <Link
            href={`/${gameSlug}/transfers`}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
          >
            <span>Wire</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentTransfers.length === 0 ? (
          <EmptyState title="No transfers recorded yet" />
        ) : (
          <div className="divide-y divide-[#232B3D]">
            {recentTransfers.map((tr) => (
              <div
                key={tr.id}
                className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Media
                    src={playerPhotoMap.get(tr.playerSlug) ?? null}
                    alt={tr.playerIgn}
                    slug={tr.playerSlug || tr.id}
                    fallbackText={tr.playerIgn}
                    variant="photo"
                    className="h-8 w-8 shrink-0"
                    sizes="32px"
                  />
                  <div className="min-w-0">
                    <span className="font-semibold text-[#E8ECF4]">
                      {tr.playerIgn}
                    </span>
                    <span className="ml-2 text-xs text-[#9AA6BF]">
                      {tr.fromTeamName ?? 'Free Agent'} →{' '}
                      {tr.toTeamName ?? 'Free Agent'}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold capitalize text-[var(--game-accent,#C6F135)]">
                  {tr.transferType}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
