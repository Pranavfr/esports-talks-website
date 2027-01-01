import { redirect } from 'next/navigation'
import {
  listGamesAll,
  listOrgsWithDetails,
  listPlayersBrief,
  listTournamentsFull,
  listRankingsAdmin,
  listLiveStreamsAdmin,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { RankingsStreamsManager } from '@/components/rankings-streams-manager'

export const dynamic = 'force-dynamic'

export default async function CmsRankingsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (
    !hasPermission(actor, 'manage_rankings') &&
    !hasPermission(actor, 'manage_streams')
  ) {
    return (
      <div className="rounded-xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Permission denied: rankings/streams access required.
      </div>
    )
  }

  const [games, orgs, players, tournaments, rankings, streams] =
    await Promise.all([
      listGamesAll(),
      listOrgsWithDetails(),
      listPlayersBrief(),
      listTournamentsFull(),
      listRankingsAdmin(),
      listLiveStreamsAdmin(),
    ])

  const teams = orgs.flatMap((o) => o.teams)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
          Content / Rankings &amp; Broadcasts
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Rankings &amp; Live Broadcast Streams
        </h1>
        <p className="mt-1 text-sm text-[#9A96A8]">
          Publish official circuit &amp; ET Power Rankings snapshots per game
          and manage tournament live streams.
        </p>
      </div>

      <RankingsStreamsManager
        games={games}
        teams={teams}
        players={players}
        tournaments={tournaments}
        initialRankings={rankings}
        initialStreams={streams}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
