import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeftRight,
  ChevronRight,
  Gamepad2,
  Map as MapIcon,
  Newspaper,
  Shield,
  Trophy,
  Users,
} from 'lucide-react'
import {
  getGameEngineMeta,
  getPublicShellData,
  getTournamentsList,
  getTeamRankings,
  getTransfersList,
  getPublishedArticles,
  getTeamsList,
  getPlayersList,
} from '@esportstalks/backend'
import { PhotoGallerySection } from '@/components/photo-gallery-section'

export const revalidate = 60

export default async function GameOverviewPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game } = await params
  const [shell, tournaments, rankings, transfers, articles, teams, players] =
    await Promise.all([
      getPublicShellData(),
      getTournamentsList(game),
      getTeamRankings(game),
      getTransfersList(game),
      getPublishedArticles(game),
      getTeamsList(game),
      getPlayersList(game),
    ])

  const gameInfo = shell.games.find((g) => g.slug === game)
  if (!gameInfo) notFound()

  const subLinks = [
    { label: 'Tournaments', href: `/${game}/tournaments` },
    { label: 'Rankings', href: `/${game}/rankings` },
    { label: 'Teams', href: `/${game}/teams` },
    { label: 'Players', href: `/${game}/players` },
    { label: 'Transfers', href: `/${game}/transfers` },
    { label: 'Codex / Wiki', href: `/${game}/codex` },
    { label: 'Compare', href: `/${game}/compare` },
  ]

  const roles = gameInfo.rolesSchema ?? []
  const maps = gameInfo.mapPool ?? []

  return (
    <div className="space-y-6">
      {/* Game Hero Poster & Info Banner */}
      <section
        className="relative overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0E071D]"
        style={{
          backgroundImage: gameInfo.bannerUrl
            ? undefined
            : 'repeating-linear-gradient(-45deg, rgba(168,85,247,0.035) 0px, rgba(168,85,247,0.035) 1px, transparent 1px, transparent 10px)',
        }}
      >
        {gameInfo.bannerUrl && (
          <div className="relative h-44 w-full overflow-hidden border-b border-purple-500/20 sm:h-56">
            <img
              src={gameInfo.bannerUrl}
              alt={`${gameInfo.name} poster`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E071D] via-[#0E071D]/45 to-transparent" />
          </div>
        )}

        <div className="relative p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {gameInfo.logoUrl ? (
              <img
                src={gameInfo.logoUrl}
                alt={gameInfo.name}
                className="h-20 w-20 shrink-0 rounded-2xl border border-purple-400/35 bg-[#090414] object-cover shadow-lg shadow-purple-950/60 sm:h-24 sm:w-24"
              />
            ) : (
              <div
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 bg-[#150B2B] font-display text-xl font-black text-white shadow-lg sm:h-24 sm:w-24"
                style={{ borderColor: gameInfo.accentColor }}
              >
                {gameInfo.shortName}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
                <span className="inline-flex items-center gap-1.5 rounded bg-purple-600/30 px-2.5 py-0.5 text-purple-200">
                  <Gamepad2 className="h-3 w-3" />
                  {gameInfo.shortName}
                </span>
                <span className="text-purple-300/80">
                  {getGameEngineMeta(gameInfo.engineType).shortLabel}
                </span>
                <span className="rounded bg-white/5 px-2 py-0.5 text-purple-200/80">
                  {gameInfo.regionFocus === 'IN'
                    ? 'India Focus'
                    : gameInfo.regionFocus === 'GLOBAL'
                      ? 'Global'
                      : 'India & Global'}
                </span>
              </div>

              <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
                {gameInfo.name}
              </h1>

              {gameInfo.description && (
                <p className="max-w-3xl text-sm leading-relaxed text-purple-100/80">
                  {gameInfo.description}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {subLinks.map((tab) => (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-500/25 bg-[#150B2B] px-3.5 py-1.5 text-xs font-semibold text-purple-100 transition hover:border-purple-400/60 hover:bg-purple-600 hover:text-white"
                  >
                    <span>{tab.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Stats + Roles + Maps Strip */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-purple-500/20 pt-5 sm:grid-cols-4">
            <div className="rounded-xl border border-purple-500/20 bg-[#090414] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                Tournaments
              </p>
              <p className="mt-1 font-mono text-xl font-black text-white">
                {tournaments.length}
              </p>
            </div>
            <div className="rounded-xl border border-purple-500/20 bg-[#090414] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                Tracked Teams
              </p>
              <p className="mt-1 font-mono text-xl font-black text-white">
                {teams.length}
              </p>
            </div>
            <div className="rounded-xl border border-purple-500/20 bg-[#090414] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                Pro Players
              </p>
              <p className="mt-1 font-mono text-xl font-black text-white">
                {players.length}
              </p>
            </div>
            <div className="rounded-xl border border-purple-500/20 bg-[#090414] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300/70">
                News &amp; Stories
              </p>
              <p className="mt-1 font-mono text-xl font-black text-white">
                {articles.length}
              </p>
            </div>
          </div>

          {(roles.length > 0 || maps.length > 0) && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-purple-500/15 pt-4 sm:grid-cols-2">
              {roles.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
                    <Users className="h-3 w-3 text-purple-400" />
                    Competitive Roles
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {roles.map((r) => (
                      <span
                        key={r}
                        className="rounded-lg border border-purple-500/20 bg-[#090414] px-2.5 py-1 text-[11px] font-semibold text-purple-200"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {maps.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-purple-300/70">
                    <MapIcon className="h-3 w-3 text-purple-400" />
                    Competitive Map Pool
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {maps.map((m) => (
                      <span
                        key={m}
                        className="rounded-lg border border-purple-500/20 bg-[#090414] px-2.5 py-1 text-[11px] font-semibold text-purple-200"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Tournaments + Stories (8 cols) */}
        <div className="space-y-6 lg:col-span-8">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <Trophy className="h-4 w-4 text-purple-400" />
                Tournaments
              </h2>
              <Link
                href={`/${game}/tournaments`}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-purple-300 hover:text-white"
              >
                All tournaments <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {tournaments.length === 0 ? (
              <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm text-purple-200/70">
                No tournaments published for {gameInfo.shortName} yet.
              </div>
            ) : (
              <div className="space-y-3">
                {tournaments.map((t) => (
                  <Link
                    key={t.id}
                    href={`/${game}/tournaments/${t.slug}`}
                    className="block rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5 transition hover:border-purple-400/60 hover:bg-[#120826]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase text-purple-300">
                        {t.tier} · {t.organizer}
                      </span>
                      <span className="rounded-full bg-purple-600/30 px-2.5 py-0.5 text-[10px] font-bold uppercase text-purple-100">
                        {t.status}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                      {t.name}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-purple-200/75">
                      Prize Pool: ₹{t.prizePoolInr.toLocaleString('en-IN')} (≈ $
                      {t.prizePoolUsd.toLocaleString('en-US')})
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <Newspaper className="h-4 w-4 text-purple-400" />
                Latest Stories
              </h2>
              <Link
                href="/news"
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-purple-300 hover:text-white"
              >
                Newsroom <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {articles.length === 0 ? (
              <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm text-purple-200/70">
                No {gameInfo.shortName} articles published yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {articles.map((a) => (
                  <Link
                    key={a.id}
                    href={`/news/${a.slug}`}
                    className="flex flex-col justify-between rounded-2xl border border-purple-500/20 bg-[#0D061B] p-4 transition hover:border-purple-400/50 hover:bg-[#120826]"
                  >
                    <div>
                      {a.coverImageUrl && (
                        <img
                          src={a.coverImageUrl}
                          alt={a.title}
                          className="mb-3 h-32 w-full rounded-xl border border-purple-500/20 object-cover"
                        />
                      )}
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                        {a.category}
                      </span>
                      <h3 className="mt-1 font-display text-sm font-bold text-white">
                        {a.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Top Teams + Recent Transfers (4 cols) */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Shield className="h-4 w-4 text-purple-400" />
                Top Teams
              </h2>
              <Link
                href={`/${game}/rankings`}
                className="text-xs font-semibold text-purple-300 hover:text-white"
              >
                Rankings →
              </Link>
            </div>

            {rankings.length === 0 ? (
              <p className="text-xs text-purple-200/70">
                No rankings published yet.
              </p>
            ) : (
              <div className="divide-y divide-purple-500/15">
                {rankings.slice(0, 6).map((r) => (
                  <Link
                    key={r.teamId}
                    href={`/${game}/teams/${r.teamSlug}`}
                    className="flex items-center justify-between py-2.5 text-sm transition hover:text-purple-300"
                  >
                    <span className="truncate font-semibold text-white">
                      <span className="mr-2 font-mono text-xs text-purple-400">
                        #{r.rank}
                      </span>
                      {r.teamName}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-purple-300">
                      {r.points} pts
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <ArrowLeftRight className="h-4 w-4 text-purple-400" />
                Recent Transfers
              </h2>
              <Link
                href={`/${game}/transfers`}
                className="text-xs font-semibold text-purple-300 hover:text-white"
              >
                View all →
              </Link>
            </div>

            {transfers.length === 0 ? (
              <p className="text-xs text-purple-200/70">
                No transfers recorded for {gameInfo.shortName} yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {transfers.slice(0, 5).map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-xl border border-purple-500/15 bg-[#090414] p-3 text-xs"
                  >
                    <p className="font-bold text-white">{tr.playerIgn}</p>
                    <p className="mt-0.5 text-purple-300">
                      {tr.fromTeamName ?? 'Free Agent'} →{' '}
                      {tr.toTeamName ?? 'Free Agent'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <PhotoGallerySection
        title={`${gameInfo.shortName} Gallery`}
        images={gameInfo.galleryUrls}
      />
    </div>
  )
}
