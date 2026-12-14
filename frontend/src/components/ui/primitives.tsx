import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  SectionEmblemIllustration,
  type SectionIllustrationKind,
} from '@/components/esports-illustrations'

export function Card({
  children,
  className = '',
  hover = false,
}: {
  children: ReactNode
  className?: string
  hover?: boolean
}) {
  return (
    <div
      className={`rounded-[16px] border border-[#232B3D] bg-[#141925] ${
        hover
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3D4C6E] hover:bg-[#171E2E] hover:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.75)] active:scale-[0.99]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}

export function Chip({
  children,
  active = false,
  href,
  onClick,
  tone = 'default',
  className = '',
}: {
  children: ReactNode
  active?: boolean
  href?: string
  onClick?: () => void
  tone?: 'default' | 'accent' | 'live' | 'success' | 'warning'
  className?: string
}) {
  const toneClass = active
    ? 'border-transparent bg-[var(--game-accent,#C6F135)] text-[#0B0E14] font-semibold'
    : tone === 'accent'
      ? 'border-[#3A4763] bg-[#1C2333] text-[var(--game-accent,#C6F135)]'
      : tone === 'live'
        ? 'border-[#FF5A36]/40 bg-[#FF5A36]/15 text-[#FF876C]'
        : tone === 'success'
          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
          : tone === 'warning'
            ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
            : 'border-[#232B3D] bg-[#1C2333] text-[#E8ECF4] hover:border-[#3A4763]'

  const base = `inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${toneClass} ${className}`

  if (href) {
    return (
      <Link href={href} className={`${base} min-h-[44px]`}>
        {children}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${base} min-h-[44px]`}>
        {children}
      </button>
    )
  }
  return <span className={base}>{children}</span>
}

export function Button({
  children,
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = '',
  ariaLabel,
}: {
  children: ReactNode
  href?: string
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'ghost'
  disabled?: boolean
  className?: string
  ariaLabel?: string
}) {
  const variantClass =
    variant === 'primary'
      ? 'bg-[var(--game-accent,#C6F135)] text-[#0B0E14] font-semibold hover:brightness-95'
      : variant === 'secondary'
        ? 'border border-[#2A3142] bg-[#1C2333] text-[#E8ECF4] hover:border-[#3D4861] hover:bg-[#232C40]'
        : 'text-[#9AA6BF] hover:bg-[#1C2333] hover:text-[#E8ECF4]'

  const cls = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variantClass} ${className}`

  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={cls}>
        {children}
      </Link>
    )
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cls}
    >
      {children}
    </button>
  )
}

export function SectionHeader({
  title,
  subtitle,
  eyebrow,
  illustration,
  href,
  linkLabel = 'View all',
  action,
}: {
  title: string
  subtitle?: string
  eyebrow?: string
  illustration?: SectionIllustrationKind
  href?: string
  linkLabel?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3.5">
        {illustration && (
          <SectionEmblemIllustration
            kind={illustration}
            className="h-11 w-11 shrink-0"
          />
        )}
        <div>
          {eyebrow && (
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--game-accent,#C6F135)]">
              {eyebrow}
            </p>
          )}
          <h2 className="font-display text-xl font-bold tracking-tight text-[#E8ECF4] sm:text-2xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#9AA6BF] sm:text-sm">{subtitle}</p>
          )}
        </div>
      </div>
      {action ? (
        action
      ) : href ? (
        <Link
          href={href}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#232B3D] bg-[#141925] px-3.5 text-xs font-semibold text-[var(--game-accent,#C6F135)] transition hover:border-[var(--game-accent,#C6F135)]/60 hover:bg-[#1C2333] sm:text-sm"
        >
          <span>{linkLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  )
}

export function DataTable({
  headers,
  children,
  minWidthClass = 'min-w-[640px]',
}: {
  headers: Array<{ label: string; align?: 'left' | 'right' | 'center' }>
  children: ReactNode
  minWidthClass?: string
}) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-[#232B3D] bg-[#141925]">
      <div className="overflow-x-auto">
        <table className={`w-full border-collapse text-left ${minWidthClass}`}>
          <thead className="sticky top-0 z-10 border-b border-[#232B3D] bg-[#1C2333]">
            <tr>
              {headers.map((h) => (
                <th
                  key={h.label}
                  scope="col"
                  className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF] ${
                    h.align === 'right'
                      ? 'text-right'
                      : h.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                  }`}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#232B3D] text-sm text-[#E8ECF4]">
            {children}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  highlight = false,
}: {
  label: string
  value: string | number
  hint?: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-[14px] border p-4 ${
        highlight
          ? 'border-[var(--game-accent,#C6F135)]/40 bg-[#18202B]'
          : 'border-[#232B3D] bg-[#141925]'
      }`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA6BF]">
        {label}
      </p>
      <p
        className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
          highlight ? 'text-[var(--game-accent,#C6F135)]' : 'text-[#E8ECF4]'
        }`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-[#9AA6BF]">{hint}</p>}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string
  description?: string
  actionHref?: string
  actionLabel?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#2A3142] bg-[#141925] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1C2333] text-[#9AA6BF]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 font-display text-base font-bold text-[#E8ECF4]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[#9AA6BF]">{description}</p>
      )}
      {actionHref && actionLabel && (
        <div className="mt-4">
          <Button href={actionHref} variant="secondary">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  )
}

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number
  totalPages: number
  buildHref: (p: number) => string
}) {
  if (totalPages <= 1) return null
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-3 pt-2"
    >
      <span className="text-xs text-[#9AA6BF]">
        Page <strong className="text-[#E8ECF4]">{page}</strong> of{' '}
        <strong className="text-[#E8ECF4]">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={buildHref(page - 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-3.5 text-xs font-semibold text-[#E8ECF4] hover:border-[#3D4861]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </Link>
        ) : (
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#232B3D] bg-[#141925] px-3.5 text-xs font-semibold text-[#9AA6BF]/40">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </span>
        )}
        {page < totalPages ? (
          <Link
            href={buildHref(page + 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#2A3142] bg-[#1C2333] px-3.5 text-xs font-semibold text-[#E8ECF4] hover:border-[#3D4861]"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#232B3D] bg-[#141925] px-3.5 text-xs font-semibold text-[#9AA6BF]/40">
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  )
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; href?: string }>
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#9AA6BF]">
      {items.map((item, idx) => (
        <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
          {idx > 0 && <span aria-hidden="true" className="text-[#4B556D]">/</span>}
          {item.href ? (
            <Link
              href={item.href}
              className="inline-flex min-h-[32px] items-center hover:text-[#E8ECF4] hover:underline"
            >
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-[#E8ECF4]">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

export function LiveBadge({ label = 'LIVE' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5A36]/40 bg-[#FF5A36]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FF876C]">
      <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF5A36]" />
      {label}
    </span>
  )
}
