import { redirect } from 'next/navigation'
import {
  listGamesAll,
  listOrgsWithDetails,
  listPlayersFull,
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

  if (!hasPermission(actor, 'manage_rankings') && !hasPermission(actor, 'manage_streams')) {
    return (
      <div className="rounded-2xl border border-[#B3223A] bg-[#FBE0E4] p-6 text-sm text-[#B3223A]">
        Permission denied: rankings/streams access required.
      </div>
    )
  }

  const [games, orgs, players, tournaments, rankings, streams] =
    await Promise.all([
      listGamesAll(),
      listOrgsWithDetails(),
      listPlayersFull(),
      listTournamentsFull(),
      listRankingsAdmin(),
      listLiveStreamsAdmin(),
    ])

  const teams = orgs.flatMap((o) => o.teams)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#1A1233]">
          Rankings &amp; Live Broadcast Streams
        </h1>
        <p className="text-xs text-[#5C5575]">
          Publish official circuit &amp; ET Power Rankings snapshots per game
          and toggle tournament live streams.
        </p>
      </div>
      <RankingsStreamsManager
        games={games}
        teams={teams}
        players={players}
        tournaments={tournaments}
        initialRankings={rankings}
        initialStreams={streams}
      />
    </div>
  )
}
