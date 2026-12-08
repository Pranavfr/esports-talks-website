import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import {
  getOrgById,
  listGamesAll,
  listPlayersFull,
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

  const { id } = await params
  const [org, games, allPlayers] = await Promise.all([
    getOrgById(id),
    listGamesAll(),
    listPlayersFull(),
  ])
  if (!org) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
            Organizations / {org.shortCode}
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#1A1233]">
            {org.name} [{org.shortCode}]
          </h1>
          <p className="mt-1 text-sm text-[#5C5575]">
            {org.country} · Manage game rosters and add/sign or remove players
            directly under this organization.
          </p>
        </div>

        <Link
          href="/orgs"
          className="inline-flex h-11 items-center rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB]"
        >
          ← All Organizations
        </Link>
      </div>

      <OrgDetailManager org={org} games={games} allPlayers={allPlayers} />
    </div>
  )
}
