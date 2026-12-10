import { redirect } from 'next/navigation'
import {
  isGameScopedRole,
  listPlayersFull,
  listGamesAll,
  listOrgsWithDetails,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { PlayersManager } from '@/components/players-manager'

export const dynamic = 'force-dynamic'

export default async function CmsPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_players')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Players.
      </div>
    )
  }

  const { gameId } = await searchParams
  const [players, games, orgs] = await Promise.all([
    listPlayersFull(),
    listGamesAll(),
    listOrgsWithDetails(),
  ])

  const allowedGameIds =
    isGameScopedRole(actor.role) && !actor.allGamesAccess
      ? actor.assignedGameIds
      : null

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Content / Players
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Players &amp; Career Lab
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Assign players to any Game and Organization, track career tenures, and
          manage verified kills &amp; tournament stats.
        </p>
      </div>
      <PlayersManager
        initialPlayers={players}
        games={games}
        orgs={orgs}
        defaultGameId={gameId}
        allowedGameIds={allowedGameIds}
        canEdit={hasPermission(actor, 'manage_players')}
        canVerify={hasPermission(actor, 'lock_verified')}
        canArchive={hasPermission(actor, 'archive_entity')}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
