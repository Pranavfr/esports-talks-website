import { redirect } from 'next/navigation'
import {
  isGameScopedRole,
  listTransfersFull,
  listPlayersSelector,
  listOrgsForTransfers,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TransfersManager } from '@/components/transfers-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTransfersPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_players')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Rostermania &amp; Transfers.
      </div>
    )
  }

  const [transfers, players, orgs, games] = await Promise.all([
    listTransfersFull(),
    listPlayersSelector(),
    listOrgsForTransfers(),
    listGamesAll(),
  ])

  const allowedGameIds =
    isGameScopedRole(actor.role) && !actor.allGamesAccess
      ? actor.assignedGameIds
      : null
  const scopedGames = allowedGameIds
    ? games.filter((g) => allowedGameIds.includes(g.id))
    : games
  const allowedSlugs = new Set(scopedGames.map((g) => g.slug))
  const scopedPlayers = allowedGameIds
    ? players.filter((p) => allowedGameIds.includes(p.gameId))
    : players
  const scopedTransfers = allowedGameIds
    ? transfers.filter((tr) => allowedSlugs.has(tr.gameSlug))
    : transfers

  return (
    <TransfersManager
      initialTransfers={scopedTransfers}
      players={scopedPlayers}
      orgs={orgs}
      games={scopedGames}
      canDelete={hasPermission(actor, 'hard_delete')}
    />
  )
}
