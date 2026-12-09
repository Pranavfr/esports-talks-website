import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  getOrgById,
  listGamesAll,
  listPlayersFull,
  listCreatorsAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { OrgDetailManager } from '@/components/org-detail-manager'

export const dynamic = 'force-dynamic'

export default async function CmsOrgDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_orgs') && !hasPermission(actor, 'manage_teams')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: your role does not have organization or roster permissions.
      </div>
    )
  }

  const { id } = await params
  const [org, games, allPlayers, allCreators] = await Promise.all([
    getOrgById(id),
    listGamesAll(),
    listPlayersFull(),
    listCreatorsAll(),
  ])
  if (!org) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            Organizations / {org.shortCode}
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            {org.name} [{org.shortCode}]
          </h1>
          <p className="mt-1 text-sm text-[#A79EC2]">
            {org.country} · Manage game rosters and add/sign or remove players
            directly under this organization.
          </p>
        </div>

        <Link
          href="/orgs"
          className="inline-flex h-11 items-center rounded-lg border border-[#3B315E] bg-[#130F21] px-4 text-sm font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
        >
          ← All Organizations
        </Link>
      </div>

      <OrgDetailManager
        org={org}
        games={games}
        allPlayers={allPlayers}
        allCreators={allCreators}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
