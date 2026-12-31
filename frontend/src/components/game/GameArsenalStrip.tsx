import Link from 'next/link'
import { ArrowRight, Crosshair, Shield, Sparkles } from 'lucide-react'
import { cachedCodexByGame } from '@/lib/cache'
import { getGameCardTheme } from '@/lib/game-theme'

export async function GameArsenalStrip({
  gameSlug,
  gameName,
  limit = 10,
}: {
  gameSlug: string
  gameName: string
  limit?: number
}) {
  const codex = await cachedCodexByGame(gameSlug).catch(() => null)
  const rawEntries = codex?.entries ?? []
  const withImages = rawEntries.filter(
    (e) => typeof e.imageUrl === 'string' && e.imageUrl.trim().length > 0
  )
  if (withImages.length === 0) return null

  const theme = getGameCardTheme(gameSlug)
  const items = withImages.slice(0, limit)
  const firstCat = (codex?.categories?.[0]?.name || '').toLowerCase()
  const isWeapons = firstCat.includes('weapon') || firstCat.includes('gun')
  const isAgents = firstCat.includes('agent') || firstCat.includes('operator') || firstCat.includes('legend')
  const title = isWeapons
    ? `${gameName} Signature Arsenal`
    : isAgents
      ? `${gameName} Active Roster & Kit`
      : `${gameName} Heroes & Gear`
  const Icon = isWeapons ? Crosshair : isAgents ? Shield : Sparkles

  return (
    <section
      aria-label={title}
      className={`overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] ${theme.topRailClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0B0B10] ${theme.textClass}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className={`font-mono text-[9px] font-bold tracking-[0.18em] uppercase ${theme.textClass}`}>
              In-Game Assets · Codex
            </p>
            <h2 className="font-heading text-sm font-black tracking-tight text-white uppercase sm:text-base">
              {title}
            </h2>
          </div>
        </div>
        <Link
          href={`/${gameSlug}/codex`}
          className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#C4B5FD] uppercase transition hover:text-white"
        >
          Open Full Codex ({withImages.length})
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="no-scrollbar flex items-stretch gap-2.5 overflow-x-auto p-3.5 sm:grid sm:grid-cols-5 sm:gap-3 sm:p-4 lg:grid-cols-10">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/codex?game=${encodeURIComponent(gameSlug)}&entry=${encodeURIComponent(item.slug)}`}
            className={`group flex w-[112px] shrink-0 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B10] transition duration-200 hover:-translate-y-0.5 hover:bg-[#15151A] sm:w-auto ${theme.playerHoverBorder}`}
          >
            <div className="relative flex aspect-square items-center justify-center overflow-hidden p-2">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35 transition-opacity group-hover:opacity-65"
                style={{
                  background: `radial-gradient(circle at 50% 50%, ${theme.washRgba}, transparent 75%)`,
                }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl!}
                alt={item.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-110"
              />
            </div>
            <p className="truncate border-t border-white/[0.06] bg-[#15151A]/70 px-2 py-1.5 text-center font-mono text-[9px] font-bold text-zinc-200 uppercase group-hover:text-white">
              {item.name}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
