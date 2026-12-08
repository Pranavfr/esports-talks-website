import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  getTournamentDeskById,
  listTournamentTiers,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { TournamentDeskManager } from '@/components/tournament-desk-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTournamentDeskPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const { id } = await params
  const [desk, tiers] = await Promise.all([
    getTournamentDeskById(id),
    listTournamentTiers(),
  ])
  if (!desk) notFound()

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <Link
          href="/tournaments"
          className="inline-block text-xs font-semibold text-purple-300 hover:text-white"
        >
          ← Back to All Tournaments
        </Link>

        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
            {desk.game?.name ?? 'Game'} · {desk.tournament.tier} ·{' '}
            {desk.tournament.status}
          </span>
          <h1 className="mt-1 text-2xl font-black text-white">
            {desk.tournament.name} — Mass Tournament Desk
          </h1>
          <p className="text-xs text-purple-200/70">
            Add participating organizations/teams, auto-load their players, and
            mass-update positions, prizes, and kills in one click.
          </p>
        </div>

        <TournamentDeskManager desk={desk} tiers={tiers} />
      </div>
    </CmsShell>
  )
}
