import { redirect } from 'next/navigation'
import { getDynamicPages } from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { PagesEditor } from '@/components/pages-editor'

export const dynamic = 'force-dynamic'

export default async function CmsPagesManager() {
  const session = await getCmsSession()
  if (!session) redirect('/login')
  const pages = await getDynamicPages()

  return (
    <CmsShell email={session.email}>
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
