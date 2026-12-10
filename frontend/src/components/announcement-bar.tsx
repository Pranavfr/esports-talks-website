import Link from 'next/link'
import { Megaphone, ArrowRight } from 'lucide-react'
import type { SiteSettingsData } from '@esportstalks/backend'

export function AnnouncementBar({ settings }: { settings: SiteSettingsData }) {
  if (!settings.announcementActive || !settings.announcementText?.trim()) {
    return null
  }

  const content = (
    <div className="mx-auto flex max-w-[1280px] items-center justify-center gap-2 px-6 py-2 text-xs font-medium text-[#E8ECF4]">
      <Megaphone className="h-3.5 w-3.5 shrink-0 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
      <span className="truncate">{settings.announcementText}</span>
      {settings.announcementUrl && (
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--game-accent,#C6F135)]" aria-hidden="true" />
      )}
    </div>
  )

  return (
    <div className="border-b border-[#232B3D] bg-[#141925]">
      {settings.announcementUrl ? (
        <Link
          href={settings.announcementUrl}
          className="block transition hover:bg-[#1C2333]"
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  )
}
