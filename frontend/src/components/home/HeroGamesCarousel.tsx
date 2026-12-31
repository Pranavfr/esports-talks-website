'use client'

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
  if (games.length === 0) return null

  return (
    <div className="mt-6 flex items-center gap-4 border-t border-white/[0.06] pt-4 sm:mt-8 sm:pt-5">
      {/* Pure GPU CSS transform marquee — 0 JS requestAnimationFrame / 0 scrollLeft thrashing */}
      <div className="group/marquee relative flex min-w-0 flex-1 items-center overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]">
        <div
          className="et-marquee-track flex w-max items-center group-hover/marquee:[animation-play-state:paused]"
          style={{ animationDuration: `${Math.max(24, games.length * 3.2)}s` }}
        >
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
                      decoding="async"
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

      <Link
        href="/games"
        className="shrink-0 font-mono text-[11px] font-semibold text-[#9CA3AF] transition hover:text-white"
      >
        All Games →
      </Link>
    </div>
  )
}
