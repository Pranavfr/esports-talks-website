'use client'

import type { SocialProfiles } from '@esportstalks/backend'

function KickIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3 3h6v5.5L14.5 3H21v6h-4v2h4v4h-4v2h4v4h-6.5L9 15.5V21H3V3z" />
    </svg>
  )
}

function InstagramIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function YouTubeIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23 12s0-3.5-.45-5.18a2.85 2.85 0 0 0-2-2C18.88 4.38 12 4.38 12 4.38s-6.88 0-8.55.44a2.85 2.85 0 0 0-2 2C1 8.5 1 12 1 12s0 3.5.45 5.18a2.85 2.85 0 0 0 2 2c1.67.44 8.55.44 8.55.44s6.88 0 8.55-.44a2.85 2.85 0 0 0 2-2C23 15.5 23 12 23 12zM9.75 15.25V8.75L15.5 12l-5.75 3.25z" />
    </svg>
  )
}

function XTwitterIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2H21.5l-7.11 8.126L22.75 22h-6.548l-5.128-6.706L5.2 22H1.94l7.604-8.69L1.5 2h6.714l4.636 6.13L18.244 2zm-1.142 18h1.804L7.23 3.9H5.294L17.102 20z" />
    </svg>
  )
}

function TwitchIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4.265 3L3 6.236v13.223h4.502V22l2.531-2.541h3.657L21 12.148V3H4.265zm15.05 8.445l-2.813 2.813h-4.502l-2.531 2.531v-2.531H5.53V4.688h13.785v6.757zM16.5 7.219h-1.688v4.5H16.5v-4.5zm-4.5 0h-1.688v4.5H12v-4.5z" />
    </svg>
  )
}

const SOCIAL_META: {
  key: keyof Pick<SocialProfiles, 'kick' | 'instagram' | 'youtube' | 'x' | 'twitch'>
  label: string
  placeholder: string
  Icon: React.ComponentType<{ className?: string }>
}[] = [
  {
    key: 'kick',
    label: 'Kick',
    placeholder: 'https://kick.com/...',
    Icon: KickIcon,
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: 'https://instagram.com/...',
    Icon: InstagramIcon,
  },
  {
    key: 'youtube',
    label: 'YouTube',
    placeholder: 'https://youtube.com/@...',
    Icon: YouTubeIcon,
  },
  {
    key: 'x',
    label: 'Twitter / X',
    placeholder: 'https://x.com/...',
    Icon: XTwitterIcon,
  },
  {
    key: 'twitch',
    label: 'Twitch',
    placeholder: 'https://twitch.tv/...',
    Icon: TwitchIcon,
  },
]

export function SocialLinksFields({
  socials,
  onChange,
}: {
  socials: SocialProfiles
  onChange: (next: SocialProfiles) => void
}) {
  return (
    <div className="space-y-2 rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
        Social Media Links
      </p>
      <div className="space-y-2">
        {SOCIAL_META.map(({ key, label, placeholder, Icon }) => (
          <div key={key} className="flex items-center gap-2">
            <span
              title={label}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] text-[#231048]"
            >
              <Icon className="h-4 w-4" />
            </span>
            <input
              aria-label={`${label} URL`}
              value={socials[key] ?? ''}
              onChange={(e) =>
                onChange({ ...socials, [key]: e.target.value })
              }
              placeholder={placeholder}
              className="h-10 min-w-0 flex-1 rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3 text-xs text-[#1A1233] placeholder-[#5C5575]"
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SocialIconsRow({ socials }: { socials?: SocialProfiles | null }) {
  if (!socials) return null
  const active = SOCIAL_META.filter(({ key }) => Boolean(socials[key]))
  if (active.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {active.map(({ key, label, Icon }) => (
        <a
          key={key}
          href={socials[key]}
          target="_blank"
          rel="noreferrer"
          title={label}
          aria-label={label}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCD6EC] bg-[#EEE7FB] text-[#231048] transition hover:bg-[#6B2CD9] hover:text-white"
        >
          <Icon className="h-3.5 w-3.5" />
        </a>
      ))}
    </div>
  )
}
