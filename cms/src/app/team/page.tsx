import { redirect } from 'next/navigation'
import {
  listAdminUsers,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { TeamManager } from '@/components/team-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTeamPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_users')) {
    return (
      <>
        <div className="rounded-2xl border border-[#B3223A] bg-[#FBE0E4] p-6 text-sm text-[#B3223A]">
          Super Admin access required to manage team accounts and RBAC roles.
        </div>
      </>
    )
  }

  const [members, games] = await Promise.all([
    listAdminUsers(actor),
    listGamesAll(),
  ])

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-[#1A1233]">
            Team &amp; Role-Based Access Control (RBAC)
          </h1>
          <p className="text-xs text-[#5C5575]">
            Invite your 5–6 data editors &amp; writers, assign roles, and
            restrict Game Editors to specific games.
          </p>
        </div>
        <TeamManager initialMembers={members} games={games} />
      </div>
    </>
  )
}
