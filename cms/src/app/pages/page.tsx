import { redirect } from 'next/navigation'
import { getDynamicPages, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { PagesEditor } from '@/components/pages-editor'

export const dynamic = 'force-dynamic'

export default async function CmsPagesManager() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')
  const pages = await getDynamicPages()

  return (
    <>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-[#F4F1FA]">Dynamic Pages</h1>
          <p className="text-xs text-[#A79EC2]">
            Create or edit any page served at /p/[slug] on the public frontend.
          </p>
        </div>
        <PagesEditor
          initialPages={pages}
          canDelete={hasPermission(actor, 'hard_delete')}
        />
      </div>
    </>
  )
}
