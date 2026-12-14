'use client'

import Link from 'next/link'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
      <div className="et-card mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#991B1B]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-[#2A1556]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[#5F5875]">
          {error.message || 'We could not load this page right now.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B1D6E]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E4DCF4] bg-white px-5 py-2.5 text-sm font-semibold text-[#2A1556] hover:border-[#5B2FA3]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
