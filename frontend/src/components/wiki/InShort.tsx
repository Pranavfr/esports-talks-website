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
    text && text.trim().length > 0 ? text.trim() : validClauses.join(' ')

  if (!content) return null

  const surfaceClass =
    variant === 'dark'
      ? 'border-white/[0.08] border-l-2 border-l-[#C4B5FD] bg-[#111115] text-[#D4D4D8]'
      : 'border-[#E2DAF2] border-l-2 border-l-[#7C3AED] bg-white text-[#190D33]'

  return (
    <section
      aria-label={label}
      className={`overflow-hidden rounded-2xl border px-5 py-4 sm:px-6 ${surfaceClass}`}
    >
      <p className="text-sm leading-relaxed font-medium sm:text-[15px]">
        {content}
      </p>
    </section>
  )
}
