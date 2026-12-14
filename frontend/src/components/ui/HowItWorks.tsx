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
      className={`rounded-2xl border border-[#F5D06B] bg-[#FFFBEB] p-4 text-sm text-[#5C3D00] ${className}`}
    >
      <div className="flex items-start gap-3">
        <Lightbulb
          className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold text-[#78350F]">{title}</p>
          <div className="mt-1 leading-relaxed">{children}</div>
        </div>
      </div>
    </aside>
  )
}
