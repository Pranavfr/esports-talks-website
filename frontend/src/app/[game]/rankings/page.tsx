import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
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
} from '@/components/rankings/RankingsHubClient'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  return buildPageMetadata({
    title: `${game.toUpperCase()} Rankings`,
    description: `Official ${game.toUpperCase()} team and player rankings.`,
    path: `/${game}/rankings`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

export default async function GameRankingsPage({
  params,
}: {
  params: Promise<{ game: string }>
}) {
  const { game: gameSlug } = await params
  const board: 'teams' | 'players' = 'teams'

  const [shell, teamRankings, playerRankings, teams, players] = await Promise.all([
    cachedShellData(),
    cachedTeamRankings(gameSlug),
    cachedPlayerRankings(gameSlug),
    cachedTeamsList(gameSlug),
    cachedPlayersList(gameSlug),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()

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

  const updatedOn = formatDateShort(new Date()) ?? 'Today'

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Triumphant Purple Esports Arena.webp" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Rankings' },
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
      />
    </div>
  )
}
