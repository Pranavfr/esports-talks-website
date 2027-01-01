import { redirect } from 'next/navigation'
import {
  isGameScopedRole,
  listTournamentsFull,
  listGamesAll,
  listTournamentTiers,
  getTournamentsList,
  getTeamsList,
  hasPermission,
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

  if (
    !hasPermission(actor, 'manage_tournaments') &&
    !hasPermission(actor, 'manage_player_stats')
  ) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Tournaments or Match Stats.
      </div>
    )
  }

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
    isGameScopedRole(actor.role) && !actor.allGamesAccess
      ? actor.assignedGameIds
      : null

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Content / Tournaments &amp; Match Desk
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Tournaments &amp; Match Desk
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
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
        canArchive={hasPermission(actor, 'archive_entity')}
        canDelete={hasPermission(actor, 'hard_delete') || hasPermission(actor, 'archive_entity')}
      />
    </div>
  )
}
