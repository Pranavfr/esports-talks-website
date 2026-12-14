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
    <div className="et-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F6F3FC] text-[#5B2FA3]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-[#2A1556]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#5F5875]">{description}</p>
      <Link
        href={actionHref}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B1D6E]"
      >
        {actionLabel}
      </Link>
    </div>
  )
}
