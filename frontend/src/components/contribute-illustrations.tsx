export function HeroEsportsNetworkIllustration() {
  return (
    <svg
      viewBox="0 0 460 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full drop-shadow-[0_20px_50px_rgba(124,58,237,0.25)]"
      role="img"
      aria-label="EsportsTalks contributor workflow illustration"
    >
      <defs>
        <linearGradient id="bgGlow" x1="0" y1="0" x2="460" y2="360" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D0F3D" />
          <stop offset="100%" stopColor="#090414" />
        </linearGradient>
        <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="mintGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      {/* Outer Frame */}
      <rect x="8" y="8" width="444" height="344" rx="24" fill="url(#bgGlow)" stroke="#4C1D95" strokeOpacity="0.6" strokeWidth="1.5" />

      {/* Grid Texture Lines */}
      <path d="M40 60 H420 M40 120 H420 M40 180 H420 M40 240 H420 M40 300 H420" stroke="#7C3AED" strokeOpacity="0.08" />
      <path d="M90 24 V336 M180 24 V336 M270 24 V336 M360 24 V336" stroke="#7C3AED" strokeOpacity="0.08" />

      {/* Connection Arcs */}
      <path d="M135 108 C 190 108, 195 168, 240 168" stroke="#A855F7" strokeWidth="2" strokeDasharray="5 4" />
      <path d="M135 234 C 190 234, 195 184, 240 184" stroke="#34D399" strokeWidth="2" strokeDasharray="5 4" />
      <path d="M340 176 L375 176" stroke="#FBBF24" strokeWidth="2" />

      {/* Card 1: Player / Org Roster Card */}
      <g transform="translate(26, 44)">
        <rect width="152" height="106" rx="14" fill="#130826" stroke="#6D28D9" strokeOpacity="0.7" />
        <rect x="12" y="12" width="36" height="36" rx="10" fill="url(#accentGrad)" />
        <circle cx="30" cy="26" r="7" fill="#F5F3FF" />
        <path d="M19 42 C19 36, 41 36, 41 42" fill="#F5F3FF" />
        <rect x="58" y="15" width="76" height="8" rx="4" fill="#F4F1FA" fillOpacity="0.9" />
        <rect x="58" y="29" width="52" height="6" rx="3" fill="#C4B5FD" fillOpacity="0.65" />
        <rect x="12" y="60" width="56" height="16" rx="6" fill="#2E1065" />
        <text x="40" y="71" textAnchor="middle" fill="#DDD6FE" fontSize="8" fontWeight="700" fontFamily="monospace">
          BGMI · IGL
        </text>
        <rect x="74" y="60" width="66" height="16" rx="6" fill="#064E3B" />
        <text x="107" y="71" textAnchor="middle" fill="#6EE7B7" fontSize="8" fontWeight="700" fontFamily="monospace">
          1,420 KILLS
        </text>
        <rect x="12" y="84" width="128" height="8" rx="4" fill="#1E1038" />
        <rect x="12" y="84" width="96" height="8" rx="4" fill="url(#accentGrad)" />
      </g>

      {/* Card 2: Tournament Bracket Card */}
      <g transform="translate(26, 178)">
        <rect width="152" height="122" rx="14" fill="#130826" stroke="#059669" strokeOpacity="0.65" />
        <text x="14" y="24" fill="#6EE7B7" fontSize="9" fontWeight="800" fontFamily="monospace">
          TOURNEY BRACKET
        </text>
        {/* Bracket lines */}
        <rect x="14" y="36" width="54" height="18" rx="5" fill="#1E1038" stroke="#4C1D95" />
        <rect x="14" y="62" width="54" height="18" rx="5" fill="#1E1038" stroke="#4C1D95" />
        <path d="M68 45 H82 V71 H68 M82 58 H96" stroke="#A855F7" strokeWidth="1.8" />
        <rect x="96" y="48" width="44" height="22" rx="6" fill="url(#mintGrad)" />
        <text x="118" y="62" textAnchor="middle" fill="#022C22" fontSize="8" fontWeight="900" fontFamily="monospace">
          #1 WIN
        </text>
        <rect x="14" y="92" width="124" height="16" rx="6" fill="#1E1038" />
        <text x="76" y="103" textAnchor="middle" fill="#FDE68A" fontSize="8" fontWeight="700" fontFamily="monospace">
          S-TIER · PRIZE VERIFIED
        </text>
      </g>

      {/* Center Hub: Review Queue Shield */}
      <g transform="translate(226, 98)">
        <rect width="124" height="156" rx="18" fill="#190C33" stroke="#A855F7" strokeWidth="1.8" />
        <circle cx="62" cy="54" r="30" fill="#2E1065" stroke="#A855F7" strokeOpacity="0.8" strokeWidth="1.5" />
        <path
          d="M62 32 L78 39 V53 C78 63 71 71 62 75 C53 71 46 63 46 53 V39 L62 32 Z"
          fill="url(#mintGrad)"
        />
        <path d="M55 54 L60 59 L70 48" stroke="#022C22" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <text x="62" y="104" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="sans-serif">
          PROOF VERIFIED
        </text>
        <text x="62" y="118" textAnchor="middle" fill="#C4B5FD" fontSize="8" fontFamily="monospace">
          REVIEW QUEUE OK
        </text>
        <rect x="18" y="130" width="88" height="14" rx="7" fill="#123828" />
        <text x="62" y="140" textAnchor="middle" fill="#6EE7B7" fontSize="8" fontWeight="700" fontFamily="monospace">
          READY TO PUBLISH
        </text>
      </g>

      {/* Right Card: WhatsApp CMS Credentials Pass */}
      <g transform="translate(364, 114)">
        <rect width="74" height="126" rx="14" fill="#0B2319" stroke="#10B981" strokeOpacity="0.7" />
        <circle cx="37" cy="34" r="14" fill="#10B981" fillOpacity="0.2" stroke="#34D399" />
        <rect x="31" y="31" width="12" height="9" rx="2" fill="#6EE7B7" />
        <path d="M33 31 V28 A4 4 0 0 1 41 28 V31" stroke="#6EE7B7" strokeWidth="2" />
        <text x="37" y="64" textAnchor="middle" fill="#6EE7B7" fontSize="7.5" fontWeight="800" fontFamily="monospace">
          CMS LOGIN
        </text>
        <rect x="12" y="74" width="50" height="7" rx="3.5" fill="#166534" />
        <rect x="12" y="87" width="40" height="7" rx="3.5" fill="#166534" />
        <rect x="12" y="102" width="50" height="12" rx="6" fill="#10B981" />
        <text x="37" y="111" textAnchor="middle" fill="#022C22" fontSize="7" fontWeight="900" fontFamily="monospace">
          WHATSAPP
        </text>
      </g>
    </svg>
  )
}

export function SectionIdentityIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-14 w-24 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="112" height="60" rx="12" fill="#14092B" stroke="#6D28D9" strokeOpacity="0.6" />
      <circle cx="28" cy="36" r="14" fill="#2E1065" stroke="#A855F7" />
      <circle cx="28" cy="32" r="5" fill="#E9D5FF" />
      <path d="M20 44 C20 39, 36 39, 36 44" fill="#E9D5FF" />
      <rect x="50" y="22" width="52" height="7" rx="3.5" fill="#C4B5FD" />
      <rect x="50" y="34" width="40" height="6" rx="3" fill="#7C3AED" fillOpacity="0.7" />
      <rect x="50" y="45" width="46" height="10" rx="5" fill="#064E3B" />
      <text x="73" y="52.5" textAnchor="middle" fill="#6EE7B7" fontSize="6.5" fontWeight="800" fontFamily="monospace">
        WHATSAPP
      </text>
    </svg>
  )
}

export function SectionScopeIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-14 w-24 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="112" height="60" rx="12" fill="#14092B" stroke="#6D28D9" strokeOpacity="0.6" />
      <rect x="14" y="16" width="28" height="18" rx="5" fill="#6D28D9" />
      <rect x="46" y="16" width="28" height="18" rx="5" fill="#2E1065" stroke="#8B5CF6" />
      <rect x="78" y="16" width="28" height="18" rx="5" fill="#064E3B" stroke="#10B981" />
      <path d="M28 42 H92" stroke="#4C1D95" strokeWidth="2" />
      <rect x="18" y="47" width="84" height="10" rx="5" fill="#1E1038" />
      <rect x="18" y="47" width="54" height="10" rx="5" fill="#A855F7" />
    </svg>
  )
}

export function SectionAccessIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-14 w-24 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="112" height="60" rx="12" fill="#14092B" stroke="#6D28D9" strokeOpacity="0.6" />
      <path
        d="M34 18 L48 24 V36 C48 45 42 52 34 55 C26 52 20 45 20 36 V24 L34 18 Z"
        fill="#6D28D9"
        stroke="#C4B5FD"
        strokeWidth="1.2"
      />
      <path d="M29 36 L33 40 L40 31" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="58" y="22" width="46" height="8" rx="4" fill="#FDE68A" fillOpacity="0.85" />
      <rect x="58" y="35" width="38" height="6" rx="3" fill="#C4B5FD" fillOpacity="0.6" />
      <rect x="58" y="46" width="46" height="6" rx="3" fill="#34D399" fillOpacity="0.7" />
    </svg>
  )
}

export function SectionProofIllustration() {
  return (
    <svg viewBox="0 0 120 72" fill="none" className="h-14 w-24 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="112" height="60" rx="12" fill="#14092B" stroke="#10B981" strokeOpacity="0.55" />
      <rect x="16" y="18" width="58" height="36" rx="7" fill="#0B0419" stroke="#4C1D95" />
      <rect x="22" y="25" width="44" height="5" rx="2.5" fill="#C4B5FD" />
      <rect x="22" y="34" width="34" height="5" rx="2.5" fill="#7C3AED" />
      <rect x="22" y="43" width="40" height="5" rx="2.5" fill="#6EE7B7" />
      <circle cx="90" cy="36" r="14" fill="#064E3B" stroke="#34D399" strokeWidth="1.5" />
      <path d="M84 36 L88.5 40.5 L96 31.5" stroke="#6EE7B7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
