import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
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

  const { id } = await params
  const [player, orgs, tournaments] = await Promise.all([
    getPlayerFullById(id),
    listOrgsWithDetails(),
    listTournamentsFull(),
  ])
  if (!player) notFound()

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
          canDelete={hasPermission(actor, 'hard_delete')}
        />
      </div>
    </>
  )
}
