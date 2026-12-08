import { redirect } from 'next/navigation'
import {
  listTournamentsFull,
  listGamesAll,
  listTournamentTiers,
  getTournamentsList,
  getTeamsList,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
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

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">
            Tournaments &amp; Match Desk
          </h1>
          <p className="text-xs text-purple-200/70">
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
        />
      </div>
    </CmsShell>
  )
}
