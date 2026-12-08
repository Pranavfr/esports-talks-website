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
    <>
      <div className="space-y-5">
        <Link
          href="/orgs"
          className="inline-block text-xs font-semibold text-[#6B2CD9] hover:text-[#1A1233]"
        >
          ← Back to Organizations
        </Link>
        <div>
          <h1 className="text-2xl font-black text-[#1A1233]">
            {org.name} [{org.shortCode}]
          </h1>
          <p className="text-xs text-[#5C5575]">
            {org.country} · Manage game rosters and add/sign players directly
            under this organization.
          </p>
        </div>
        <OrgDetailManager org={org} games={games} allPlayers={allPlayers} />
      </div>
    </>
  )
}
