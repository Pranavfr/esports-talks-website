import { redirect } from 'next/navigation'
import { listOrgsWithDetails } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { OrgsManager } from '@/components/orgs-manager'

export const dynamic = 'force-dynamic'

export default async function CmsOrgsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const orgs = await listOrgsWithDetails()

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">
            Organizations &amp; Multi-Game Rosters
          </h1>
          <p className="text-xs text-purple-200/70">
            Create organizations, manage rebrand aliases, and open an org to add
            game teams and players directly under it.
          </p>
        </div>
        <OrgsManager initialOrgs={orgs} />
      </div>
    </CmsShell>
  )
}
