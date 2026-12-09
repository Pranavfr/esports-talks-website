import { redirect } from 'next/navigation'
import {
  listTransfersFull,
  listPlayersFull,
  listOrgsWithDetails,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TransfersManager } from '@/components/transfers-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTransfersPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [transfers, players, orgs, games] = await Promise.all([
    listTransfersFull(),
    listPlayersFull(),
    listOrgsWithDetails(),
    listGamesAll(),
  ])

  return (
    <TransfersManager
      initialTransfers={transfers}
      players={players}
      orgs={orgs}
      games={games}
      canDelete={hasPermission(actor, 'hard_delete')}
    />
  )
}
