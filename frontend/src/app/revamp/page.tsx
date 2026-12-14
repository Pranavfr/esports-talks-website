import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Rebuilding EsportsTalks',
  description: 'We are rebuilding EsportsTalks. Check back soon.',
}

export default function RevampPage() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="EsportsTalks"
        className="h-[120px] w-[120px] rounded-3xl border border-[#E4DCF4] bg-white object-cover p-2 shadow-sm"
      />
      <h1 className="mt-6 text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
        We are rebuilding
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#5F5875]">
        EsportsTalks v2.0 is getting a fresh coat of paint. We&apos;ll be back live shortly.
      </p>
    </div>
  )
}
