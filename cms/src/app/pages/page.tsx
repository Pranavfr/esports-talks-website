import { redirect } from 'next/navigation'
import { getDynamicPages, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { PagesEditor } from '@/components/pages-editor'

export const dynamic = 'force-dynamic'

export default async function CmsPagesManager() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (
    !hasPermission(actor, 'manage_pages') &&
    !hasPermission(actor, 'manage_site')
  ) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Dynamic Pages (/p/[slug]).
      </div>
    )
  }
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
