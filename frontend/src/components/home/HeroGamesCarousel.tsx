'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'

export interface HeroGameCarouselItem {
  id: string
  slug: string
  name: string
  shortName?: string | null
  logoUrl?: string | null
}

interface HeroGamesCarouselProps {
  games: HeroGameCarouselItem[]
}

export function HeroGamesCarousel({ games }: HeroGamesCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const isHoveredRef = useRef(false)

  useEffect(() => {
    const el = scrollerRef.current
    if (!el || games.length === 0) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    let rafId = 0
    let lastTime = performance.now()
    let exactScroll = el.scrollLeft
    let isVisible = true
    let isPageVisible = !document.hidden

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting)
        if (isVisible) lastTime = performance.now()
      },
      { rootMargin: '80px 0px' }
    )
    io.observe(el)

    const onVisibilityChange = () => {
      isPageVisible = !document.hidden
      if (isPageVisible) lastTime = performance.now()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step)
      if (!isVisible || !isPageVisible) return

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (!isHoveredRef.current) {
        const half = el.scrollWidth / 2
        if (half > 0) {
          if (Math.abs(exactScroll - el.scrollLeft) > 2) {
            exactScroll = el.scrollLeft
          }
          exactScroll += dt * 42
          if (exactScroll >= half) {
            exactScroll -= half
          }
          el.scrollLeft = exactScroll
        }
      } else {
        exactScroll = el.scrollLeft
      }
    }

    rafId = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(rafId)
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [games.length])

  if (games.length === 0) return null

  return (
    <div
      className="mt-6 flex items-center gap-4 border-t border-white/[0.06] pt-4 sm:mt-8 sm:pt-5"
      onMouseEnter={() => {
        isHoveredRef.current = true
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false
      }}
    >
      {/* Continuously Scrolling Flat Logo + Name Marquee (no boxes, no rounded borders) */}
      <div
        ref={scrollerRef}
        className="no-scrollbar relative flex min-w-0 flex-1 items-center overflow-x-auto py-1 [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]"
      >
        <div className="flex w-max items-center">
          {[0, 1].map((dupIdx) => (
            <div
              key={dupIdx}
              aria-hidden={dupIdx === 1}
              className="flex shrink-0 items-center gap-7 pr-7 sm:gap-9 sm:pr-9"
            >
              {games.map((g) => (
                <Link
                  key={`${dupIdx}-${g.id}`}
                  href={`/${g.slug}`}
                  tabIndex={dupIdx === 1 ? -1 : undefined}
                  className="group inline-flex shrink-0 items-center gap-2.5 opacity-75 transition-opacity duration-200 hover:opacity-100"
                >
                  {g.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={g.logoUrl}
                      alt=""
                      loading="lazy"
                      className="h-5 w-5 shrink-0 object-contain grayscale-[25%] transition duration-200 group-hover:grayscale-0"
                    />
                  )}
                  <span className="font-heading text-sm font-bold tracking-tight whitespace-nowrap text-zinc-200 transition-colors group-hover:text-white sm:text-[15px]">
                    {g.shortName || g.name}
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Live Hub–style All Games link */}
      <Link
        href="/games"
        className="shrink-0 font-mono text-[11px] font-semibold text-[#9CA3AF] transition hover:text-white"
      >
        All Games →
      </Link>
    </div>
  )
}
