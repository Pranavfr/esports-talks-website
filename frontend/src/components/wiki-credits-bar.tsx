import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import type { PublicEntityCredit } from '@esportstalks/backend'

export function WikiCreditsBar({
  credits,
  entityLabel = 'page',
}: {
  credits: PublicEntityCredit[]
  entityLabel?: string
}) {
  if (!credits || credits.length === 0) return null

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/20 bg-[#0D061B] px-5 py-3.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-purple-200/80">
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          <span>Verified &amp; maintained by</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {credits.map((c) => (
            <Link
              key={c.handle}
              href={`/contributors/${c.handle}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-[#150B2B] px-3 py-1 font-semibold text-white transition hover:border-purple-400 hover:text-purple-200"
            >
              <span>{c.displayName}</span>
              <span className="font-mono text-[10px] text-purple-300/75">
                ({c.editsCount})
              </span>
            </Link>
          ))}
        </div>
      </div>

      <Link
        href="/contribute"
        className="font-semibold text-purple-300 hover:text-white"
      >
        Spot an update for this {entityLabel}? Contribute →
      </Link>
    </section>
  )
}
