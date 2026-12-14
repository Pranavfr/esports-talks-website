'use client'

import Link from 'next/link'

export default function OrgError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
      <div className="et-card p-8 text-center">
        <h1 className="text-xl font-bold text-[#2A1556]">
          Could not load organisation
        </h1>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="min-h-[44px] rounded-xl bg-[#5B2FA3] px-5 py-2 text-sm font-semibold text-white"
          >
            Retry
          </button>
          <Link
            href="/orgs"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E4DCF4] bg-white px-5 py-2 text-sm font-semibold text-[#2A1556]"
          >
            All organisations
          </Link>
        </div>
      </div>
    </div>
  )
}
