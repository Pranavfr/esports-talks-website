import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDown, ArrowUp, Award, Minus } from 'lucide-react'
import {
  getPlayerRankings,
  getPlayersList,
  getTeamRankings,
  getTeamsList,
} from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { Chip, DataTable, EmptyState } from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  return {
    title: 'Power Rankings',
    description: `Official ${game.toUpperCase()} team and player power rankings.`,
  }
}

function DeltaIndicator({
  rank,
  previousRank,
}: {
  rank: number
  previousRank: number | null
}) {
  const delta = previousRank !== null ? previousRank - rank : 0
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-300">
        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        <span>+{delta}</span>
      </span>
    )
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#FF876C]">
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{delta}</span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#9AA6BF]">
      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      <span>0</span>
    </span>
  )
}

export default async function GameRankingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ view?: string }>
}) {
  const { game: gameSlug } = await params
  const sp = await searchParams
  const view = sp.view === 'players' ? 'players' : 'teams'

  const [teamRankings, playerRankings, teams, players] = await Promise.all([
    getTeamRankings(gameSlug),
    getPlayerRankings(gameSlug),
    getTeamsList(gameSlug),
    getPlayersList(gameSlug),
  ])

  const teamLogoMap = new Map(teams.map((t) => [t.id, t.logoUrl]))
  const playerPhotoMap = new Map(players.map((p) => [p.id, p.photoUrl]))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#E8ECF4]">
            Power Rankings
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Chip href={`/${gameSlug}/rankings`} active={view === 'teams'}>
            Teams ({teamRankings.length})
          </Chip>
          <Chip
            href={`/${gameSlug}/rankings?view=players`}
            active={view === 'players'}
          >
            Players ({playerRankings.length})
          </Chip>
        </div>
      </div>

      {view === 'teams' ? (
        teamRankings.length === 0 ? (
          <EmptyState
            title="No team rankings published yet"
            description="Team rankings will appear once a snapshot is published in the CMS."
          />
        ) : (
          <DataTable
            headers={[
              { label: 'Rank' },
              { label: 'Team' },
              { label: 'Change', align: 'center' },
              { label: 'Events', align: 'right' },
              { label: 'Points', align: 'right' },
            ]}
          >
            {teamRankings.map((r) => (
              <tr key={r.teamId} className="hover:bg-[#1C2333]">
                <td className="px-4 py-3 font-display text-base font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  #{r.rank}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/${gameSlug}/teams/${r.teamSlug}`}
                    className="flex items-center gap-3 hover:text-[var(--game-accent,#C6F135)]"
                  >
                    <Media
                      src={teamLogoMap.get(r.teamId) ?? null}
                      alt={r.teamName}
                      slug={r.teamSlug}
                      fallbackText={r.teamTag}
                      variant="logo"
                      className="h-9 w-9 shrink-0"
                      sizes="36px"
                    />
                    <div>
                      <p className="font-semibold text-[#E8ECF4]">
                        {r.teamName}
                      </p>
                      <p className="text-xs text-[#9AA6BF]">{r.teamTag}</p>
                    </div>
                  </Link>
                </td>
                <td className="px-4 py-3 text-center">
                  <DeltaIndicator rank={r.rank} previousRank={r.previousRank} />
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {r.eventsCount}
                </td>
                <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                  {formatNumber(r.points)}
                </td>
              </tr>
            ))}
          </DataTable>
        )
      ) : playerRankings.length === 0 ? (
        <EmptyState
          title="No player rankings published yet"
          description="Player rankings will appear once a snapshot is published in the CMS."
        />
      ) : (
        <DataTable
          headers={[
            { label: 'Rank' },
            { label: 'Player' },
            { label: 'Change', align: 'center' },
            { label: 'Events', align: 'right' },
            { label: 'Points', align: 'right' },
          ]}
        >
          {playerRankings.map((r) => (
            <tr key={r.playerId} className="hover:bg-[#1C2333]">
              <td className="px-4 py-3 font-display text-base font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                #{r.rank}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={
                    r.playerSlug
                      ? `/${gameSlug}/players/${r.playerSlug}`
                      : `/${gameSlug}/players`
                  }
                  className="flex items-center gap-3 hover:text-[var(--game-accent,#C6F135)]"
                >
                  <Media
                    src={playerPhotoMap.get(r.playerId) ?? null}
                    alt={r.playerIgn}
                    slug={r.playerSlug || r.playerId}
                    fallbackText={r.playerIgn}
                    variant="photo"
                    className="h-9 w-9 shrink-0"
                    sizes="36px"
                  />
                  <span className="font-semibold text-[#E8ECF4]">
                    {r.playerIgn}
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3 text-center">
                <DeltaIndicator rank={r.rank} previousRank={r.previousRank} />
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {r.eventsCount}
              </td>
              <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[var(--game-accent,#C6F135)]">
                {formatNumber(r.points)}
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </div>
  )
}
