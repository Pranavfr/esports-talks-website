import { redirect } from 'next/navigation'
import { listGamesForAi, requiresApprovalQueue } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { AiImportManager } from '@/components/ai-import-manager'

export const dynamic = 'force-dynamic'

export default async function AiImportPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const games = await listGamesForAi()

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <AiImportManager
        games={games.map((g) => ({ slug: g.slug, name: g.name }))}
        requiresReview={requiresApprovalQueue(actor)}
      />
    </div>
  )
}
