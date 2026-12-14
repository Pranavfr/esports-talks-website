import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export interface WikiTocSection {
  id: string
  label: string
}

interface WikiLayoutProps {
  toc: WikiTocSection[]
  inShort?: ReactNode
  infobox: ReactNode
  children: ReactNode
}

export function WikiLayout({ toc, inShort, infobox, children }: WikiLayoutProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_270px] md:items-start lg:grid-cols-[180px_minmax(0,1fr)_280px] xl:grid-cols-[200px_minmax(0,1fr)_320px]">
      {/* Desktop Left Rail: On this page */}
      <aside
        aria-label="On this page"
        className="hidden lg:sticky lg:top-20 lg:block"
      >
        <div className="et-card p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5F5875]">
            On this page
          </p>
          <nav className="mt-3">
            <ul className="space-y-1">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#5F5875] transition hover:bg-[#F6F3FC] hover:text-[#5B2FA3]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="min-w-0 space-y-6">
        {inShort}

        {/* Mobile & Tablet: collapsible "On this page" */}
        {toc.length > 0 && (
          <details className="et-card p-4 lg:hidden">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-bold text-[#2A1556]">
              <span>On this page</span>
              <ChevronDown className="h-4 w-4 text-[#5F5875]" aria-hidden="true" />
            </summary>
            <nav className="mt-2 border-t border-[#E4DCF4] pt-2">
              <ul className="space-y-1 sm:grid sm:grid-cols-2 sm:gap-1 sm:space-y-0">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-[#5F5875] hover:bg-[#F6F3FC] hover:text-[#5B2FA3]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        )}

        {/* Mobile: Infobox right after InShort */}
        <div className="md:hidden">{infobox}</div>

        {children}
      </div>

      {/* Tablet & Desktop Right Rail: Sticky Infobox "Quick facts" */}
      <aside
        aria-label="Quick facts"
        className="hidden md:sticky md:top-20 md:block"
      >
        {infobox}
      </aside>
    </div>
  )
}
