'use client'

import Link from 'next/link'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto max-w-lg rounded-[14px] border border-[#232B3D] bg-[#141925] p-8 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#FF876C]">
        Something went wrong
      </p>
      <h1 className="mt-2 font-display text-2xl font-bold text-[#E8ECF4]">
        Unable to load this page
      </h1>
      <p className="mt-2 text-sm text-[#9AA6BF]">
        {error.message || 'An unexpected error occurred while fetching data.'}
      </p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#C6F135] px-4 text-sm font-semibold text-[#0B0E14]"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-4 text-sm font-medium text-[#E8ECF4]"
        >
          Back home
        </Link>
      </div>
    </div>
  )
}
