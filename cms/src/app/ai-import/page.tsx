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
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8">
      <AiImportManager
        games={games.map((g) => ({ slug: g.slug, name: g.name }))}
        requiresReview={requiresApprovalQueue(actor)}
      />
    </div>
  )
}
