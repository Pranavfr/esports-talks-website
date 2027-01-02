'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'

export interface PowerDistributionTeam {
  teamId: string
  teamSlug: string
  teamName: string
  points: number
  logoUrl: string | null
  rank: number
}

export interface PowerDistributionSlide {
  slug: string
  name: string
  shortName: string
  logoUrl: string | null
  bgImage: string | null
  accentBar: string
  teams: PowerDistributionTeam[]
}

function LogoBadge({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
  if (logoUrl) {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center sm:h-10 sm:w-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={name} className="h-full w-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
      </span>
    )
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 font-mono text-[10px] font-bold text-white sm:h-10 sm:w-10">
      {initials || 'ET'}
    </span>
  )
}

export function PowerDistributionCarousel({ slides }: { slides: PowerDistributionSlide[] }) {
  const [index, setIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)

  if (slides.length === 0) return null
  const active = slides[index] ?? slides[0]!
  const maxPts = Math.max(1, ...active.teams.map((t) => t.points))

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length)
  const next = () => setIndex((i) => (i + 1) % slides.length)

  return (
    <div
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || slides.length < 2) return
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
        touchStartX.current = null
        if (dx > 45) prev()
        else if (dx < -45) next()
      }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#101014] p-4 sm:p-5"
    >
      {/* Game-Specific Matte Artwork Background */}
      {active.bgImage && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          key={active.slug}
          src={active.bgImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-55 transition-opacity duration-500"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C0C10]/92 via-[#0C0C10]/72 to-[#0C0C10]/35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />

      {/* Header + Game Switcher Tabs */}
      <div className="relative z-10 mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            {active.logoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={active.logoUrl}
                alt={active.name}
                className="h-5 w-5 rounded-sm bg-white/95 object-contain p-0.5"
              />
            )}
            <p className="text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              Power Distribution · {active.name}
            </p>
          </div>
          <h2 className="mt-1 font-heading text-base font-black tracking-tight text-white uppercase sm:text-lg">
            Top 5 Teams by Rating Points
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {slides.length > 1 && (
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 p-0.5">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous game"
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#A1A1AA] transition hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next game"
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#A1A1AA] transition hover:bg-white/10 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <Link
            href={`/${active.slug}/rankings`}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.12] bg-black/35 px-3 font-mono text-[10px] font-bold text-[#E4E4E7] transition hover:border-white/30 hover:text-white"
          >
            Full Rankings <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Quick Game Selector Chips */}
      {slides.length > 1 && (
        <div className="relative z-10 mb-5 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          {slides.map((s, i) => {
            const isAct = i === index
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => setIndex(i)}
                className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10px] font-bold uppercase transition ${
                  isAct
                    ? 'border-white/35 bg-white text-[#09090D]'
                    : 'border-white/10 bg-black/35 text-[#A1A1AA] hover:border-white/25 hover:text-white'
                }`}
              >
                {s.logoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={s.logoUrl} alt="" className="h-3.5 w-3.5 rounded-xs object-contain" />
                )}
                <span>{s.shortName}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Vertical Bar Chart */}
      <div className="relative z-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-10 bottom-7 flex flex-col justify-between"
        >
          <div className="border-b border-dashed border-white/[0.07]" />
          <div className="border-b border-dashed border-white/[0.07]" />
          <div className="border-b border-dashed border-white/[0.07]" />
          <div className="border-b border-white/[0.14]" />
        </div>
        <div className="relative z-10 grid grid-cols-5 items-end gap-1.5 pt-4 sm:gap-6">
          {active.teams.map((team, idx) => {
            const h = Math.max(24, Math.round((team.points / maxPts) * 145))
            return (
              <Link
                key={`${active.slug}-${team.teamId}`}
                href={`/${active.slug}/teams/${team.teamSlug}`}
                className="group flex flex-col items-center gap-1.5 transition duration-200 hover:-translate-y-1 sm:gap-2"
              >
                <div className={idx === 0 ? 'rounded-xl ring-1 ring-amber-300/60' : ''}>
                  <LogoBadge name={team.teamName} logoUrl={team.logoUrl} />
                </div>
                <span className="font-mono text-[10px] font-extrabold text-white tabular-nums sm:text-xs">
                  {team.points.toLocaleString()}
                </span>
                <div
                  className={`w-full max-w-[44px] rounded-t-lg border-t transition-all duration-300 group-hover:brightness-115 sm:max-w-[82px] ${
                    idx === 0
                      ? 'border-amber-200/75 bg-gradient-to-t from-amber-900/55 to-amber-400/95'
                      : active.accentBar
                  }`}
                  style={{ height: `${h}px` }}
                />
                <span className="w-full truncate text-center text-[9px] font-semibold text-[#D4D4D8] group-hover:text-white sm:text-[11px]">
                  {team.teamName}
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Subtle Swipe / Slide Dots */}
      {slides.length > 1 && (
        <div className="relative z-10 mt-3 flex items-center justify-center gap-0.5">
          {slides.map((s, i) => (
            <button
              key={`dot-${s.slug}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${s.name} rankings`}
              className="inline-flex h-6 min-w-[24px] items-center justify-center px-1"
            >
              <span
                className={`block h-1.5 rounded-full transition-all ${
                  i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/30 hover:bg-white/60'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
