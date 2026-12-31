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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-[#111115] px-6 py-12 text-center text-white">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] bg-[#15151A] text-[#C4B5FD]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-base font-black tracking-tight text-white uppercase">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[#9CA3AF]">{description}</p>
      <Link
        href={actionHref}
        className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl border border-white/[0.12] bg-[#15151A] px-5 py-2 font-mono text-xs font-bold tracking-wider text-white uppercase transition hover:border-white/[0.25] hover:bg-white/[0.06]"
      >
        {actionLabel}
      </Link>
    </div>
  )
}
