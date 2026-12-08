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
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Site / Builder &amp; Navigation
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Site, Navigation &amp; Homepage Builder
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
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
  )
}
