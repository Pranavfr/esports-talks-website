import { redirect } from 'next/navigation'
import {
  listCreatorsAll,
  listOrgsWithDetails,
  listGamesAll,
  hasPermission,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CreatorsManager } from '@/components/creators-manager'

export const dynamic = 'force-dynamic'

export default async function CmsCreatorsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_creators')) {
    return (
      <div className="rounded-2xl border border-[#B3223A] bg-[#FBE0E4] p-6 text-sm text-[#B3223A]">
        Your role does not have permission to manage Organization Content
        Creators. Ask Super Admin to enable &quot;Org Content Creators &amp;
        Streamers&quot; in Team &amp; Roles.
      </div>
    )
  }

  const [creators, orgs, games] = await Promise.all([
    listCreatorsAll(),
    listOrgsWithDetails(),
    listGamesAll(),
  ])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#1A1233]">
          Content Creators, Streamers &amp; Staff
        </h1>
        <p className="text-xs text-[#5C5575]">
          Add YouTubers, streamers, content creators, coaches, and casters under
          any organization or independently. Available to Game Data Editors and
          above.
        </p>
      </div>
      <CreatorsManager initialCreators={creators} orgs={orgs} games={games} />
    </div>
  )
}
