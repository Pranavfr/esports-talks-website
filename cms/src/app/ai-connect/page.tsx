import { redirect } from 'next/navigation'
import { listAiApiKeys, requiresApprovalQueue } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { AiConnectManager } from '@/components/ai-connect-manager'

export const dynamic = 'force-dynamic'

export default async function AiConnectPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const keys = await listAiApiKeys(actor)
  const backendBaseUrl =
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    'http://localhost:4000'

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <AiConnectManager
        initialKeys={keys}
        backendBaseUrl={backendBaseUrl}
        actorEmail={actor.email}
        actorRole={actor.role}
        requiresReview={requiresApprovalQueue(actor)}
      />
    </div>
  )
}
