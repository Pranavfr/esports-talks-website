import Link from 'next/link'
import { ArrowUpRight, Megaphone } from 'lucide-react'

interface SponsorSlotProps {
  variant: 'banner' | 'rail' | 'inline' | 'reward'
  label?: string
  headline?: string
  subtext?: string
}

export function SponsorSlot({
  variant,
  label = 'SPONSOR SPACE AVAILABLE',
  headline,
  subtext,
}: SponsorSlotProps) {
  if (variant === 'banner') {
    return (
      <Link
        href="/contact"
        className="group flex flex-col justify-between gap-2.5 rounded-xl border border-dashed border-amber-400/35 bg-[#12101A] px-4 py-3 transition hover:border-amber-400/70 hover:bg-[#171324] sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/10 text-amber-300">
            <Megaphone className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                {label}
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-white/25 sm:inline-block" />
              <span className="hidden font-mono text-[10px] text-white/45 sm:inline">
                Title Partner Placement
              </span>
            </div>
            <p className="truncate text-xs font-semibold text-white/90 sm:text-sm">
              {headline ?? 'Your brand logo & campaign here — sponsor live tournament predictions & ET Coin pools'}
            </p>
          </div>
        </div>

        <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 font-mono text-[11px] font-bold text-amber-200 transition group-hover:bg-amber-400 group-hover:text-[#0B0814]">
          Contact for Sponsorship
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Link>
    )
  }

  if (variant === 'inline') {
    return (
      <Link
        href="/contact"
        className="group flex flex-col justify-between gap-3 rounded-xl border border-dashed border-white/[0.08] bg-[#11131C] px-4 py-3.5 transition hover:border-violet-400/50 hover:bg-[#161826] sm:flex-row sm:items-center"
      >
        <div className="min-w-0">
          <span className="font-mono text-[10px] font-bold tracking-wider text-violet-300 uppercase">
            {label}
          </span>
          <p className="mt-0.5 text-sm font-bold text-white">
            {headline ?? 'Co-brand Jackpot Pools, Voucher Drops & Live Matchday Calls'}
          </p>
          <p className="mt-0.5 text-xs text-white/55">
            {subtext ?? 'Email esportstalkks@gmail.com to book this high-engagement prediction placement.'}
          </p>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-lg bg-white/[0.06] px-3 py-2 font-mono text-[11px] font-bold text-white transition group-hover:bg-violet-600">
          Partner With Us
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Link>
    )
  }

  if (variant === 'reward') {
    return (
      <Link
        href="/contact"
        className="group flex flex-col justify-between rounded-xl border border-dashed border-amber-400/30 bg-[#12101A] p-4 transition hover:border-amber-400/65 hover:bg-[#181426]"
      >
        <div>
          <span className="inline-block rounded bg-amber-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 uppercase">
            Brand Drop Slot
          </span>
          <h3 className="mt-2.5 font-heading text-base font-bold text-white">
            {headline ?? 'Feature Your Product or Coupon Here'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            {subtext ?? 'Let esports fans redeem ET Coins for your brand vouchers, peripherals, or exclusive discounts.'}
          </p>
        </div>
        <span className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 py-2 font-mono text-[11px] font-bold text-amber-200 transition group-hover:bg-amber-400 group-hover:text-[#0B0814]">
          Sponsor a Reward
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Link>
    )
  }

  // rail
  return (
    <Link
      href="/contact"
      className="group block rounded-xl border border-dashed border-amber-400/30 bg-[#12101A] p-3.5 transition hover:border-amber-400/65 hover:bg-[#181426]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold tracking-wider text-amber-300 uppercase">
          {label}
        </span>
        <Megaphone className="h-3.5 w-3.5 text-amber-300/80" aria-hidden="true" />
      </div>
      <p className="mt-2 font-heading text-sm font-bold leading-snug text-white">
        {headline ?? 'Promote Your Brand Here'}
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-white/55">
        {subtext ?? 'Sponsor this arena space & reach active esports fans. Reach out at esportstalkks@gmail.com.'}
      </p>
      <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-300 group-hover:underline">
        Contact for Sponsor
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </span>
    </Link>
  )
}
