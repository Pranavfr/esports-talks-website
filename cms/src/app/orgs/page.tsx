import { redirect } from 'next/navigation'
import { listOrgsWithDetails, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { OrgsManager } from '@/components/orgs-manager'

export const dynamic = 'force-dynamic'

export default async function CmsOrgsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const orgs = await listOrgsWithDetails()

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Content / Organizations
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Organizations &amp; Multi-Game Rosters
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Create organizations, manage rebrand aliases, and open an org to add
          game teams and players directly under it.
        </p>
      </div>
      <OrgsManager
        initialOrgs={orgs}
        canEdit={hasPermission(actor, 'manage_orgs')}
        canVerify={hasPermission(actor, 'lock_verified')}
        canArchive={hasPermission(actor, 'archive_entity')}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
