import Link from 'next/link'
import { Award } from 'lucide-react'
import type { PublicEntityCredit } from '@esportstalks/backend'

interface CreditsBarProps {
  credits: PublicEntityCredit[]
}

export function CreditsBar({ credits }: CreditsBarProps) {
  if (!credits || credits.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#0B0814]/75 px-4 py-3 text-sm text-white/75 backdrop-blur-xl">
      <Award className="h-4 w-4 shrink-0 text-[#C4A8FF]" aria-hidden="true" />
      <span className="font-semibold text-white">Page credits:</span>
      {credits.map((credit, idx) => (
        <span key={`${credit.handle}-${idx}`} className="inline-flex items-center gap-1">
          <Link
            href={`/contributors/${encodeURIComponent(credit.handle)}`}
            prefetch={false}
            className="font-semibold text-[#C4A8FF] transition hover:text-white hover:underline"
          >
            {credit.displayName ? `${credit.displayName}` : `@${credit.handle}`}
          </Link>
          {credit.roleLabel && (
            <span className="text-xs text-white/55">({credit.roleLabel})</span>
          )}
          {idx < credits.length - 1 && (
            <span className="text-white/35" aria-hidden="true">
              ·
            </span>
          )}
        </span>
      ))}
    </div>
  )
}
