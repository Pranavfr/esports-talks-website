import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  currentPage: number
  totalPages: number
  basePath: string
  searchParams?: Record<string, string | undefined>
}

export function Pagination({
  currentPage,
  totalPages,
  basePath,
  searchParams = {},
}: PaginationProps) {
  if (totalPages <= 1) return null

  const buildHref = (page: number) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(searchParams)) {
      if (v && k !== 'page') params.set(k, v)
    }
    if (page > 1) params.set('page', String(page))
    const qs = params.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6"
    >
      <p className="text-sm text-white/65">
        Page <span className="font-mono font-bold text-white">{currentPage}</span> of{' '}
        <span className="font-mono font-bold text-white">{totalPages}</span>
      </p>
      <div className="flex items-center gap-2">
        {currentPage > 1 ? (
          <Link
            href={buildHref(currentPage - 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/15 bg-[#0B0814]/80 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xl transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/30"
          >
            <ChevronLeft className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-white/35">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </span>
        )}
        {currentPage < totalPages ? (
          <Link
            href={buildHref(currentPage + 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/15 bg-[#0B0814]/80 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xl transition hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/30"
          >
            Next
            <ChevronRight className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
          </Link>
        ) : (
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-white/35">
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  )
}
