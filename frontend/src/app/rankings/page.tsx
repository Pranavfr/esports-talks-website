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
import { SectionEmblemIllustration } from '@/components/esports-illustrations'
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

      <header className="relative overflow-hidden rounded-[20px] border border-[#232B3D] bg-gradient-to-br from-[#141A28] to-[#0B0E14] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <SectionEmblemIllustration kind="rankings" className="h-12 w-12 shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C6F135]">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Leaderboards &amp; Circuit Index</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
                Power Rankings
              </h1>
              <p className="max-w-2xl text-xs text-[#9AA6BF] sm:text-sm">
                Official squad and player power rankings across tracked esports titles with movement deltas.
              </p>
            </div>
          </div>
          <Link
            href="/tournaments"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] border border-[#2A3142] bg-[#1C2333] px-4 text-xs font-semibold text-[#E8ECF4] transition hover:border-[#C6F135]"
          >
            <span>Tournaments →</span>
          </Link>
        </div>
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

      {/* Top 3 Visual Podium Banner */}
      {((view === 'teams' && teamRankings.length >= 3) ||
        (view === 'players' && playerRankings.length >= 3)) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(view === 'teams'
            ? teamRankings.slice(0, 3).map((r) => ({
                key: r.teamId,
                rank: r.rank,
                name: r.teamName,
                sub: `${r.teamTag} · ${r.eventsCount} events`,
                points: r.points,
                img: teamLogoMap.get(r.teamId) ?? null,
                slug: r.teamSlug,
                href: `/${activeGame}/teams/${r.teamSlug}`,
                variant: 'logo' as const,
                fallback: r.teamTag,
              }))
            : playerRankings.slice(0, 3).map((r) => ({
                key: r.playerId,
                rank: r.rank,
                name: r.playerIgn,
                sub: `${r.eventsCount} events`,
                points: r.points,
                img: playerPhotoMap.get(r.playerId) ?? null,
                slug: r.playerSlug || r.playerId,
                href: r.playerSlug
                  ? `/${activeGame}/players/${r.playerSlug}`
                  : `/${activeGame}/players`,
                variant: 'photo' as const,
                fallback: r.playerIgn,
              }))
          ).map((item) => (
            <Link key={item.key} href={item.href} className="group block">
              <Card
                hover
                className={`flex items-center gap-3.5 p-4 ${
                  item.rank === 1 ? 'border-[#C6F135]/50 bg-[#18212C]' : ''
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-black ${
                    item.rank === 1
                      ? 'bg-[#C6F135] text-[#0B0E14]'
                      : item.rank === 2
                        ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                        : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  #{item.rank}
                </span>
                <Media
                  src={item.img}
                  alt={item.name}
                  slug={item.slug}
                  fallbackText={item.fallback}
                  variant={item.variant}
                  className="h-11 w-11 shrink-0 rounded-xl"
                  sizes="44px"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-[#E8ECF4] group-hover:text-[#C6F135]">
                    {item.name}
                  </p>
                  <p className="truncate font-mono text-xs text-[#9AA6BF]">
                    {formatNumber(item.points)} pts · {item.sub}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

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
