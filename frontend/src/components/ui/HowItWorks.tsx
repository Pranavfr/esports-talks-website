import { Lightbulb } from 'lucide-react'
import type { ReactNode } from 'react'

interface HowItWorksProps {
  title?: string
  children: ReactNode
  className?: string
}

export function HowItWorks({
  title = 'How this works',
  children,
  className = '',
}: HowItWorksProps) {
  return (
    <aside
      aria-label={title}
      className={`rounded-2xl border border-amber-400/25 bg-[#0B0814]/70 p-4 text-sm text-white/80 backdrop-blur-xl ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="font-heading text-sm font-bold text-amber-200">{title}</p>
          <div className="mt-1 leading-relaxed text-white/75">{children}</div>
        </div>
      </div>
    </aside>
  )
}
