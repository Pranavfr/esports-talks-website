import { redirect } from 'next/navigation'
import { hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { OpsCommandCenter } from '@/components/ops-command-center'

export const dynamic = 'force-dynamic'

export default async function OpsCenterPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const allowed =
    actor.role === 'super_admin' ||
    actor.role === 'managing_editor' ||
    actor.role === 'team_coordinator' ||
    hasPermission(actor, 'view_team_analytics') ||
    hasPermission(actor, 'manage_users')

  if (!allowed) redirect('/')

  return <OpsCommandCenter />
}
