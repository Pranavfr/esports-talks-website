import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  getDb,
  getMyActivityData,
  isDatabaseConfigured,
  requiresApprovalQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { MyActivityClient } from '@/components/my-activity-client'
import { ContributorProfileEditor } from '@/components/contributor-profile-editor'

export const dynamic = 'force-dynamic'

export default async function CmsMyActivityPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const loadProfile = async () => {
    if (!isDatabaseConfigured()) return null
    const db = getDb()
    const [row] = await db
      .select({
        avatarUrl: adminUsers.avatarUrl,
        bio: adminUsers.bio,
        socials: adminUsers.socials,
      })
      .from(adminUsers)
      .where(eq(adminUsers.email, actor.email.toLowerCase()))
      .limit(1)
    return row ?? null
  }

  const [activity, profileRow, resolvedParams] = await Promise.all([
    getMyActivityData(actor),
    loadProfile(),
    searchParams ?? Promise.resolve({} as { tab?: string }),
  ])

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Personal Workspace &amp; Audit History
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          My Activity
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Review your detailed action logs, track approval-mode submissions,
          and revise or resubmit any tasks returned by reviewers.
        </p>
      </div>

      <ContributorProfileEditor
        displayName={actor.displayName}
        initialAvatarUrl={profileRow?.avatarUrl ?? null}
        initialBio={profileRow?.bio ?? null}
        initialSocials={profileRow?.socials ?? {}}
      />

      <MyActivityClient
        userEmail={actor.email}
        requireApproval={requiresApprovalQueue(actor)}
        initialLogs={activity.logs}
        initialSubmissions={activity.submissions}
        initialStats={activity.stats}
        initialTab={resolvedParams?.tab}
      />
    </div>
  )
}
