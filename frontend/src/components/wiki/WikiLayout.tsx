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
  variant?: 'light' | 'dark'
}

export function WikiLayout({
  toc,
  inShort,
  infobox,
  children,
  variant = 'light',
}: WikiLayoutProps) {
  const isDark = variant === 'dark'
  const cardCls = isDark
    ? 'rounded-2xl border border-white/15 bg-[#0B0814]/55 text-white backdrop-blur-xl shadow-lg'
    : 'et-card'
  const labelCls = isDark ? 'text-[#C4A8FF]' : 'text-[#5F5875]'
  const linkCls = isDark
    ? 'text-white/80 hover:bg-white/10 hover:text-white'
    : 'text-[#5F5875] hover:bg-[#F6F3FC] hover:text-[#5B2FA3]'

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_270px] md:items-start lg:grid-cols-[190px_minmax(0,1fr)_290px] xl:grid-cols-[200px_minmax(0,1fr)_320px]">
      {/* Desktop Left Rail: On this page */}
      <aside
        aria-label="On this page"
        className="hidden lg:sticky lg:top-24 lg:block"
      >
        <div className={`${cardCls} p-4`}>
          <p className={`font-mono text-[11px] font-bold uppercase tracking-wider ${labelCls}`}>
            On this page
          </p>
          <nav className="mt-3">
            <ul className="space-y-1">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`block rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${linkCls}`}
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
          <details className={`${cardCls} p-4 lg:hidden`}>
            <summary
              className={`flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-bold ${
                isDark ? 'text-white' : 'text-[#2A1556]'
              }`}
            >
              <span>On this page</span>
              <ChevronDown
                className={`h-4 w-4 ${isDark ? 'text-[#C4A8FF]' : 'text-[#5F5875]'}`}
                aria-hidden="true"
              />
            </summary>
            <nav
              className={`mt-2 border-t pt-2 ${
                isDark ? 'border-white/10' : 'border-[#E4DCF4]'
              }`}
            >
              <ul className="space-y-1 sm:grid sm:grid-cols-2 sm:gap-1 sm:space-y-0">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium ${linkCls}`}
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
        className="hidden md:sticky md:top-24 md:block"
      >
        {infobox}
      </aside>
    </div>
  )
}
