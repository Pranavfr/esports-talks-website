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
      className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DCF4] pt-6"
    >
      <p className="text-sm text-[#5F5875]">
        Page <span className="font-semibold text-[#1E1633]">{currentPage}</span> of{' '}
        <span className="font-semibold text-[#1E1633]">{totalPages}</span>
      </p>
      <div className="flex items-center gap-2">
        {currentPage > 1 ? (
          <Link
            href={buildHref(currentPage - 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E4DCF4] bg-white px-4 py-2 text-sm font-semibold text-[#2A1556] hover:border-[#5B2FA3]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E4DCF4] bg-[#F6F3FC] px-4 py-2 text-sm font-semibold text-[#5F5875] opacity-60">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </span>
        )}
        {currentPage < totalPages ? (
          <Link
            href={buildHref(currentPage + 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E4DCF4] bg-white px-4 py-2 text-sm font-semibold text-[#2A1556] hover:border-[#5B2FA3]"
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E4DCF4] bg-[#F6F3FC] px-4 py-2 text-sm font-semibold text-[#5F5875] opacity-60">
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  )
}
