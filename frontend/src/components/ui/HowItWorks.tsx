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
      className={`rounded-2xl border border-white/[0.08] border-l-2 border-l-amber-400/80 bg-[#111115] p-4 text-sm text-[#D4D4D8] ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/25 bg-amber-400/10 text-amber-300">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-amber-300 uppercase">
            {title}
          </p>
          <div className="mt-1 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
            {children}
          </div>
        </div>
      </div>
    </aside>
  )
}
