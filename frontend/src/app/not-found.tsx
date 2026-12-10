import Link from 'next/link'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg rounded-[14px] border border-[#232B3D] bg-[#141925] p-10 text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#C6F135]">
        404 · Not Found
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#E8ECF4]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#9AA6BF]">
        The tournament, player, team, or article you requested does not exist or
        was archived.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#C6F135] px-5 text-sm font-semibold text-[#0B0E14]"
        >
          Go home
        </Link>
        <Link
          href="/news"
          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-5 text-sm font-medium text-[#E8ECF4]"
        >
          Browse news
        </Link>
      </div>
    </div>
  )
}
