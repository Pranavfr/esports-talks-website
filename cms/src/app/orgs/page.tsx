import { redirect } from 'next/navigation'
import {
  listOrgsWithDetails,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { OrgsManager } from '@/components/orgs-manager'

export const dynamic = 'force-dynamic'

export default async function CmsOrgsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (
    !hasPermission(actor, 'manage_orgs') &&
    !hasPermission(actor, 'manage_teams')
  ) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Organizations &amp; Rosters.
      </div>
    )
  }

  const [orgs, games] = await Promise.all([
    listOrgsWithDetails(),
    listGamesAll(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
          Content / Organizations
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Organizations &amp; Multi-Game Rosters
        </h1>
        <p className="mt-1 text-sm text-[#9A96A8]">
          Divide and filter organizations by region, add competing games directly
          on creation, and manage multi-region rosters &amp; players under each org.
        </p>
      </div>
      <OrgsManager
        initialOrgs={orgs}
        games={games}
        canEdit={hasPermission(actor, 'manage_orgs')}
        canVerify={hasPermission(actor, 'lock_verified')}
        canArchive={hasPermission(actor, 'archive_entity')}
        canDelete={hasPermission(actor, 'hard_delete') || hasPermission(actor, 'archive_entity')}
        isSuperAdmin={actor.role === 'super_admin'}
      />
    </div>
  )
}
