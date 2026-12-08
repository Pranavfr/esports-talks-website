import { redirect } from 'next/navigation'
import { hasPermission, listReviewQueue } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { ReviewsManager } from '@/components/reviews-manager'

export const dynamic = 'force-dynamic'

export default async function CmsReviewsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'review_queue')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Managing Editor, Stats Lead, or Super Admin access required to approve
        submissions in the Review Queue.
      </div>
    )
  }

  const items = await listReviewQueue(actor)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-[#F4F1FA]">
          Editorial Review &amp; Approval Queue
        </h1>
        <p className="text-xs text-[#A79EC2]">
          Approve or return submissions from writers or editors who do not have
          direct publish permissions.
        </p>
      </div>
      <ReviewsManager initialItems={items} />
    </div>
  )
}
