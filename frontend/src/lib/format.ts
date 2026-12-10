export function formatDate(
  input: Date | string | null | undefined,
  opts: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }
): string {
  if (!input) return '—'
  const date = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', opts).format(date)
}

export function formatDateTime(input: Date | string | null | undefined): string {
  return formatDate(input, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '0'
  return new Intl.NumberFormat('en-IN').format(value)
}

export function formatPrizePool(
  amount: number | string | null | undefined,
  currency = 'INR'
): string {
  if (amount === null || amount === undefined || amount === '') return 'TBA'
  const numeric = typeof amount === 'string' ? Number(amount) : amount
  if (Number.isNaN(numeric)) return String(amount)
  if (numeric <= 0) return 'TBA'
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(numeric)
  } catch {
    return `${currency} ${formatNumber(numeric)}`
  }
}

const MONOGRAM_PALETTES = [
  { bg: '#1D2939', text: '#C6F135', border: '#344054' },
  { bg: '#1A2438', text: '#7DD3FC', border: '#2D3C59' },
  { bg: '#251D38', text: '#D8B4FE', border: '#3E2F61' },
  { bg: '#2B1F1D', text: '#FCA5A5', border: '#4A312D' },
  { bg: '#182B26', text: '#6EE7B7', border: '#27473E' },
  { bg: '#2B2518', text: '#FDE047', border: '#4A3F26' },
]

export function getMonogramStyle(slug: string) {
  let hash = 0
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0
  }
  return MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length]!
}

export function getInitials(label: string): string {
  const clean = label.trim()
  if (!clean) return 'ET'
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
  }
  return clean.slice(0, 2).toUpperCase()
}
