import { redirect } from 'next/navigation'
import { eq, sql } from 'drizzle-orm'
import {
  getDb,
  hasPermission,
  isDatabaseConfigured,
  listCommunitySubmissions,
  listReviewQueue,
  reviewQueue,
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

  // Load first 40 pending + 20 resolved items initially; deeper pages load on scroll
  const [items, communityItems, pendingCountRows] = await Promise.all([
    listReviewQueue(actor, { pendingLimit: 40, resolvedLimit: 20 }),
    listCommunitySubmissions(actor),
    isDatabaseConfigured()
      ? getDb()
          .select({ cnt: sql<number>`count(*)` })
          .from(reviewQueue)
          .where(eq(reviewQueue.status, 'pending'))
      : Promise.resolve([{ cnt: 0 }]),
  ])

  const totalPendingInDb = Number(pendingCountRows[0]?.cnt) || items.filter((i) => i.status === 'pending').length

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
          Audience / Editorial Review
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Editorial Review &amp; Approval Queue
        </h1>
        <p className="mt-1 text-sm text-[#9A96A8]">
          Approve or return submissions from writers or editors who do not have
          direct publish permissions.
        </p>
      </div>
      <CommunitySubmissionsReviewer initialItems={communityItems} />
      <ReviewsManager
        initialItems={items}
        totalPendingInDb={totalPendingInDb}
        canDelete={hasPermission(actor, 'hard_delete')}
      />
    </div>
  )
}
