import type { SocialProfiles } from '@esportstalks/backend'
import { ExternalLink } from 'lucide-react'

const PLATFORM_LABELS: Array<{ key: keyof SocialProfiles; label: string }> = [
  { key: 'youtube', label: 'YouTube' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'x', label: 'X' },
  { key: 'twitch', label: 'Twitch' },
  { key: 'kick', label: 'Kick' },
  { key: 'liquipedia', label: 'Liquipedia' },
]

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
          className="inline-flex items-center gap-1 rounded-lg border border-purple-500/25 bg-purple-950/40 px-2.5 py-1 text-xs font-semibold text-purple-200 transition hover:border-purple-400/60 hover:text-white"
        >
          <span>{label}</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      ))}
    </div>
  )
}
