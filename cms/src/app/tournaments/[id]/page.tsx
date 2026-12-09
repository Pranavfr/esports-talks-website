import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  canAccessGame,
  getTournamentDeskById,
  listTournamentTiers,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TournamentDeskManager } from '@/components/tournament-desk-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTournamentDeskPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (
    !hasPermission(actor, 'manage_tournaments') &&
    !hasPermission(actor, 'manage_player_stats')
  ) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: your role does not allow tournament or stats editing.
      </div>
    )
  }

  const { id } = await params
  const [desk, tiers] = await Promise.all([
    getTournamentDeskById(id),
    listTournamentTiers(),
  ])
  if (!desk) notFound()
  if (!canAccessGame(actor, desk.tournament.gameId)) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: you are not assigned to {desk.game?.shortName ?? 'this game'}.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            Tournaments / {desk.game?.shortName ?? 'Game'} ·{' '}
            {desk.tournament.tier} · {desk.tournament.status}
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            {desk.tournament.name} — Mass Tournament Desk
          </h1>
          <p className="mt-1 text-sm text-[#A79EC2]">
            Add participating organizations/teams, auto-load their players, and
            mass-update positions, prizes, and kills in one click.
          </p>
        </div>

        <Link
          href="/tournaments"
          className="inline-flex h-11 items-center rounded-lg border border-[#3B315E] bg-[#130F21] px-4 text-sm font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
        >
          ← All Tournaments
        </Link>
      </div>

      <TournamentDeskManager
        desk={desk}
        tiers={tiers}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
