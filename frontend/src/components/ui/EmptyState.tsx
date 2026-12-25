import Link from 'next/link'
import { Inbox } from 'lucide-react'

interface EmptyStateProps {
  title?: string
  description?: string
  actionLabel?: string
  actionHref?: string
}

export function EmptyState({
  title = 'Nothing here yet',
  description = 'Check back soon or explore another section.',
  actionLabel = 'Back to Home',
  actionHref = '/',
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 px-6 py-12 text-center text-white backdrop-blur-xl">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8E5CF6]/35 bg-[#5B2FA3]/25 text-[#C4A8FF]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-base font-bold text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-white/65">{description}</p>
      <Link
        href={actionHref}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6E3BC2]"
      >
        {actionLabel}
      </Link>
    </div>
  )
}
