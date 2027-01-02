interface IconProps {
  className?: string
  accent?: string
}

/** Custom EsportsTalks Events/Trophy Crest */
export function EtTrophyIcon({ className = 'h-4 w-4', accent = '#FBBF24' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M7 4h10v5a5 5 0 0 1-10 0V4Z"
        fill={accent}
        fillOpacity="0.2"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7M17 6h2.5a1.5 1.5 0 0 1 0 3H17"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12 14v4M8.5 20h7l-.8-2H9.3l-.8 2Z"
        stroke={accent}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Custom EsportsTalks Team/Shield Crest */
export function EtTeamsIcon({ className = 'h-4 w-4', accent = '#A78BFA' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2.5 20 6v5.7c0 4.9-3.3 8.8-8 10.3-4.7-1.5-8-5.4-8-10.3V6l8-3.5Z"
        fill={accent}
        fillOpacity="0.18"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.2 15.2 11 12 16.2 8.8 11 12 7.2Z"
        fill={accent}
        fillOpacity="0.55"
      />
    </svg>
  )
}

/** Custom EsportsTalks Pro Player Emblem */
export function EtPlayersIcon({ className = 'h-4 w-4', accent = '#34D399' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle
        cx="9.5"
        cy="8"
        r="3.2"
        fill={accent}
        fillOpacity="0.22"
        stroke={accent}
        strokeWidth="1.7"
      />
      <path
        d="M3.5 19.5c.4-3.6 2.9-5.8 6-5.8s5.6 2.2 6 5.8"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="17" cy="9.5" r="2.2" stroke={accent} strokeWidth="1.5" strokeOpacity="0.8" />
      <path
        d="M16.5 14.4c2.1.2 3.7 1.8 4 4.4"
        stroke={accent}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
    </svg>
  )
}

/** Custom EsportsTalks Prize Diamond Emblem */
export function EtPrizeIcon({ className = 'h-4 w-4', accent = '#F5C84B' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M6.5 4h11l4 5.5L12 20.5 2.5 9.5 6.5 4Z"
        fill={accent}
        fillOpacity="0.18"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M2.5 9.5h19M9 4l3 5.5L15 4M12 9.5v11"
        stroke={accent}
        strokeWidth="1.35"
        strokeOpacity="0.7"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Custom EsportsTalks Signal / Total Views Emblem */
export function EtViewsIcon({ className = 'h-4 w-4', accent = '#38BDF8' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
        fill={accent}
        fillOpacity="0.16"
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="1.6" />
      <circle cx="12" cy="12" r="1.1" fill="#FFFFFF" />
    </svg>
  )
}

/** Custom EsportsTalks Power Rankings Broadcast Bars */
export function EtRankingsCrest({ className = 'h-7 w-7', accent = '#A78BFA' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#0B0A12" fillOpacity="0.82" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
      <rect x="7" y="17" width="4.5" height="8" rx="1.2" fill={accent} fillOpacity="0.45" />
      <rect x="13.75" y="11" width="4.5" height="14" rx="1.2" fill={accent} fillOpacity="0.8" />
      <rect x="20.5" y="7" width="4.5" height="18" rx="1.2" fill={accent} />
      <path d="M7 13.5 16 8l6.5-2" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Custom EsportsTalks Compare Pros Versus Crest */
export function EtCompareCrest({ className = 'h-7 w-7', accent = '#38BDF8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#0B0A12" fillOpacity="0.82" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M18.2 6.5 13.8 25.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
      <path d="m7.5 11 4.2 10 3.2-7.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24.2 12.2c-1.8-.9-4.1-.3-4.1 1.4 0 2.1 4.3 1.7 4.3 4.2 0 1.8-2.2 2.7-4.5 1.8" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** Custom EsportsTalks Codex Folio Crest */
export function EtCodexCrest({ className = 'h-7 w-7', accent = '#FBBF24' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#0B0A12" fillOpacity="0.82" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M8.5 9.5C11 8.5 13.8 8.7 16 10.2c2.2-1.5 5-1.7 7.5-.7v13c-2.5-.9-5.3-.7-7.5.8-2.2-1.5-5-1.7-7.5-.8v-13Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M16 10.2v13.1" stroke={accent} strokeWidth="1.5" strokeOpacity="0.85" />
      <path d="M11 13.2h2.8M11 16.5h2.2M18.2 13.2H21M18.2 16.5h2.2" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

/** Custom EsportsTalks Map Studio Tactical Grid Crest */
export function EtMapCrest({ className = 'h-7 w-7', accent = '#34D399' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#0B0A12" fillOpacity="0.82" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M7.5 10.5 13 8l6 2.5 5.5-2.5v13.5L19 24l-6-2.5-5.5 2.5V10.5Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.65" strokeLinejoin="round" />
      <path d="M13 8v13.5M19 10.5V24" stroke={accent} strokeWidth="1.3" strokeOpacity="0.65" />
      <circle cx="16" cy="14.5" r="2.2" fill={accent} />
    </svg>
  )
}

/** Custom EsportsTalks Patch Notes Pulse Crest */
export function EtPatchCrest({ className = 'h-7 w-7', accent = '#34D399' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#0B0A12" fillOpacity="0.82" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M7 16.5h4.2l2.4-5.5 3.6 10 2.5-4.5H25" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13.6" cy="11" r="1.3" fill="#FFFFFF" />
      <circle cx="17.2" cy="21" r="1.3" fill="#FFFFFF" />
    </svg>
  )
}

/** Custom EsportsTalks Rostermania Swap Crest */
export function EtRostermaniaCrest({ id, className = 'h-5 w-5' }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${id})`} fillOpacity="0.16" stroke={`url(#${id})`} strokeWidth="1.5" />
      <path d="M6.5 9.2h9.2l-2-2M17.5 14.8H8.3l2 2" fill="none" stroke={`url(#${id})`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17.2" cy="9.2" r="1.2" fill="#FBBF24" />
      <circle cx="6.8" cy="14.8" r="1.2" fill="#F43F5E" />
    </svg>
  )
}
