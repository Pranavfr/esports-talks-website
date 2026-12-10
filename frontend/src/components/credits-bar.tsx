import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { getPublicEntityCredits, type PublicEntityCredit } from '@esportstalks/backend'

export async function CreditsBar({
  entityType,
  entityId,
  credits: passedCredits,
  entityLabel = 'page',
}: {
  entityType?: 'org' | 'player' | 'tournament'
  entityId?: string
  credits?: PublicEntityCredit[]
  entityLabel?: string
}) {
  const credits =
    passedCredits ??
    (entityType && entityId
      ? await getPublicEntityCredits(entityType, entityId).catch(() => [])
      : [])

  if (!credits || credits.length === 0) return null

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#232B3D] bg-[#141925] px-5 py-3.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-[#9AA6BF]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Verified &amp; maintained by</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {credits.map((c) => (
            <Link
              key={c.handle}
              href={`/contributors/${c.handle}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#2A3142] bg-[#1C2333] px-3 py-1 font-semibold text-[#E8ECF4] transition hover:border-[var(--game-accent,#C6F135)] hover:text-[var(--game-accent,#C6F135)]"
            >
              <span>{c.displayName}</span>
              <span className="font-mono text-[10px] text-[#9AA6BF]">
                ({c.editsCount})
              </span>
            </Link>
          ))}
        </div>
      </div>

      <Link
        href="/contribute"
        className="inline-flex min-h-[36px] items-center font-semibold text-[var(--game-accent,#C6F135)] hover:underline"
      >
        Spot an update for this {entityLabel}? Contribute →
      </Link>
    </section>
  )
}
