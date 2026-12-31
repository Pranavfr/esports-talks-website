'use client'

import { useState } from 'react'
import Link from 'next/link'

export interface RealCreatorPreview {
  id: string
  slug: string
  name: string
  photoUrl: string | null
  gameName: string
  gameLogoUrl: string | null
  orgName: string | null
  peakViewersWeek: number
  peakViewersMonth: number
  audienceCount: number | null
  audienceMetric: 'subscribers' | 'followers' | 'paid_subscribers' | null
  isFeaturedTrending: boolean
}

export function PlatformTrendingClient({
  ytCreators,
  twCreators,
  kickCreators,
}: {
  ytCreators: RealCreatorPreview[]
  twCreators: RealCreatorPreview[]
  kickCreators: RealCreatorPreview[]
}) {
  const [ytRange, setYtRange] = useState<'week' | 'month'>('week')
  const [twRange, setTwRange] = useState<'week' | 'month'>('week')
  const [kickRange, setKickRange] = useState<'week' | 'month'>('week')

  const hasAnyRealPeak = [...ytCreators, ...twCreators, ...kickCreators].some(
    (c) => (c.peakViewersWeek ?? 0) > 0 || (c.peakViewersMonth ?? 0) > 0
  )
  const hasAnyAudience = [...ytCreators, ...twCreators, ...kickCreators].some(
    (c) => c.audienceCount !== null
  )

  const Toggle = ({
    value,
    onChange,
    activeClass,
  }: {
    value: 'week' | 'month'
    onChange: (v: 'week' | 'month') => void
    activeClass: string
  }) => (
    <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-0.5 font-mono text-[9px] font-bold uppercase">
      <button
        type="button"
        onClick={() => onChange('week')}
        className={`rounded-md px-2 py-1 transition ${
          value === 'week' ? activeClass : 'text-white/50 hover:text-white'
        }`}
      >
        Week
      </button>
      <button
        type="button"
        onClick={() => onChange('month')}
        className={`rounded-md px-2 py-1 transition ${
          value === 'month' ? activeClass : 'text-white/50 hover:text-white'
        }`}
      >
        Month
      </button>
    </div>
  )

  const renderRows = (
    rows: RealCreatorPreview[],
    range: 'week' | 'month',
    hoverClass: string,
    rankFirstClass: string,
    peakFirstClass: string
  ) => {
    const sorted = [...rows].sort((a, b) => {
      const aPeak = range === 'month' ? a.peakViewersMonth : a.peakViewersWeek
      const bPeak = range === 'month' ? b.peakViewersMonth : b.peakViewersWeek
      if (bPeak !== aPeak) return bPeak - aPeak
      const aAud = a.audienceCount ?? -1
      const bAud = b.audienceCount ?? -1
      if (bAud !== aAud) return bAud - aAud
      if (a.isFeaturedTrending !== b.isFeaturedTrending) return b.isFeaturedTrending ? 1 : -1
      return (b.photoUrl ? 1 : 0) - (a.photoUrl ? 1 : 0)
    })

    return (
      <div className="divide-y divide-white/[0.06]">
        {sorted.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-white/50">
            Assign creators to this platform in CMS to populate.
          </p>
        ) : (
          sorted.slice(0, 4).map((c, idx) => {
            const peak = range === 'month' ? c.peakViewersMonth : c.peakViewersWeek
            const audienceLabel =
              c.audienceMetric === 'subscribers'
                ? 'Subscribers'
                : c.audienceMetric === 'paid_subscribers'
                  ? 'Paid subs'
                  : 'Followers'
            const initials = c.name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0] ?? '')
              .join('')
              .toUpperCase()
            return (
              <Link
                key={`${c.id}-${range}`}
                href={`/creators/${c.slug}`}
                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 transition sm:gap-3 sm:px-4 sm:py-3 ${hoverClass}`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`w-4 font-mono text-xs font-extrabold tabular-nums ${idx === 0 ? rankFirstClass : 'text-white/40'}`}>
                    {idx + 1}
                  </span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#181820]">
                    {c.photoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={c.photoUrl} alt={c.name} className="h-full w-full object-cover object-top" />
                    ) : (
                      <span className="font-heading text-xs font-black text-white/80">{initials || 'ET'}</span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-white">{c.name}</p>
                    <p className="flex items-center gap-1 truncate font-mono text-[10px] text-white/55 uppercase">
                      {c.gameLogoUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={c.gameLogoUrl} alt="" className="h-3.5 w-3.5 shrink-0 object-contain" />
                      )}
                      <span className="truncate">{c.gameName}</span>
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  {c.audienceCount !== null ? (
                    <>
                      <p className={`font-mono text-sm font-black tracking-tight tabular-nums ${idx === 0 ? peakFirstClass : 'text-white'}`}>
                        {c.audienceCount.toLocaleString()}
                      </p>
                      <p className="font-mono text-[8px] font-bold tracking-wider text-white/45 uppercase">
                        {audienceLabel}
                      </p>
                    </>
                  ) : (
                    <p className="font-mono text-[8px] font-bold tracking-wider text-white/40 uppercase">
                      Awaiting audience data
                    </p>
                  )}
                  {peak > 0 && (
                    <p className="mt-1 font-mono text-[9px] font-semibold text-white/60 tabular-nums">
                      {peak.toLocaleString()} peak
                    </p>
                  )}
                </div>
              </Link>
            )
          })
        )}
      </div>
    )
  }

  return (
    <section className="et-below-fold">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold tracking-[0.2em] text-amber-300/90 uppercase">
            {hasAnyAudience
              ? 'Audience Counts · Platform APIs'
              : hasAnyRealPeak
                ? 'Streaming & Creators · Live Telemetry'
                : 'Streaming & Creators · Connected to CMS & MCP'}
          </p>
          <h2 className="font-heading text-lg font-black tracking-tight text-white uppercase">
            Trending Across Platforms
          </h2>
        </div>
        <Link href="/creators" className="font-mono text-[11px] font-semibold text-[#9CA3AF] hover:text-white">
          Creators Directory →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* YouTube Top Streamers — Matte Crimson Finish */}
        <div className="relative overflow-hidden rounded-2xl border border-[#FF0033]/20 bg-[#171012]">
          <div className="flex items-center justify-between gap-2 border-b border-[#FF0033]/15 bg-[#1E1315] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <svg viewBox="0 0 28 20" className="h-5 w-7 shrink-0" aria-label="YouTube">
                <rect width="28" height="20" rx="5" fill="#FF0033" />
                <path d="M11 6l8 4-8 4V6z" fill="#FFFFFF" />
              </svg>
              <div className="min-w-0">
                <h3 className="truncate font-heading text-sm font-black tracking-tight text-white uppercase">
                  YouTube Top Streamers
                </h3>
                <p className="truncate text-[10px] text-rose-100/65">
                  {ytRange === 'week' ? 'This Week' : 'This Month'}
                </p>
              </div>
            </div>
            <Toggle value={ytRange} onChange={setYtRange} activeClass="bg-[#FF0033] text-white" />
          </div>
          {renderRows(ytCreators, ytRange, 'hover:bg-[#FF0033]/[0.07]', 'text-[#FF4D6D]', 'text-[#FF4D6D]')}
        </div>

        {/* Twitch Top Streamers — Matte Violet Finish */}
        <div className="relative overflow-hidden rounded-2xl border border-[#9146FF]/22 bg-[#14111A]">
          <div className="flex items-center justify-between gap-2 border-b border-[#9146FF]/18 bg-[#1A1522] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <svg viewBox="0 0 24 28" className="h-6 w-5 shrink-0" aria-label="Twitch">
                <path d="M5 0L0 5v18h6v5l5-5h4l9-9V0H5zm17 13l-4 4h-4l-3.5 3.5V17H6V2h16v11z" fill="#9146FF" />
                <path d="M18 6h-2v6h2V6zm-5.5 0h-2v6h2V6z" fill="#FFFFFF" />
              </svg>
              <div className="min-w-0">
                <h3 className="truncate font-heading text-sm font-black tracking-tight text-white uppercase">
                  Twitch Top Streamers
                </h3>
                <p className="truncate text-[10px] text-purple-100/65">
                  {twRange === 'week' ? 'This Week' : 'This Month'}
                </p>
              </div>
            </div>
            <Toggle value={twRange} onChange={setTwRange} activeClass="bg-[#9146FF] text-white" />
          </div>
          {renderRows(twCreators, twRange, 'hover:bg-[#9146FF]/[0.08]', 'text-[#C4A8FF]', 'text-[#C4A8FF]')}
        </div>

        {/* Kick Top Streamers — Matte Green Finish */}
        <div className="relative overflow-hidden rounded-2xl border border-[#53FC18]/20 bg-[#0F1610]">
          <div className="flex items-center justify-between gap-2 border-b border-[#53FC18]/15 bg-[#141E15] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-label="Kick">
                <rect width="24" height="24" rx="5" fill="#0B0F0C" />
                <path
                  d="M6 4h4v5h2V7h2V4h4v5h-2v2h-2v2h2v2h2v5h-4v-3h-2v-2h-2v5H6V4z"
                  fill="#53FC18"
                />
              </svg>
              <div className="min-w-0">
                <h3 className="truncate font-heading text-sm font-black tracking-tight text-white uppercase">
                  Kick Top Streamers
                </h3>
                <p className="truncate text-[10px] text-emerald-100/65">
                  {kickRange === 'week' ? 'This Week' : 'This Month'}
                </p>
              </div>
            </div>
            <Toggle value={kickRange} onChange={setKickRange} activeClass="bg-[#53FC18] text-[#071105]" />
          </div>
          {renderRows(kickCreators, kickRange, 'hover:bg-[#53FC18]/[0.06]', 'text-[#53FC18]', 'text-[#53FC18]')}
        </div>
      </div>
    </section>
  )
}
