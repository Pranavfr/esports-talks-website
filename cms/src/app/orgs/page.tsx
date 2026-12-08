import { redirect } from 'next/navigation'
import { listOrgsWithDetails } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { OrgsManager } from '@/components/orgs-manager'

export const dynamic = 'force-dynamic'

export default async function CmsOrgsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const orgs = await listOrgsWithDetails()

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-[#1A1233]">
            Organizations &amp; Multi-Game Rosters
          </h1>
          <p className="text-xs text-[#5C5575]">
            Create organizations, manage rebrand aliases, and open an org to add
            game teams and players directly under it.
          </p>
        </div>
        <OrgsManager initialOrgs={orgs} />
      </div>
    </>
  )
}
