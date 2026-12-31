import Link from 'next/link'
import { Award } from 'lucide-react'
import type { PublicEntityCredit } from '@esportstalks/backend'

interface CreditsBarProps {
  credits: PublicEntityCredit[]
}

export function CreditsBar({ credits }: CreditsBarProps) {
  if (!credits || credits.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#111115] px-4 py-3 text-xs text-[#9CA3AF] sm:text-sm">
      <Award className="h-4 w-4 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
      <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-white uppercase">
        Contributors:
      </span>
      {credits.map((credit, idx) => (
        <span key={`${credit.handle}-${idx}`} className="inline-flex items-center gap-1">
          <Link
            href={`/contributors/${encodeURIComponent(credit.handle)}`}
            prefetch={false}
            className="font-heading font-bold text-[#C4B5FD] transition hover:text-white hover:underline"
          >
            {credit.displayName ? credit.displayName : `@${credit.handle}`}
          </Link>
          {credit.roleLabel && (
            <span className="font-mono text-[10px] text-[#71717A]">
              ({credit.roleLabel})
            </span>
          )}
          {idx < credits.length - 1 && (
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
          )}
        </span>
      ))}
    </div>
  )
}
