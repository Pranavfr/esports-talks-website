import { redirect } from 'next/navigation'
import {
  getPublicShellData,
  getHomeSectionsData,
  hasPermission,
  listNavigationItemsAll,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { SiteEditor } from '@/components/site-editor'

export const dynamic = 'force-dynamic'

export default async function CmsSitePage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_site')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm text-[#FCA5A5]">
        Access denied: your role does not allow editing site settings or homepage layout.
      </div>
    )
  }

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
