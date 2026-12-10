import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDown, ArrowUp, Award, Minus } from 'lucide-react'
import {
  getPlayerRankings,
  getPlayersList,
  getPublicShellData,
  getTeamRankings,
  getTeamsList,
} from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import {
  Breadcrumbs,
  Card,
  Chip,
  DataTable,
  EmptyState,
} from '@/components/ui/primitives'
import { formatNumber } from '@/lib/format'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Power Rankings',
  description: 'Official team and player power rankings across tracked esports titles.',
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

export default async function GlobalRankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; view?: string }>
}) {
  const sp = await searchParams
  const shell = await getPublicShellData()
  const activeGame =
    sp.game ||
    shell.games.find((g) => g.slug === 'bgmi')?.slug ||
    shell.games[0]?.slug ||
    'bgmi'
  const view = sp.view === 'players' ? 'players' : 'teams'

  const [teamRankings, playerRankings, teams, players] = await Promise.all([
    getTeamRankings(activeGame),
    getPlayerRankings(activeGame),
    getTeamsList(activeGame),
    getPlayersList(activeGame),
  ])

  const teamLogoMap = new Map(teams.map((t) => [t.id, t.logoUrl]))
  const playerPhotoMap = new Map(players.map((p) => [p.id, p.photoUrl]))

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Rankings' }]}
      />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6F135]">
          <Award className="h-4 w-4" aria-hidden="true" />
          <span>Leaderboards</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
          Power Rankings
        </h1>
        <p className="text-sm text-[#9AA6BF]">
          Select a game title to view official team and player power rankings.
        </p>
      </header>

      <Card className="space-y-3 p-4">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
            Game:
          </span>
          {shell.games.map((g) => (
            <Chip
              key={g.id}
              href={`/rankings?game=${g.slug}&view=${view}`}
              active={activeGame === g.slug}
            >
              {g.shortName}
            </Chip>
          ))}
        </div>

        <div className="flex items-center gap-2 border-t border-[#232B3D] pt-3">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
            Board:
          </span>
          <Chip
            href={`/rankings?game=${activeGame}&view=teams`}
            active={view === 'teams'}
          >
            Teams ({teamRankings.length})
          </Chip>
          <Chip
            href={`/rankings?game=${activeGame}&view=players`}
            active={view === 'players'}
          >
            Players ({playerRankings.length})
          </Chip>
        </div>
      </Card>

      {view === 'teams' ? (
        teamRankings.length === 0 ? (
          <EmptyState title="No team rankings published for this title yet" />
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
                <td className="px-4 py-3 font-display text-base font-bold tabular-nums text-[#C6F135]">
                  #{r.rank}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/${activeGame}/teams/${r.teamSlug}`}
                    className="flex items-center gap-3 hover:text-[#C6F135]"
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
                <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[#C6F135]">
                  {formatNumber(r.points)}
                </td>
              </tr>
            ))}
          </DataTable>
        )
      ) : playerRankings.length === 0 ? (
        <EmptyState title="No player rankings published for this title yet" />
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
              <td className="px-4 py-3 font-display text-base font-bold tabular-nums text-[#C6F135]">
                #{r.rank}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={
                    r.playerSlug
                      ? `/${activeGame}/players/${r.playerSlug}`
                      : `/${activeGame}/players`
                  }
                  className="flex items-center gap-3 hover:text-[#C6F135]"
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
              <td className="px-4 py-3 text-right font-display font-bold tabular-nums text-[#C6F135]">
                {formatNumber(r.points)}
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </div>
  )
}
