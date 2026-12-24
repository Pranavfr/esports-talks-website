interface InShortProps {
  clauses: (string | null | undefined | false)[]
  text?: string | null
  label?: string
  variant?: 'light' | 'dark'
}

export function InShort({
  clauses = [],
  text,
  label = 'Summary',
  variant = 'light',
}: InShortProps) {
  const validClauses = clauses.filter(
    (c): c is string => typeof c === 'string' && c.trim().length > 0
  )
  const content =
    text && text.trim().length > 0
      ? text.trim()
      : validClauses.join(' ')

  if (!content) return null

  const surfaceClass =
    variant === 'dark'
      ? 'border-white/15 bg-[#0B0814]/45 text-[#F4F1FA] backdrop-blur-xl shadow-lg'
      : 'border-[#E2DAF2] bg-white text-[#190D33] shadow-xs'

  return (
    <section
      aria-label={label}
      className={`relative overflow-hidden rounded-2xl border px-5 py-4 before:absolute before:top-0 before:bottom-0 before:left-0 before:w-1 before:bg-gradient-to-b before:from-[#7C3AED] before:to-[#C084FC] sm:px-6 sm:py-4 ${surfaceClass}`}
    >
      <p className="text-sm leading-relaxed font-medium sm:text-[15px]">
        {content}
      </p>
    </section>
  )
}
