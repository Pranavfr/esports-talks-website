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
      className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-6"
    >
      <p className="font-mono text-xs text-[#9CA3AF] uppercase tabular-nums">
        Page <span className="font-bold text-white">{currentPage}</span> of{' '}
        <span className="font-bold text-white">{totalPages}</span>
      </p>
      <div className="flex items-center gap-2">
        {currentPage > 1 ? (
          <Link
            href={buildHref(currentPage - 1)}
            className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-white/[0.1] bg-[#111115] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/[0.25] hover:bg-[#15151A]"
          >
            <ChevronLeft className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
            Prev
          </Link>
        ) : (
          <span className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-white/[0.06] bg-[#0B0B10] px-4 py-2 font-mono text-xs font-bold text-zinc-600 uppercase">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Prev
          </span>
        )}
        {currentPage < totalPages ? (
          <Link
            href={buildHref(currentPage + 1)}
            className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-white/[0.1] bg-[#111115] px-4 py-2 font-mono text-xs font-bold text-white uppercase transition hover:border-white/[0.25] hover:bg-[#15151A]"
          >
            Next
            <ChevronRight className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
          </Link>
        ) : (
          <span className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-white/[0.06] bg-[#0B0B10] px-4 py-2 font-mono text-xs font-bold text-zinc-600 uppercase">
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  )
}
