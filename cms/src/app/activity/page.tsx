import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, UserCircle2 } from 'lucide-react'
import {
  getMyActivityData,
  requiresApprovalQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { MyActivityClient } from '@/components/my-activity-client'
import { MyNotificationsInbox } from '@/components/my-notifications-inbox'

export const dynamic = 'force-dynamic'

export default async function CmsMyActivityPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>
}) {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [activity, resolvedParams] = await Promise.all([
    getMyActivityData(actor),
    searchParams ?? Promise.resolve({} as { tab?: string }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
        <div>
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

        <Link
          href="/profile"
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-lg border border-[#6B2CD9]/60 bg-[#6B2CD9]/25 px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6B2CD9]/45"
        >
          <UserCircle2 className="h-4 w-4 text-[#C4A8FF]" />
          Edit Public Profile
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <MyNotificationsInbox />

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
