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

export default async function CmsCreatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ audienceConnection?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')
  const { audienceConnection } = await searchParams
  const audienceConnectionStatus =
    audienceConnection === 'connected' || audienceConnection === 'denied'
      ? audienceConnection
      : null

  if (!hasPermission(actor, 'manage_creators')) {
    return (
      <div className="rounded-xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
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
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
          Content / Creators &amp; Staff
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Content Creators, Streamers &amp; Staff
        </h1>
        <p className="mt-1 text-sm text-[#9A96A8]">
          Add YouTubers, streamers, content creators, coaches, and casters under
          any organization or independently.
        </p>
      </div>
      <CreatorsManager
        initialCreators={creators}
        orgs={orgs}
        games={games}
        canArchive={hasPermission(actor, 'archive_entity')}
        canDelete={hasPermission(actor, 'hard_delete') || hasPermission(actor, 'archive_entity')}
        isSuperAdmin={actor.role === 'super_admin'}
        audienceConnectionStatus={audienceConnectionStatus}
      />
    </div>
  )
}
