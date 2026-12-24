import type { Metadata } from 'next'
import Link from 'next/link'
import {
  cachedTeamRankings,
  cachedPlayerRankings,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { InShort } from '@/components/wiki/InShort'
import { HowItWorks } from '@/components/ui/HowItWorks'
import { RankDelta } from '@/components/ui/RankDelta'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateShort } from '@/lib/format'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref } from '@/lib/profile-hrefs'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: `${game.toUpperCase()} Rankings`,
    description: `Official ${game.toUpperCase()} team and player rankings.`,
  }
}

export default async function GameRankingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { game: gameSlug } = await params
  const { type } = await searchParams
  const board = type === 'players' ? 'players' : 'teams'

  const [shell, teamRankings, playerRankings] = await Promise.all([
    cachedShellData(),
    cachedTeamRankings(gameSlug),
    cachedPlayerRankings(gameSlug),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const updatedOn = formatDateShort(new Date())

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Triumphant Purple Esports Arena.png" />
      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Rankings' },
          ]}
        />
      </div>

      <header>
        <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">
          {gameName} Rankings
        </h1>
        <p className="mt-1 text-xs text-white/75">Updated on {updatedOn}</p>
      </header>

      <InShort
        clauses={[
          `${board === 'teams' ? 'Teams' : 'Players'} are ranked by points from recent tournaments.`,
        ]}
      />

      <div className="flex gap-2">
        <Link
          href={`/${gameSlug}/rankings`}
          className={`inline-flex min-h-[44px] items-center rounded-full border px-5 py-1.5 text-sm font-semibold ${
            board === 'teams'
              ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
              : 'border-[#E4DCF4] bg-white text-[#2A1556]'
          }`}
        >
          Teams
        </Link>
        <Link
          href={`/${gameSlug}/rankings?type=players`}
          className={`inline-flex min-h-[44px] items-center rounded-full border px-5 py-1.5 text-sm font-semibold ${
            board === 'players'
              ? 'border-[#5B2FA3] bg-[#5B2FA3] text-white'
              : 'border-[#E4DCF4] bg-white text-[#2A1556]'
          }`}
        >
          Players
        </Link>
      </div>

      <HowItWorks title="How rankings work">
        Points reflect placements and performance in recent tracked tournaments.
        The delta column shows movement since the previous snapshot (▲ up, ▼ down, — unchanged).
      </HowItWorks>

      {board === 'teams' ? (
        teamRankings.length === 0 ? (
          <EmptyState
            title="No team rankings yet"
            description="Rankings will appear after the first snapshot is published."
            actionLabel={`Browse ${gameName} teams`}
            actionHref={`/${gameSlug}/teams`}
          />
        ) : (
          <div className="et-card overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">Points</th>
                  <th className="px-4 py-3 text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DCF4]">
                {teamRankings.map((r) => (
                  <tr key={r.teamId} className="hover:bg-[#F6F3FC]/60">
                    <td className="px-4 py-3 font-bold tabular-nums text-[#5F5875]">
                      #{r.rank}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#2A1556]">
                      <Link
                        href={teamProfileHref(gameSlug, r.teamSlug)}
                        className="hover:text-[#5B2FA3] hover:underline"
                      >
                        {r.teamName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#5B2FA3]">
                      {r.points}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RankDelta rank={r.rank} previousRank={r.previousRank} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : playerRankings.length === 0 ? (
        <EmptyState
          title="No player rankings yet"
          description="Player rankings will appear after the first snapshot is published."
          actionLabel={`Browse ${gameName} players`}
          actionHref={`/${gameSlug}/players`}
        />
      ) : (
        <div className="et-card overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[#F6F3FC] text-xs font-bold uppercase tracking-wider text-[#5F5875]">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3 text-right">Points</th>
                <th className="px-4 py-3 text-right">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCF4]">
              {playerRankings.map((r) => (
                <tr key={r.playerId} className="hover:bg-[#F6F3FC]/60">
                  <td className="px-4 py-3 font-bold tabular-nums text-[#5F5875]">
                    #{r.rank}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#2A1556]">
                    <Link
                      href={playerProfileHref(gameSlug, r.playerSlug)}
                      className="hover:text-[#5B2FA3] hover:underline"
                    >
                      {r.playerIgn}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#5B2FA3]">
                    {r.points}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RankDelta rank={r.rank} previousRank={r.previousRank} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
