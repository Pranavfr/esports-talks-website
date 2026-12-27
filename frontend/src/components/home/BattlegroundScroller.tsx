'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { BattlegroundTileCard } from '@/components/ui/EsportsCards'

export interface ScrollerGameItem {
  id: string
  slug: string
  name: string
  shortName?: string | null
  logoUrl?: string | null
}

export function BattlegroundScroller({ games }: { games: ScrollerGameItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(games.length > 4)

  const updateScrollState = () => {
    const el = trackRef.current
    if (!el) return
    setCanPrev(el.scrollLeft > 4)
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  useEffect(() => {
    updateScrollState()
    window.addEventListener('resize', updateScrollState)
    return () => window.removeEventListener('resize', updateScrollState)
  }, [games.length])

  const scrollByAmount = (direction: -1 | 1) => {
    const el = trackRef.current
    if (!el) return
    const step = Math.max(280, Math.round(el.clientWidth * 0.8))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      {/* Left/Right edge scroll controls (desktop) */}
      <button
        type="button"
        onClick={() => scrollByAmount(-1)}
        disabled={!canPrev}
        aria-label="Scroll games left"
        className={`hidden sm:flex absolute top-1/2 -left-4 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#120926]/95 text-white shadow-xl backdrop-blur-md transition ${
          canPrev
            ? 'opacity-100 hover:border-[#C4A8FF] hover:bg-[#5B2FA3]'
            : 'pointer-events-none opacity-0'
        }`}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => scrollByAmount(1)}
        disabled={!canNext}
        aria-label="Scroll games right"
        className={`hidden sm:flex absolute top-1/2 -right-4 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#120926]/95 text-white shadow-xl backdrop-blur-md transition ${
          canNext
            ? 'opacity-100 hover:border-[#C4A8FF] hover:bg-[#5B2FA3]'
            : 'pointer-events-none opacity-0'
        }`}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* Edge fades */}
      {canPrev && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-0 z-10 w-10 bg-gradient-to-r from-[#0B0814]/80 to-transparent"
        />
      )}
      {canNext && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 bottom-0 z-10 w-10 bg-gradient-to-l from-[#0B0814]/80 to-transparent"
        />
      )}

      {/* Horizontal snap-scrolling track */}
      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {games.map((g) => (
          <div
            key={g.id}
            className="w-[260px] shrink-0 snap-start sm:w-[275px] lg:w-[285px]"
          >
            <BattlegroundTileCard
              href={`/${g.slug}`}
              logoUrl={g.logoUrl}
              shortLabel={g.shortName || g.slug}
              title={g.name}
              subtitle="Tournaments · Rosters · Ranks"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
