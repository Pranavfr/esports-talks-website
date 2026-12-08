import { redirect } from 'next/navigation'
import {
  listPlayersFull,
  listGamesAll,
  listOrgsWithDetails,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { PlayersManager } from '@/components/players-manager'

export const dynamic = 'force-dynamic'

export default async function CmsPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const { gameId } = await searchParams
  const [players, games, orgs] = await Promise.all([
    listPlayersFull(),
    listGamesAll(),
    listOrgsWithDetails(),
  ])

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">
            Players &amp; Career Lab
          </h1>
          <p className="text-xs text-purple-200/70">
            Assign players to any Game and Organization, track career tenures,
            and manage verified kills &amp; tournament stats.
          </p>
        </div>
        <PlayersManager
          initialPlayers={players}
          games={games}
          orgs={orgs}
          defaultGameId={gameId}
        />
      </div>
    </CmsShell>
  )
}
