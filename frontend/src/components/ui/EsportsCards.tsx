import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { StatusPill } from '@/components/ui/StatusPill'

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
    <div className={`w-full overflow-hidden bg-[#0B0B10] ${aspectClass}`}>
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
            <span className="rounded-md border border-[#C4B5FD]/30 bg-[#C4B5FD]/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
              {eyebrow}
            </span>
          )}
          {meta && (
            <span className="font-mono text-xs text-[#9CA3AF]">{meta}</span>
          )}
        </div>
      )}

      <h3 className="font-heading text-lg font-black leading-snug tracking-tight text-white uppercase transition-colors group-hover:text-[#C4B5FD] sm:text-xl">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
          {description}
        </p>
      )}
    </div>
  )

  if (hasSeparateLinks && secondaryLinks) {
    return (
      <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] border-t-[#C4B5FD]/60 bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A]">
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
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B0B10] px-3.5 py-1.5 font-mono text-[11px] font-bold text-[#C4B5FD] uppercase transition hover:border-white/[0.25] hover:text-white"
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
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] border-t-[#C4B5FD]/60 bg-[#111115] text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A]"
    >
      <div>
        {mediaBlock}
        {bodyBlock}
      </div>

      <div className="flex items-center gap-1.5 px-5 pt-2 pb-5 font-mono text-[11px] font-bold text-[#C4B5FD] uppercase sm:px-6 sm:pb-6">
        <span>{ctaLabel}</span>
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
    </Link>
  )
}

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
      className="group flex flex-col items-start gap-2.5 rounded-2xl border border-white/[0.08] bg-[#111115] p-3.5 text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A] sm:flex-row sm:items-center sm:gap-4 sm:p-4"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center sm:h-12 sm:w-12">
        {logoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={logoUrl}
            alt={title}
            className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-xl border border-white/[0.1] bg-[#15151A] font-mono text-xs font-black text-[#C4B5FD]">
            {shortLabel}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <span className="font-mono text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
          {shortLabel}
        </span>
        <h3 className="truncate font-heading text-base font-black tracking-tight text-white uppercase transition-colors group-hover:text-[#C4B5FD]">
          {title}
        </h3>
        <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">{subtitle}</p>
      </div>

      <ArrowUpRight
        className="h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
        aria-hidden="true"
      />
    </Link>
  )
}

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
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#15151A] text-[#C4B5FD]">
            {icon}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#C4B5FD] uppercase">
                {eyebrow}
              </span>
              {isPreview && (
                <span className="rounded border border-white/[0.1] bg-[#15151A] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#9CA3AF]">
                  PREVIEW
                </span>
              )}
            </div>
            <h2 className="font-heading text-lg font-black tracking-tight text-white uppercase sm:text-xl">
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
        className="absolute top-1.5 -left-6 h-3 w-3 rounded-full border-2 border-[#111115] bg-[#C4B5FD]"
      />
      <div className="flex items-center justify-between gap-2">
        <Link
          href={playerHref}
          className="truncate font-heading text-sm font-black tracking-tight text-white uppercase transition hover:text-[#C4B5FD]"
        >
          {playerIgn}
        </Link>
        <StatusPill status={credibility} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0B0B10] px-2.5 py-1 font-medium text-[#9CA3AF]">
          {fromBadge}
          <span>{fromName}</span>
        </span>
        <span className="font-mono font-bold text-[#C4B5FD]" aria-hidden="true">
          →
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#15151A] px-2.5 py-1 font-bold text-white">
          {toBadge}
          <span>{toName}</span>
        </span>
      </div>
    </div>
  )
}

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
      className="group flex flex-1 items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-3.5 text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-[#15151A] sm:p-4"
    >
      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B10] sm:h-24 sm:w-32">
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
          <span className="rounded border border-[#C4B5FD]/25 bg-[#C4B5FD]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD] uppercase">
            {category}
          </span>
          {publishedLabel && (
            <span className="font-mono text-[11px] text-[#9CA3AF]">
              {publishedLabel}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 line-clamp-2 font-heading text-sm font-black leading-snug tracking-tight text-white uppercase transition-colors group-hover:text-[#C4B5FD] sm:text-base">
          {title}
        </h3>
      </div>
    </Link>
  )
}
