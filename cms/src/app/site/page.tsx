import { redirect } from 'next/navigation'
import {
  getPublicShellData,
  getHomeSectionsData,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { SiteEditor } from '@/components/site-editor'

export const dynamic = 'force-dynamic'

export default async function CmsSitePage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [shell, sections] = await Promise.all([
    getPublicShellData(),
    getHomeSectionsData(),
  ])

  return (
    <CmsShell email={actor.email} role={actor.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">
            Site &amp; Homepage Builder
          </h1>
          <p className="text-xs text-purple-200/70">
            Update headlines, announcement ticker, region defaults, and
            homepage section visibility without touching code.
          </p>
        </div>
        <SiteEditor
          initialSettings={shell.settings}
          initialSections={sections}
        />
      </div>
    </CmsShell>
  )
}
