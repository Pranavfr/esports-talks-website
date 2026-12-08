import { redirect } from 'next/navigation'
import { getDynamicPages } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { PagesEditor } from '@/components/pages-editor'

export const dynamic = 'force-dynamic'

export default async function CmsPagesManager() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')
  const pages = await getDynamicPages()

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">Dynamic Pages</h1>
          <p className="text-xs text-purple-200/70">
            Create or edit any page served at /p/[slug] on the public frontend.
          </p>
        </div>
        <PagesEditor initialPages={pages} />
      </div>
    </CmsShell>
  )
}
