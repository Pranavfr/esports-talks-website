import Link from 'next/link'
import { Award } from 'lucide-react'
import type { PublicEntityCredit } from '@esportstalks/backend'

interface CreditsBarProps {
  credits: PublicEntityCredit[]
}

export function CreditsBar({ credits }: CreditsBarProps) {
  if (!credits || credits.length === 0) return null

  return (
    <div className="et-card flex flex-wrap items-center gap-2 px-4 py-3 text-sm text-[#5F5875]">
      <Award className="h-4 w-4 shrink-0 text-[#5B2FA3]" aria-hidden="true" />
      <span className="font-semibold text-[#2A1556]">Page credits:</span>
      {credits.map((credit, idx) => (
        <span key={`${credit.handle}-${idx}`} className="inline-flex items-center gap-1">
          <Link
            href={`/contributors/${encodeURIComponent(credit.handle)}`}
            className="font-semibold text-[#5B2FA3] hover:underline"
          >
            @{credit.handle}
          </Link>
          {credit.roleLabel && (
            <span className="text-xs text-[#5F5875]">({credit.roleLabel})</span>
          )}
          {idx < credits.length - 1 && <span aria-hidden="true">·</span>}
        </span>
      ))}
    </div>
  )
}
