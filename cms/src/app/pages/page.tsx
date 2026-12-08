import { redirect } from 'next/navigation'
import { getDynamicPages } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { PagesEditor } from '@/components/pages-editor'

export const dynamic = 'force-dynamic'

export default async function CmsPagesManager() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')
  const pages = await getDynamicPages()

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-[#1A1233]">Dynamic Pages</h1>
          <p className="text-xs text-[#5C5575]">
            Create or edit any page served at /p/[slug] on the public frontend.
          </p>
        </div>
        <PagesEditor initialPages={pages} />
      </div>
    </>
  )
}
