'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'

interface GameHeaderBreadcrumbProps {
  gameSlug: string
  gameName: string
  shortName: string
  embedded?: boolean
}

const SECTION_LABELS: Record<string, { label: string; globalHref?: string }> = {
  tournaments: { label: 'Tournaments', globalHref: '/tournaments' },
  rankings: { label: 'Rankings', globalHref: '/rankings' },
  teams: { label: 'Teams' },
  players: { label: 'Players', globalHref: '/players' },
  transfers: { label: 'Rostermania', globalHref: '/transfers' },
  codex: { label: 'Codex', globalHref: '/codex' },
  patches: { label: 'Patches' },
  maps: { label: 'Map Studio' },
  compare: { label: 'Compare Pros', globalHref: '/compare' },
}

export function GameHeaderBreadcrumb({
  gameSlug,
  gameName,
  shortName,
  embedded = false,
}: GameHeaderBreadcrumbProps) {
  const pathname = usePathname() ?? ''
  const parts = pathname.split('/').filter(Boolean)
  // parts[0] = gameSlug, parts[1] = section?, parts[2] = entitySlug?
  const section = parts[1]?.toLowerCase() ?? ''
  const sectionMeta = section ? SECTION_LABELS[section] : undefined

  const items: Array<{ label: string; href?: string }> = [{ label: 'Home', href: '/' }]

  if (sectionMeta?.globalHref) {
    items.push({ label: sectionMeta.label, href: sectionMeta.globalHref })
    items.push({ label: shortName || gameName, href: parts[2] ? `/${gameSlug}/${section}` : undefined })
    if (parts[2]) {
      items.push({ label: decodeURIComponent(parts[2]).replace(/-/g, ' ') })
    }
  } else if (sectionMeta) {
    items.push({ label: shortName || gameName, href: `/${gameSlug}` })
    items.push({ label: sectionMeta.label, href: parts[2] ? `/${gameSlug}/${section}` : undefined })
    if (parts[2]) {
      items.push({ label: decodeURIComponent(parts[2]).replace(/-/g, ' ') })
    }
  } else {
    items.push({ label: shortName || gameName })
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={
        embedded
          ? 'no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 font-mono text-[11px]'
          : 'flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] bg-[#07060B] px-3.5 py-2 font-mono text-[11px] sm:px-6 lg:px-8'
      }
    >
      <div
        className={
          embedded
            ? 'flex items-center gap-1.5'
            : 'mx-auto flex w-full max-w-[1600px] items-center gap-1.5 overflow-x-auto no-scrollbar'
        }
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <span key={`${item.label}-${idx}`} className="inline-flex shrink-0 items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight className="h-3 w-3 text-[#71717A]" aria-hidden="true" />
              )}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="text-[#C4B5FD] transition hover:text-white"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? 'font-bold text-white capitalize' : 'text-[#9CA3AF]'}>
                  {item.label}
                </span>
              )}
            </span>
          )
        })}
      </div>
    </nav>
  )
}
