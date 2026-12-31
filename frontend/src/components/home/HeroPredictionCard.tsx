import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

interface HeroPredictionCardProps {
  openCount: number
}

export function HeroPredictionCard({ openCount }: HeroPredictionCardProps) {
  return (
    <div className="group relative mt-5 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111116] p-4 shadow-[0_14px_38px_rgba(0,0,0,0.42)] transition-all duration-200 hover:border-white/25 sm:mt-6 sm:p-5">
      {/* Background artwork blended cleanly in matte dark */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/home-predictions-art.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-35 transition duration-500 group-hover:scale-105 group-hover:opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0B10] via-[#0E0E14]/92 to-[#0E0E14]/45"
      />

      <div className="relative z-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          {openCount > 0 && (
            <span className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-amber-300 uppercase">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
              {openCount} Live Prediction{openCount === 1 ? '' : 's'} Open
            </span>
          )}

          <h3 className="font-heading text-lg font-black tracking-tight text-white sm:text-xl">
            Make your call. <span className="text-amber-300">Top the board.</span>
          </h3>
          <p className="mt-1 text-xs text-zinc-400">
            Back teams across live tournaments, stake ET Coins &amp; unlock rewards.
          </p>
        </div>

        <Link
          href="/predictions"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold tracking-wide text-[#09090D] uppercase transition duration-200 hover:-translate-y-0.5 hover:bg-amber-300"
        >
          <span>Predict Now</span>
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-black/10">
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </div>
  )
}
