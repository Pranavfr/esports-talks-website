import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowUpRight,
  Database,
  Edit3,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  cachedPlayerRankings,
  cachedPlayersList,
  cachedShellData,
  cachedTeamRankings,
  cachedTeamsList,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import {
  RankingsHubClient,
  type RankingEntryItem,
  type RankingGameTab,
} from '@/components/rankings/RankingsHubClient'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Power Rankings',
  description: 'Official team and player power rankings across esports titles on EsportsTalks.',
}

export default async function GlobalRankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; type?: string }>
}) {
  const { game, type } = await searchParams
  const board = type === 'players' ? 'players' : 'teams'
  const shell = await cachedShellData()
  const games = shell.games

  const selectedGame = game ? games.find((g) => g.slug === game) ?? null : null

  // LANDING VIEW: No game selected -> Explain how rankings work + Missing Data CTA + Game Picker
  if (!selectedGame) {
    return (
      <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        <PageBackdrop src="/Triumphant Purple Esports Arena.png" />
        <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
          <Breadcrumbs items={[{ label: 'Rankings' }]} />
        </div>

        {/* HERO + HOW IT WORKS */}
        <header className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                Global Power Index
              </span>
              <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Power Rankings
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
                EsportsTalks Power Rankings measure competitive form across verified tournaments. Select a game below to view its live Team and Player leaderboards.
              </p>
            </div>

            <Link
              href="/submit"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#8E5CF6]/55 bg-[#5B2FA3]/70 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#5B2FA3]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Suggest Missing Data / Update
            </Link>
          </div>

          <div className="relative mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
                <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                How Team Rankings Work
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                Teams earn points from official tournament placements, event tier weightings (S-Tier, A-Tier, B-Tier), and recent roster consistency. The Change column tracks movement (▲/▼) since the previous snapshot.
              </p>
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
                <Users className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                How Player Rankings Work
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                Players are scored on individual tournament impact—eliminations, survival/objective contribution, MVP finishes, and team placement—across tracked events.
              </p>
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
                <Database className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Where Data Comes From
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                Points are compiled from verified match logs, official standings, and reviewed CMS ranking snapshots. Spot a missing team, player, or result? Use the Suggest Update button anytime.
              </p>
            </div>
          </div>
        </header>

        {/* GAME PICKER GRID */}
        <section aria-label="Choose a game for rankings" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
                Select a Game to View Rankings
              </h2>
              <p className="mt-0.5 text-xs text-white/65 sm:text-sm">
                Pick any title below to open its Team &amp; Player Power Rankings.
              </p>
            </div>
            <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] font-bold text-[#C4A8FF]">
              {games.length} Titles
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {games.map((g) => (
              <Link
                key={g.id}
                href={`/rankings?game=${g.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#0B0814]/75 p-4 text-white shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#8E5CF6] hover:bg-[#120926]/90 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/95 p-1.5 shadow-md sm:h-14 sm:w-14">
                    {g.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={g.logoUrl}
                        alt={g.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="font-mono text-xs font-extrabold text-[#190D33]">
                        {g.shortName || g.name.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/65 transition group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                    {g.shortName || g.slug}
                  </p>
                  <h3 className="mt-0.5 line-clamp-1 font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF] sm:text-lg">
                    {g.name}
                  </h3>
                  <p className="mt-2 font-mono text-[11px] font-semibold text-white/55">
                    View Rankings →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    )
  }

  // SELECTED GAME RANKINGS VIEW
  const gameSlug = selectedGame.slug
  const gameName = selectedGame.shortName || selectedGame.name || gameSlug.toUpperCase()

  const [teamRankings, playerRankings, teams, players] = await Promise.all([
    cachedTeamRankings(gameSlug),
    cachedPlayerRankings(gameSlug),
    cachedTeamsList(gameSlug),
    cachedPlayersList(gameSlug),
  ])

  const teamLogoMap = new Map(teams.map((t) => [t.id, t.logoUrl ?? null]))
  const playerPhotoMap = new Map(players.map((p) => [p.id, p.photoUrl ?? null]))

  const teamRows: RankingEntryItem[] = teamRankings.map((r) => ({
    id: r.teamId,
    rank: r.rank,
    previousRank: r.previousRank,
    name: r.teamName,
    tag: r.teamTag,
    logoUrl: teamLogoMap.get(r.teamId) ?? null,
    points: r.points,
    href: teamProfileHref(gameSlug, r.teamSlug),
  }))

  const playerRows: RankingEntryItem[] = playerRankings.map((r) => ({
    id: r.playerId,
    rank: r.rank,
    previousRank: r.previousRank,
    name: r.playerIgn,
    logoUrl: playerPhotoMap.get(r.playerId) ?? null,
    points: r.points,
    href: playerProfileHref(gameSlug, r.playerSlug),
  }))

  const gameTabs: RankingGameTab[] = games.map((g) => ({
    slug: g.slug,
    name: g.shortName || g.name,
    logoUrl: g.logoUrl ?? null,
  }))

  const updatedOn = formatDateShort(new Date()) ?? 'Today'

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Triumphant Purple Esports Arena.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Rankings', href: '/rankings' },
            { label: gameName },
          ]}
        />
      </div>

      <RankingsHubClient
        gameSlug={gameSlug}
        gameName={gameName}
        updatedOn={updatedOn}
        board={board}
        teamRows={teamRows}
        playerRows={playerRows}
        games={gameTabs}
        showGameSwitcher
      />
    </div>
  )
}
