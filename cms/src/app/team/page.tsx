import { redirect } from 'next/navigation'
import {
  listAdminUsers,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { TeamManager } from '@/components/team-manager'

export const dynamic = 'force-dynamic'

export default async function CmsTeamPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_users')) {
    return (
      <CmsShell email={actor.email} role={actor.role}>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/25 p-6 text-sm text-rose-200">
          Super Admin access required to manage team accounts and RBAC roles.
        </div>
      </CmsShell>
    )
  }

  const [members, games] = await Promise.all([
    listAdminUsers(actor),
    listGamesAll(),
  ])

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">
            Team &amp; Role-Based Access Control (RBAC)
          </h1>
          <p className="text-xs text-purple-200/70">
            Invite your 5–6 data editors &amp; writers, assign roles, and
            restrict Game Editors to specific games.
          </p>
        </div>
        <TeamManager initialMembers={members} games={games} />
      </div>
    </CmsShell>
  )
}
