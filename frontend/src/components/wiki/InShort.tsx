import { Sparkles } from 'lucide-react'

interface InShortProps {
  clauses: (string | null | undefined | false)[]
  text?: string | null
  label?: string
}

export function InShort({ clauses = [], text, label = 'In short' }: InShortProps) {
  const validClauses = clauses.filter(
    (c): c is string => typeof c === 'string' && c.trim().length > 0
  )
  const content =
    text && text.trim().length > 0
      ? text.trim()
      : validClauses.join(' ')

  if (!content) return null

  return (
    <section
      aria-label={label}
      className="rounded-2xl border border-[#D8C8F6] bg-[#F3EDFC] p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5B2FA3] text-white">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#5B2FA3]">
            {label}
          </p>
          <p className="mt-1 text-sm leading-relaxed font-medium text-[#1E1633] sm:text-[15px]">
            {content}
          </p>
        </div>
      </div>
    </section>
  )
}
