const IST_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

const IST_SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const IST_NUMERIC_DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** Formats timestamps in fixed Asia/Kolkata timezone so SSR (UTC) matches browser hydration. */
export function formatIstDateTime(
  iso: string | Date | null | undefined
): string {
  if (!iso) return '—'
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return IST_DATE_TIME_FORMATTER.format(d)
}

/** Formats concise day/month/year dates in fixed Asia/Kolkata timezone for SSR safety. */
export function formatIstShortDate(
  iso: string | Date | null | undefined
): string {
  if (!iso) return '—'
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return IST_SHORT_DATE_FORMATTER.format(d)
}

/** Formats numeric DD/MM/YYYY dates in fixed Asia/Kolkata timezone for SSR safety. */
export function formatIstDate(iso: string | Date | null | undefined): string {
  if (!iso) return '—'
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return IST_NUMERIC_DATE_FORMATTER.format(d)
}
