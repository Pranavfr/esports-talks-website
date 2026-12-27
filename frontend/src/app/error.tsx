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
  void error
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-lg rounded-3xl border border-white/15 bg-[#0B0814]/85 p-8 text-center text-white shadow-2xl backdrop-blur-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/35 bg-rose-500/15 text-rose-300">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-heading text-xl font-extrabold text-white">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-white/70">
          We could not load this page right now. Please try again in a moment.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6E3BC2]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#8E5CF6] hover:bg-white/10"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
