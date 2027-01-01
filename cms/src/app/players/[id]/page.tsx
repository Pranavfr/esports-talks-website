import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  canAccessGame,
  getPlayerFullById,
  listOrgsWithDetails,
  listTournamentsFull,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { PlayerDetailManager } from '@/components/player-detail-manager'

export const dynamic = 'force-dynamic'

export default async function CmsPlayerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_players')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: your role does not allow managing players.
      </div>
    )
  }

  const { id } = await params
  const [player, orgs, tournaments] = await Promise.all([
    getPlayerFullById(id),
    listOrgsWithDetails(),
    listTournamentsFull(),
  ])
  if (!player) notFound()
  if (!canAccessGame(actor, player.gameId)) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: you are not assigned to {player.game?.shortName ?? 'this game'}.
      </div>
    )
  }

  return (
    <>
      <div className="space-y-6">
        <Link
          href="/players"
          className="inline-block text-xs font-semibold text-[#C4B5FD] hover:text-[#FFFFFF]"
        >
          ← Back to Players
        </Link>
        <div>
          <h1 className="text-2xl font-black text-[#F4F1FA]">
            {player.ign}{' '}
            <span className="text-base font-semibold text-[#C4B5FD]">
              ({player.game?.shortName ?? 'Game'} · {player.role})
            </span>
          </h1>
          <p className="text-xs text-[#A79EC2]">
            {player.realName ?? '—'} · {player.nationality} · Career History,
            Org Switching &amp; Verified Finishes
          </p>
        </div>
        <PlayerDetailManager
          player={player}
          orgs={orgs}
          tournaments={tournaments}
          canDelete={hasPermission(actor, 'hard_delete') || hasPermission(actor, 'archive_entity')}
        />
      </div>
    </>
  )
}
