import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'

/* ============================================================================
 * 1. CyberFeatureCard — Spotlight / Tool / Lead Editorial Card
 * ========================================================================== */
export function CyberFeatureCard({
  href,
  imageUrl,
  imageAlt,
  fallbackText,
  eyebrow,
  meta,
  title,
  description,
  ctaLabel,
  secondaryLinks,
  aspectClass = 'aspect-[3/1]',
  priority = false,
}: {
  href: string
  imageUrl?: string | null
  imageAlt: string
  fallbackText?: string
  eyebrow?: string
  meta?: string | null
  title: string
  description?: string | null
  ctaLabel: string
  secondaryLinks?: { label: string; href: string }[]
  aspectClass?: string
  priority?: boolean
}) {
  const hasSeparateLinks = Boolean(secondaryLinks && secondaryLinks.length > 0)

  const mediaBlock = (
    <div className={`w-full overflow-hidden bg-[#120926] ${aspectClass}`}>
      {imageUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={imageUrl}
          alt={imageAlt}
          loading={priority ? 'eager' : 'lazy'}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <Media
          src={imageUrl}
          alt={imageAlt}
          fallbackText={fallbackText || title}
          priority={priority}
          className="h-full w-full"
          imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          rounded="none"
        />
      )}
    </div>
  )

  const bodyBlock = (
    <div className="p-5 pb-2 sm:p-6 sm:pb-3">
      {(eyebrow || meta) && (
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          {eyebrow && (
            <span className="rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              {eyebrow}
            </span>
          )}
          {meta && (
            <span className="font-mono text-xs text-white/55">{meta}</span>
          )}
        </div>
      )}

      <h3 className="font-heading text-lg font-extrabold leading-snug text-white transition-colors group-hover:text-[#C4A8FF] sm:text-xl">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/70 sm:text-sm">
          {description}
        </p>
      )}
    </div>
  )

  if (hasSeparateLinks && secondaryLinks) {
    return (
      <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/90">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#8E5CF6] via-[#C4A8FF] to-transparent opacity-70 transition-opacity group-hover:opacity-100"
        />

        <div>
          <Link href={href} className="block">
            {mediaBlock}
            {bodyBlock}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-5 pt-2 pb-5 sm:px-6 sm:pb-6">
          {secondaryLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/25 px-3.5 py-1.5 text-xs font-bold text-[#C4A8FF] transition hover:border-[#C4A8FF] hover:bg-[#5B2FA3] hover:text-white"
            >
              <span>{item.label}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Link
      href={href}
      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 text-white shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/90"
    >
      {/* Top cyber accent hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-[#8E5CF6] via-[#C4A8FF] to-transparent opacity-70 transition-opacity group-hover:opacity-100"
      />

      <div>
        {mediaBlock}
        {bodyBlock}
      </div>

      <div className="flex items-center gap-1.5 px-5 pt-2 pb-5 text-xs font-bold text-[#C4A8FF] sm:px-6 sm:pb-6">
        <span>{ctaLabel}</span>
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}

/* ============================================================================
 * 2. BattlegroundTileCard — Compact Emblem / Game / Hub Tile Card
 * ========================================================================== */
export function BattlegroundTileCard({
  href,
  logoUrl,
  shortLabel,
  title,
  subtitle,
}: {
  href: string
  logoUrl?: string | null
  shortLabel: string
  title: string
  subtitle: string
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-start gap-2.5 rounded-2xl border border-white/12 bg-[#0B0814]/75 p-3 text-white backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-[#8E5CF6]/70 hover:bg-[#120926]/90 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[#120926] p-1.5 sm:h-14 sm:w-14 sm:rounded-2xl sm:p-2">
        {logoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={logoUrl}
            alt={title}
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <span className="font-mono text-xs font-extrabold text-[#C4A8FF]">
            {shortLabel}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
          {shortLabel}
        </span>
        <h3 className="truncate font-heading text-base font-extrabold text-white transition-colors group-hover:text-[#C4A8FF]">
          {title}
        </h3>
        <p className="mt-0.5 truncate text-[11px] text-white/60">{subtitle}</p>
      </div>

      <ArrowUpRight
        className="h-4 w-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C4A8FF]"
        aria-hidden="true"
      />
    </Link>
  )
}

/* ============================================================================
 * 3. StatPulseShell — Data / Leaderboard / Power Ranking Panel Card
 * ========================================================================== */
export function StatPulseShell({
  icon,
  eyebrow,
  title,
  isPreview,
  rightSlot,
  children,
}: {
  icon: ReactNode
  eyebrow: string
  title: string
  isPreview?: boolean
  rightSlot?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8E5CF6]/40 bg-[#5B2FA3]/25 text-[#C4A8FF]">
            {icon}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-widest text-[#C4A8FF] uppercase">
                {eyebrow}
              </span>
              {isPreview && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C4A8FF]">
                  PREVIEW
                </span>
              )}
            </div>
            <h2 className="font-heading text-lg font-extrabold text-white sm:text-xl">
              {title}
            </h2>
          </div>
        </div>
        {rightSlot}
      </div>

      <div className="mt-5">{children}</div>
    </div>
  )
}

/* ============================================================================
 * 4. RostermaniaWireItem — Transfer / Roster Move Timeline Card
 * ========================================================================== */
export function RostermaniaWireItem({
  playerHref,
  playerIgn,
  credibility,
  fromName,
  toName,
  fromBadge,
  toBadge,
}: {
  playerHref: string
  playerIgn: string
  credibility: string
  fromName: string
  toName: string
  fromBadge: ReactNode
  toBadge: ReactNode
}) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="absolute top-1.5 -left-6 h-3.5 w-3.5 rounded-full border-2 border-[#0B0814] bg-[#8E5CF6] shadow-[0_0_10px_rgba(142,92,246,0.7)]"
      />
      <div className="flex items-center justify-between gap-2">
        <Link
          href={playerHref}
          className="truncate font-heading text-sm font-extrabold text-white transition hover:text-[#C4A8FF]"
        >
          {playerIgn}
        </Link>
        <StatusPill status={credibility} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-medium text-white/75">
          {fromBadge}
          <span>{fromName}</span>
        </span>
        <span className="font-mono font-bold text-[#C4A8FF]" aria-hidden="true">
          ➔
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#8E5CF6]/40 bg-[#5B2FA3]/25 px-2.5 py-1 font-bold text-white">
          {toBadge}
          <span>{toName}</span>
        </span>
      </div>
    </div>
  )
}

/* ============================================================================
 * 5. EditorialBriefCard — Compact Horizontal Story / Media Card
 * ========================================================================== */
export function EditorialBriefCard({
  href,
  imageUrl,
  category,
  publishedLabel,
  title,
}: {
  href: string
  imageUrl?: string | null
  category: string
  publishedLabel?: string | null
  title: string
}) {
  return (
    <Link
      href={href}
      className="group flex flex-1 items-center gap-4 rounded-2xl border border-white/12 bg-[#0B0814]/75 p-3.5 text-white backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-[#8E5CF6]/65 hover:bg-[#120926]/90 sm:p-4"
    >
      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#120926] sm:h-24 sm:w-32">
        <Media
          src={imageUrl}
          alt={title}
          fallbackText={category}
          className="h-full w-full"
          imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          rounded="none"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-[#5B2FA3]/35 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
            {category}
          </span>
          {publishedLabel && (
            <span className="font-mono text-[11px] text-white/55">
              {publishedLabel}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 line-clamp-2 font-heading text-sm font-bold leading-snug text-white transition-colors group-hover:text-[#C4A8FF] sm:text-base">
          {title}
        </h3>
      </div>
    </Link>
  )
}
