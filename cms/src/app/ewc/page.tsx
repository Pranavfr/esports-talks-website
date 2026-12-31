import { redirect } from 'next/navigation'
import { hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { EwcManager } from '@/components/ewc-manager'

export const dynamic = 'force-dynamic'

export default async function EwcCmsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const allowed =
    actor.role === 'super_admin' || hasPermission(actor, 'manage_tournaments')
  if (!allowed) redirect('/')

  return <EwcManager />
}
