import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PageBackdrop } from '@/components/layout/PageBackdrop'

export const metadata: Metadata = {
  title: 'Rebuilding EsportsTalks',
  description: 'We are rebuilding EsportsTalks. Check back soon or apply to contribute.',
}

export default function RevampPage() {
  return (
    <div className="relative z-0 flex min-h-[82vh] flex-col items-center justify-center px-4 py-16 text-center text-white">
      <PageBackdrop src="/Moody Purple Esports Arena Background.png" />

      <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#0B0814]/65 p-8 shadow-2xl backdrop-blur-xl sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="EsportsTalks"
          className="mx-auto h-24 w-24 rounded-2xl border border-white/25 bg-white/95 object-cover p-1.5 shadow-lg"
        />

        <span className="mt-6 inline-block rounded-full border border-[#8E5CF6]/40 bg-[#5B2FA3]/30 px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-[#C4A8FF] uppercase">
          Revamp in Progress
        </span>

        <h1 className="mt-4 font-heading text-3xl font-extrabold text-white sm:text-4xl">
          We are rebuilding
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-white/75">
          EsportsTalks is getting a fresh coat of paint. We&apos;ll be live shortly — or apply below to join our editorial &amp; data crew.
        </p>

        <div className="mt-6 flex justify-center">
          <Link
            href="/contribute"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#190D33] shadow-sm transition hover:bg-[#EDE6FA]"
          >
            Become a Contributor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}
