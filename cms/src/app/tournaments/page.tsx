import { redirect } from 'next/navigation'
import {
  listTournamentsFull,
  listGamesAll,
  listTournamentTiers,
  getTournamentsList,
  getTeamsList,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TournamentsManager } from '@/components/tournaments-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const { gameId } = await searchParams
  const [tournaments, games, tiers, matchEntryTournaments, teams] =
    await Promise.all([
      listTournamentsFull(),
      listGamesAll(),
      listTournamentTiers(),
      getTournamentsList(),
      getTeamsList(),
    ])

  const allowedGameIds =
    actor.role === 'game_editor' && !actor.allGamesAccess
      ? actor.assignedGameIds
      : null

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-[#F4F1FA]">
            Tournaments &amp; Match Desk
          </h1>
          <p className="text-xs text-[#A79EC2]">
            Create Past, Live, or Upcoming tournaments with CMS-managed Tiers,
            log final placements, and score live matches.
          </p>
        </div>
        <TournamentsManager
          initialTournaments={tournaments}
          games={games}
          tiers={tiers}
          teams={teams}
          matchEntryTournaments={matchEntryTournaments}
          defaultGameId={gameId}
          allowedGameIds={allowedGameIds}
        />
      </div>
    </>
  )
}
