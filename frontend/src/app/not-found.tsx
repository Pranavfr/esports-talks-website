import Link from 'next/link'
import { ArrowLeft, Home, Shield, Trophy, Users } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-[#0B0814] px-4 py-20 text-white">
      {/* Ambient violet glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(142,92,246,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(91,47,163,0.18),transparent_50%)]"
      />

      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-white/15 bg-[#0B0814]/80 p-8 text-center shadow-[0_24px_64px_-24px_rgba(142,92,246,0.35)] backdrop-blur-xl sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#8E5CF6]/40 bg-[#8E5CF6]/15 px-3 py-1 font-mono text-[11px] font-bold tracking-widest text-[#C4A8FF] uppercase">
          Signal Lost · 404
        </span>

        <h1 className="mt-5 font-heading text-5xl font-extrabold tracking-tight text-white sm:text-6xl">
          4<span className="text-[#8E5CF6]">0</span>4
        </h1>

        <h2 className="mt-3 font-heading text-xl font-bold text-white sm:text-2xl">
          This page dropped off the map
        </h2>

        <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-white/65">
          The tournament, player profile, or link you&apos;re looking for may have moved or doesn&apos;t exist anymore.
        </p>

        <div className="mt-7 grid grid-cols-2 gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8E5CF6] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#9D70F8]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
          <Link
            href="/tournaments"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/90 transition hover:border-[#8E5CF6]/60 hover:bg-white/10"
          >
            <Trophy className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            Tournaments
          </Link>
          <Link
            href="/orgs"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/90 transition hover:border-[#8E5CF6]/60 hover:bg-white/10"
          >
            <Shield className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            Orgs
          </Link>
          <Link
            href="/players"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/90 transition hover:border-[#8E5CF6]/60 hover:bg-white/10"
          >
            <Users className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
            Players
          </Link>
        </div>

        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#C4A8FF] transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to EsportsTalks
        </Link>
      </div>
    </div>
  )
}
