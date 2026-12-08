import { redirect } from 'next/navigation'
import {
  getPublicShellData,
  getHomeSectionsData,
  listNavigationItemsAll,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { SiteEditor } from '@/components/site-editor'

export const dynamic = 'force-dynamic'

export default async function CmsSitePage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [shell, sections, navItems] = await Promise.all([
    getPublicShellData(),
    getHomeSectionsData(),
    listNavigationItemsAll(),
  ])

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-[#1A1233]">
            Site, Navigation &amp; Homepage Builder
          </h1>
          <p className="text-xs text-[#5C5575]">
            Update headlines, hero banner, social channels, announcement ticker,
            navigation links, and homepage section visibility.
          </p>
        </div>
        <SiteEditor
          initialSettings={shell.settings}
          initialSections={sections}
          initialNavItems={navItems}
        />
      </div>
    </>
  )
}
