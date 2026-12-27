import { redirect } from 'next/navigation'
import {
  AI_MCP_TOOLS,
  listAiActivityForCms,
  listAiApiKeys,
  requiresApprovalQueue,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { AiConnectManager, type AiActivityItem } from '@/components/ai-connect-manager'

export const dynamic = 'force-dynamic'

export default async function AiConnectPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const keys = await listAiApiKeys(actor)
  let activity: AiActivityItem[] = []
  try {
    activity = await listAiActivityForCms(actor, 60)
  } catch {
    activity = []
  }

  const tools = AI_MCP_TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    properties: Object.keys(
      (t.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties ?? {}
    ),
  }))

  const backendBaseUrl =
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    'http://localhost:4000'

  return (
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8">
      <AiConnectManager
        initialKeys={keys}
        initialActivity={activity}
        tools={tools}
        backendBaseUrl={backendBaseUrl}
        actorEmail={actor.email}
        actorRole={actor.role}
        requiresReview={requiresApprovalQueue(actor)}
      />
    </div>
  )
}
