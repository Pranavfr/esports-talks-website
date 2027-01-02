import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import {
  Edit3,
  TrendingUp,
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
import { RankingsGamePickerClient } from '@/components/rankings/RankingsGamePickerClient'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

export const metadata: Metadata = buildPageMetadata({
  title: 'Power Rankings',
  description: 'Official team and player power rankings across esports titles on EsportsTalks.',
  path: '/rankings',
})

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
      <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        <PageBackdrop src="/Triumphant Purple Esports Arena.webp" />
        <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
          <Breadcrumbs items={[{ label: 'Rankings' }]} />
        </div>

        {/* HERO + HOW IT WORKS */}
        <header className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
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
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#C4B5FD]/30 bg-[#15151A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#5B2FA3]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Suggest Missing Data / Update
            </Link>
          </div>

          <p className="relative mt-4 border-t border-white/[0.08] pt-3.5 text-xs leading-relaxed text-white/60">
            <strong className="font-semibold text-white/85">Data sources:</strong> Rankings are compiled from official tournament standings, circuit results, and reviewed EsportsTalks snapshots. Spot something missing? Use the button above to suggest an update.
          </p>
        </header>

        {/* GAME PICKER GRID WITH INSTANT SEARCH */}
        <RankingsGamePickerClient games={games} />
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
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Triumphant Purple Esports Arena.webp" />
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
