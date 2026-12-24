import { redirect } from 'next/navigation'
import {
  hasPermission,
  listCommunitySubmissions,
  listReviewQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { ReviewsManager } from '@/components/reviews-manager'
import { CommunitySubmissionsReviewer } from '@/components/community-submissions-reviewer'

export const dynamic = 'force-dynamic'

export default async function CmsReviewsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'review_queue')) {
    return (
      <div className="rounded-xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Managing Editor, Stats Lead, or Super Admin access required to approve
        submissions in the Review Queue.
      </div>
    )
  }

  const [items, communityItems] = await Promise.all([
    listReviewQueue(actor),
    listCommunitySubmissions(actor),
  ])

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Audience / Editorial Review
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Editorial Review &amp; Approval Queue
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Approve or return submissions from writers or editors who do not have
          direct publish permissions.
        </p>
      </div>
      <CommunitySubmissionsReviewer initialItems={communityItems} />
      <ReviewsManager
        initialItems={items}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
