import { Globe2 } from 'lucide-react'

const COUNTRY_NAME_TO_ISO: Record<string, { code: string; label: string }> = {
  in: { code: 'in', label: 'India' },
  india: { code: 'in', label: 'India' },
  us: { code: 'us', label: 'USA' },
  usa: { code: 'us', label: 'USA' },
  'united states': { code: 'us', label: 'USA' },
  na: { code: 'us', label: 'North America' },
  gb: { code: 'gb', label: 'United Kingdom' },
  uk: { code: 'gb', label: 'United Kingdom' },
  'united kingdom': { code: 'gb', label: 'United Kingdom' },
  kr: { code: 'kr', label: 'South Korea' },
  'south korea': { code: 'kr', label: 'South Korea' },
  korea: { code: 'kr', label: 'South Korea' },
  jp: { code: 'jp', label: 'Japan' },
  japan: { code: 'jp', label: 'Japan' },
  cn: { code: 'cn', label: 'China' },
  china: { code: 'cn', label: 'China' },
  tw: { code: 'tw', label: 'Taiwan' },
  taiwan: { code: 'tw', label: 'Taiwan' },
  hk: { code: 'hk', label: 'Hong Kong' },
  id: { code: 'id', label: 'Indonesia' },
  indonesia: { code: 'id', label: 'Indonesia' },
  th: { code: 'th', label: 'Thailand' },
  thailand: { code: 'th', label: 'Thailand' },
  vn: { code: 'vn', label: 'Vietnam' },
  vietnam: { code: 'vn', label: 'Vietnam' },
  ph: { code: 'ph', label: 'Philippines' },
  philippines: { code: 'ph', label: 'Philippines' },
  my: { code: 'my', label: 'Malaysia' },
  malaysia: { code: 'my', label: 'Malaysia' },
  sg: { code: 'sg', label: 'Singapore' },
  singapore: { code: 'sg', label: 'Singapore' },
  pk: { code: 'pk', label: 'Pakistan' },
  pakistan: { code: 'pk', label: 'Pakistan' },
  np: { code: 'np', label: 'Nepal' },
  nepal: { code: 'np', label: 'Nepal' },
  bd: { code: 'bd', label: 'Bangladesh' },
  bangladesh: { code: 'bd', label: 'Bangladesh' },
  lk: { code: 'lk', label: 'Sri Lanka' },
  'sri lanka': { code: 'lk', label: 'Sri Lanka' },
  br: { code: 'br', label: 'Brazil' },
  brazil: { code: 'br', label: 'Brazil' },
  ar: { code: 'ar', label: 'Argentina' },
  argentina: { code: 'ar', label: 'Argentina' },
  cl: { code: 'cl', label: 'Chile' },
  chile: { code: 'cl', label: 'Chile' },
  pe: { code: 'pe', label: 'Peru' },
  peru: { code: 'pe', label: 'Peru' },
  mx: { code: 'mx', label: 'Mexico' },
  mexico: { code: 'mx', label: 'Mexico' },
  ca: { code: 'ca', label: 'Canada' },
  canada: { code: 'ca', label: 'Canada' },
  au: { code: 'au', label: 'Australia' },
  australia: { code: 'au', label: 'Australia' },
  nz: { code: 'nz', label: 'New Zealand' },
  'new zealand': { code: 'nz', label: 'New Zealand' },
  ru: { code: 'ru', label: 'Russia' },
  russia: { code: 'ru', label: 'Russia' },
  'russian federation': { code: 'ru', label: 'Russia' },
  kz: { code: 'kz', label: 'Kazakhstan' },
  kazakhstan: { code: 'kz', label: 'Kazakhstan' },
  ua: { code: 'ua', label: 'Ukraine' },
  ukraine: { code: 'ua', label: 'Ukraine' },
  by: { code: 'by', label: 'Belarus' },
  belarus: { code: 'by', label: 'Belarus' },
  uz: { code: 'uz', label: 'Uzbekistan' },
  uzbekistan: { code: 'uz', label: 'Uzbekistan' },
  mn: { code: 'mn', label: 'Mongolia' },
  mongolia: { code: 'mn', label: 'Mongolia' },
  sa: { code: 'sa', label: 'Saudi Arabia' },
  'saudi arabia': { code: 'sa', label: 'Saudi Arabia' },
  ae: { code: 'ae', label: 'UAE' },
  uae: { code: 'ae', label: 'UAE' },
  eg: { code: 'eg', label: 'Egypt' },
  egypt: { code: 'eg', label: 'Egypt' },
  tr: { code: 'tr', label: 'Turkey' },
  turkey: { code: 'tr', label: 'Turkey' },
  de: { code: 'de', label: 'Germany' },
  germany: { code: 'de', label: 'Germany' },
  fr: { code: 'fr', label: 'France' },
  france: { code: 'fr', label: 'France' },
  es: { code: 'es', label: 'Spain' },
  spain: { code: 'es', label: 'Spain' },
  it: { code: 'it', label: 'Italy' },
  italy: { code: 'it', label: 'Italy' },
  nl: { code: 'nl', label: 'Netherlands' },
  netherlands: { code: 'nl', label: 'Netherlands' },
  se: { code: 'se', label: 'Sweden' },
  sweden: { code: 'se', label: 'Sweden' },
  dk: { code: 'dk', label: 'Denmark' },
  denmark: { code: 'dk', label: 'Denmark' },
  fi: { code: 'fi', label: 'Finland' },
  finland: { code: 'fi', label: 'Finland' },
  no: { code: 'no', label: 'Norway' },
  norway: { code: 'no', label: 'Norway' },
  pl: { code: 'pl', label: 'Poland' },
  poland: { code: 'pl', label: 'Poland' },
  cz: { code: 'cz', label: 'Czechia' },
  pt: { code: 'pt', label: 'Portugal' },
  portugal: { code: 'pt', label: 'Portugal' },
  eu: { code: 'eu', label: 'Europe' },
  europe: { code: 'eu', label: 'Europe' },
}

export function resolveCountryFlag(value?: string | null): { code: string | null; label: string } {
  const raw = (value ?? '').trim()
  if (!raw) return { code: null, label: '' }
  const lower = raw.toLowerCase()
  const known = COUNTRY_NAME_TO_ISO[lower]
  if (known) return known
  // Generic 2-letter ISO code fallback
  if (/^[a-z]{2}$/.test(lower)) {
    return { code: lower, label: raw.toUpperCase() }
  }
  return { code: null, label: raw }
}

interface CountryFlagProps {
  value?: string | null
  showLabel?: boolean
  className?: string
  imgClassName?: string
}

export function CountryFlag({
  value,
  showLabel = true,
  className = '',
  imgClassName = 'h-3 w-4 rounded-[2px] object-cover',
}: CountryFlagProps) {
  const { code, label } = resolveCountryFlag(value)
  if (!label) return null

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {code ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={`https://flagcdn.com/${code}.svg`}
          alt={label}
          width={16}
          height={12}
          loading="lazy"
          decoding="async"
          className={`shrink-0 ${imgClassName}`}
        />
      ) : (
        <Globe2 className="h-3 w-3 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
      )}
      {showLabel && <span>{label}</span>}
    </span>
  )
}
