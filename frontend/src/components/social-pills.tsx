import type { SocialProfiles } from '@esportstalks/backend'
import { BookOpen, Globe, Mail } from 'lucide-react'

const PLATFORM_LABELS: Array<{ key: keyof SocialProfiles; label: string }> = [
  { key: 'youtube', label: 'YouTube' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'x', label: 'X' },
  { key: 'twitch', label: 'Twitch' },
  { key: 'kick', label: 'Kick' },
  { key: 'liquipedia', label: 'Liquipedia' },
]

export function SocialPlatformIcon({
  platform,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  platform: string
  className?: string
}) {
  const p = platform.toLowerCase()

  if (p.includes('youtube') || p === 'yt') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-red-400`} aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    )
  }

  if (p.includes('instagram') || p === 'ig') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-pink-400`} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    )
  }

  if (p === 'x' || p.includes('twitter') || /\bx\b/.test(p)) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-white`} aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    )
  }

  if (p.includes('email') || p.includes('mail')) {
    return <Mail className={`${className} text-amber-300`} aria-hidden="true" />
  }

  if (p.includes('twitch')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-violet-400`} aria-hidden="true">
        <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
      </svg>
    )
  }

  if (p.includes('kick')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-emerald-400`} aria-hidden="true">
        <path d="M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z" />
      </svg>
    )
  }

  if (p.includes('discord')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-indigo-400`} aria-hidden="true">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z" />
      </svg>
    )
  }

  if (p.includes('liquipedia')) {
    return <BookOpen className={`${className} text-sky-400`} aria-hidden="true" />
  }

  return <Globe className={`${className} text-purple-300`} aria-hidden="true" />
}

export function SocialPills({
  socials,
}: {
  socials?: SocialProfiles | null
}) {
  if (!socials) return null
  const active = PLATFORM_LABELS.filter(({ key }) => Boolean(socials[key]))
  if (active.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {active.map(({ key, label }) => (
        <a
          key={key}
          href={socials[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#232B3D] bg-[#1C2333] px-3.5 py-1.5 text-xs font-medium text-[#E8ECF4] transition hover:border-[var(--game-accent,#C6F135)] hover:text-[var(--game-accent,#C6F135)]"
        >
          <SocialPlatformIcon platform={key} className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </a>
      ))}
    </div>
  )
}
