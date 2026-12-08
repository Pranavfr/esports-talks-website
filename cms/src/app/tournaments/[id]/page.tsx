import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  getTournamentDeskById,
  listTournamentTiers,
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

  const { id } = await params
  const [desk, tiers] = await Promise.all([
    getTournamentDeskById(id),
    listTournamentTiers(),
  ])
  if (!desk) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
            Tournaments / {desk.game?.shortName ?? 'Game'} ·{' '}
            {desk.tournament.tier} · {desk.tournament.status}
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#1A1233]">
            {desk.tournament.name} — Mass Tournament Desk
          </h1>
          <p className="mt-1 text-sm text-[#5C5575]">
            Add participating organizations/teams, auto-load their players, and
            mass-update positions, prizes, and kills in one click.
          </p>
        </div>

        <Link
          href="/tournaments"
          className="inline-flex h-11 items-center rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB]"
        >
          ← All Tournaments
        </Link>
      </div>

      <TournamentDeskManager desk={desk} tiers={tiers} />
    </div>
  )
}
