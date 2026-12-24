import type { Metadata } from 'next'
import Link from 'next/link'
import {
  cachedTeamRankings,
  cachedPlayerRankings,
  cachedShellData,
} from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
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

      <div className="flex gap-2">
        <Link
          href={`/${gameSlug}/rankings`}
          className={`inline-flex min-h-[40px] items-center rounded-full border px-5 py-1.5 text-xs font-bold transition ${
            board === 'teams'
              ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
              : 'border-white/20 bg-white/10 text-white/90 backdrop-blur-xs hover:bg-white/20'
          }`}
        >
          Teams
        </Link>
        <Link
          href={`/${gameSlug}/rankings?type=players`}
          className={`inline-flex min-h-[40px] items-center rounded-full border px-5 py-1.5 text-xs font-bold transition ${
            board === 'players'
              ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
              : 'border-white/20 bg-white/10 text-white/90 backdrop-blur-xs hover:bg-white/20'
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
          <div className="overflow-x-auto rounded-2xl border border-white/15 bg-[#0B0814]/65 text-white shadow-xl backdrop-blur-xl">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold uppercase tracking-wider text-[#C4A8FF]">
                <tr>
                  <th className="px-4 py-3.5">Rank</th>
                  <th className="px-4 py-3.5">Team</th>
                  <th className="px-4 py-3.5 text-right">Points</th>
                  <th className="px-4 py-3.5 text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {teamRankings.map((r) => (
                  <tr key={r.teamId} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3.5 font-mono font-extrabold tabular-nums">
                      <span
                        className={`inline-flex h-6 w-7 items-center justify-center rounded-md text-xs ${
                          r.rank === 1
                            ? 'bg-amber-400 text-[#190D33]'
                            : r.rank <= 3
                              ? 'bg-white/15 text-amber-200'
                              : 'text-white/70'
                        }`}
                      >
                        #{r.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-heading font-bold text-white">
                      <Link
                        href={teamProfileHref(gameSlug, r.teamSlug)}
                        className="hover:text-[#C4A8FF] hover:underline"
                      >
                        {r.teamName}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-extrabold tabular-nums text-emerald-300">
                      {r.points}
                    </td>
                    <td className="px-4 py-3.5 text-right">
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
        <div className="overflow-x-auto rounded-2xl border border-white/15 bg-[#0B0814]/65 text-white shadow-xl backdrop-blur-xl">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.04] font-mono text-[11px] font-bold uppercase tracking-wider text-[#C4A8FF]">
              <tr>
                <th className="px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Player</th>
                <th className="px-4 py-3.5 text-right">Points</th>
                <th className="px-4 py-3.5 text-right">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {playerRankings.map((r) => (
                <tr key={r.playerId} className="hover:bg-white/[0.04]">
                  <td className="px-4 py-3.5 font-mono font-extrabold tabular-nums">
                    <span
                      className={`inline-flex h-6 w-7 items-center justify-center rounded-md text-xs ${
                        r.rank === 1
                          ? 'bg-amber-400 text-[#190D33]'
                          : r.rank <= 3
                            ? 'bg-white/15 text-amber-200'
                            : 'text-white/70'
                      }`}
                    >
                      #{r.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-heading font-bold text-white">
                    <Link
                      href={playerProfileHref(gameSlug, r.playerSlug)}
                      className="hover:text-[#C4A8FF] hover:underline"
                    >
                      {r.playerIgn}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-extrabold tabular-nums text-emerald-300">
                    {r.points}
                  </td>
                  <td className="px-4 py-3.5 text-right">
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
