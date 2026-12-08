import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  getPlayerFullById,
  listOrgsWithDetails,
  listTournamentsFull,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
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
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <Link
          href="/players"
          className="inline-block text-xs font-semibold text-purple-300 hover:text-white"
        >
          ← Back to Players
        </Link>
        <div>
          <h1 className="text-2xl font-black text-white">
            {player.ign}{' '}
            <span className="text-base font-semibold text-purple-300">
              ({player.game?.shortName ?? 'Game'} · {player.role})
            </span>
          </h1>
          <p className="text-xs text-purple-200/70">
            {player.realName ?? '—'} · {player.nationality} · Career History,
            Org Switching &amp; Verified Finishes
          </p>
        </div>
        <PlayerDetailManager
          player={player}
          orgs={orgs}
          tournaments={tournaments}
        />
      </div>
    </CmsShell>
  )
}
