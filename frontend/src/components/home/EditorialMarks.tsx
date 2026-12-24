export function BroadcastSignalMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="16"
        cy="16"
        r="12"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <path
        d="M9.5 21.5a9.2 9.2 0 0 1 0-11M22.5 10.5a9.2 9.2 0 0 1 0 11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12.3 18.9a5.2 5.2 0 0 1 0-5.8M19.7 13.1a5.2 5.2 0 0 1 0 5.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.75" fill="currentColor" />
    </svg>
  )
}

export function RosterCrosshairMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M5 10V6.5A1.5 1.5 0 0 1 6.5 5H10M22 5h3.5A1.5 1.5 0 0 1 27 6.5V10M27 22v3.5a1.5 1.5 0 0 1-1.5 1.5H22M10 27H6.5A1.5 1.5 0 0 1 5 25.5V22"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="16" cy="13" r="3.75" stroke="currentColor" strokeWidth="2" />
      <path
        d="M9.5 24c1.3-3.1 3.8-4.5 6.5-4.5s5.2 1.4 6.5 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function CodexBlueprintMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="5"
        y="6"
        width="22"
        height="20"
        rx="4"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1.75"
      />
      <path
        d="M10 12h12M10 16.5h8M10 21h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M21 19l2.5 2.5L21 24"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PowerLeaderboardMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="13" width="4.5" height="7" rx="1.2" fill="currentColor" fillOpacity="0.35" />
      <rect x="9.75" y="5" width="4.5" height="15" rx="1.2" fill="currentColor" />
      <rect x="16.5" y="9.5" width="4.5" height="10.5" rx="1.2" fill="currentColor" fillOpacity="0.65" />
    </svg>
  )
}

export function RostermaniaVectorMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 8h14m0 0-3.5-3.5M18 8l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 16H6m0 0 3.5-3.5M6 16l3.5 3.5"
        stroke="currentColor"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CompareVersusMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="4"
        y="7"
        width="10"
        height="18"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <rect
        x="18"
        y="7"
        width="10"
        height="18"
        rx="2.5"
        stroke="currentColor"
        strokeOpacity="0.65"
        strokeWidth="1.9"
      />
      <path
        d="M14.5 19.5 17.5 12.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M7.5 13h3M7.5 16.5h3M21.5 13h3M21.5 16.5h3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}
