import type { SVGProps } from 'react'

export function HeroArenaIllustration({
  stats,
  liveLabel,
}: {
  stats?: {
    games: number
    orgs: number
    players: number
    codexEntries: number
  }
  liveLabel?: string | null
}) {
  return (
    <div className="relative mx-auto w-full max-w-[520px] select-none">
      {/* Ambient Radial Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[28px] bg-gradient-to-tr from-[#C6F135]/15 via-[#38BDF8]/10 to-[#8B5CF6]/20 blur-2xl"
      />
      <svg
        viewBox="0 0 520 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-auto w-full drop-shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        role="img"
        aria-label="EsportsTalks live competitive arena telemetry and directory illustration"
      >
        <defs>
          <linearGradient id="arenaBg" x1="0" y1="0" x2="520" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#161E2E" />
            <stop offset="55%" stopColor="#111622" />
            <stop offset="100%" stopColor="#0B0E14" />
          </linearGradient>
          <linearGradient id="limeBeam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C6F135" />
            <stop offset="100%" stopColor="#84CC16" />
          </linearGradient>
          <linearGradient id="cyanBeam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
          <linearGradient id="fireBeam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF5A36" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <pattern id="hudGrid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M28 0H0V28" stroke="#38BDF8" strokeOpacity="0.06" strokeWidth="1" />
          </pattern>
        </defs>

        {/* Outer Chassis */}
        <rect
          x="10"
          y="10"
          width="500"
          height="380"
          rx="26"
          fill="url(#arenaBg)"
          stroke="#27324A"
          strokeWidth="1.5"
        />
        <rect x="10" y="10" width="500" height="380" rx="26" fill="url(#hudGrid)" />

        {/* Top Accent Edge */}
        <path
          d="M36 10 H484"
          stroke="url(#limeBeam)"
          strokeOpacity="0.65"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Connecting Telemetry Vectors */}
        <path
          d="M170 112 C215 112, 222 178, 255 178"
          stroke="#C6F135"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <path
          d="M170 282 C215 282, 222 214, 255 214"
          stroke="#38BDF8"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <path
          d="M342 196 H386"
          stroke="#8B5CF6"
          strokeOpacity="0.6"
          strokeWidth="2"
        />

        {/* Left Top Card: Pro Player Card */}
        <g transform="translate(26, 36)" className="animate-float-slow">
          <rect
            width="162"
            height="148"
            rx="16"
            fill="#141A28"
            stroke="#2D3952"
            strokeWidth="1.2"
          />
          <rect x="14" y="14" width="42" height="42" rx="12" fill="url(#limeBeam)" />
          <circle cx="35" cy="29" r="8" fill="#0B0E14" />
          <path d="M22 49 C22 41, 48 41, 48 49" fill="#0B0E14" />
          <text x="66" y="30" fill="#E8ECF4" fontSize="12" fontWeight="800" fontFamily="sans-serif">
            PRO ARENA
          </text>
          <text x="66" y="45" fill="#9AA6BF" fontSize="9.5" fontFamily="monospace">
            {stats ? `${stats.players.toLocaleString()}+ PROS` : '3,750+ PROS'}
          </text>
          <rect x="14" y="70" width="134" height="22" rx="7" fill="#1C2436" />
          <text x="24" y="84" fill="#C6F135" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            CAREER STATS &amp; TENURES
          </text>
          <rect x="14" y="102" width="134" height="7" rx="3.5" fill="#1E273B" />
          <rect x="14" y="102" width="106" height="7" rx="3.5" fill="url(#limeBeam)" />
          <rect x="14" y="118" width="62" height="16" rx="8" fill="#C6F135" fillOpacity="0.16" />
          <text x="45" y="129" textAnchor="middle" fill="#C6F135" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            MVP K/D
          </text>
          <rect x="84" y="118" width="64" height="16" rx="8" fill="#38BDF8" fillOpacity="0.15" />
          <text x="116" y="129" textAnchor="middle" fill="#7DD3FC" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            TRANSFERS
          </text>
        </g>

        {/* Left Bottom Card: Org & Codex Telemetry */}
        <g transform="translate(26, 206)">
          <rect
            width="162"
            height="156"
            rx="16"
            fill="#141A28"
            stroke="#2D3952"
            strokeWidth="1.2"
          />
          <text x="16" y="26" fill="#38BDF8" fontSize="9.5" fontWeight="800" fontFamily="monospace">
            ORGS &amp; GAME CODEX
          </text>
          <rect x="16" y="40" width="130" height="32" rx="9" fill="#1A2234" stroke="#2C3852" />
          <circle cx="34" cy="56" r="9" fill="url(#cyanBeam)" />
          <text x="50" y="54" fill="#E8ECF4" fontSize="10" fontWeight="700" fontFamily="sans-serif">
            {stats ? `${stats.orgs.toLocaleString()} Orgs` : '1,968 Orgs'}
          </text>
          <text x="50" y="65" fill="#9AA6BF" fontSize="8" fontFamily="monospace">
            Rosters &amp; Creators
          </text>

          <rect x="16" y="82" width="130" height="32" rx="9" fill="#1A2234" stroke="#2C3852" />
          <rect x="25" y="90" width="18" height="16" rx="4" fill="url(#fireBeam)" />
          <text x="50" y="96" fill="#E8ECF4" fontSize="10" fontWeight="700" fontFamily="sans-serif">
            {stats ? `${stats.codexEntries.toLocaleString()} Codex` : '2,113 Codex'}
          </text>
          <text x="50" y="107" fill="#9AA6BF" fontSize="8" fontFamily="monospace">
            Weapons, Maps &amp; Agents
          </text>

          <rect x="16" y="124" width="130" height="18" rx="9" fill="#122B22" />
          <text x="81" y="136" textAnchor="middle" fill="#6EE7B7" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            {stats ? `${stats.games} SUPPORTED TITLES` : '51 SUPPORTED TITLES'}
          </text>
        </g>

        {/* Center Core Crest: Live Championship Trophy */}
        <g transform="translate(212, 102)">
          <circle cx="88" cy="96" r="76" fill="#111827" stroke="#2A354D" strokeWidth="1.5" />
          <circle cx="88" cy="96" r="62" stroke="#C6F135" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="88" cy="96" r="46" fill="#192338" stroke="#C6F135" strokeOpacity="0.45" strokeWidth="1.5" />

          {/* Trophy Silhouette */}
          <path
            d="M72 72 H104 V88 C104 98 97 105 88 106 C79 105 72 98 72 88 V72 Z"
            fill="url(#limeBeam)"
          />
          <path
            d="M72 76 H63 C63 87 67 92 73 93 M104 76 H113 C113 87 109 92 103 93"
            stroke="#C6F135"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="85" y="105" width="6" height="11" fill="#C6F135" />
          <rect x="74" y="116" width="28" height="6" rx="3" fill="#C6F135" />

          {/* Live Pill */}
          <rect x="26" y="152" width="124" height="24" rx="12" fill="#291519" stroke="#FF5A36" strokeOpacity="0.65" />
          <circle cx="42" cy="164" r="4" fill="#FF5A36" />
          <text x="93" y="168" textAnchor="middle" fill="#FF9B82" fontSize="9" fontWeight="800" fontFamily="monospace">
            {liveLabel ? liveLabel.slice(0, 14).toUpperCase() : 'LIVE TELEMETRY'}
          </text>
        </g>

        {/* Right Card: Power Rankings & Bracket Module */}
        <g transform="translate(384, 72)">
          <rect
            width="110"
            height="252"
            rx="16"
            fill="#141A28"
            stroke="#323F5C"
            strokeWidth="1.2"
          />
          <text x="55" y="26" textAnchor="middle" fill="#E8ECF4" fontSize="9.5" fontWeight="800" fontFamily="monospace">
            STANDINGS
          </text>
          <line x1="14" y1="36" x2="96" y2="36" stroke="#253047" />

          {/* Rank Bars */}
          <rect x="12" y="48" width="86" height="36" rx="8" fill="#1D273B" stroke="#C6F135" strokeOpacity="0.45" />
          <text x="20" y="63" fill="#C6F135" fontSize="10" fontWeight="800" fontFamily="monospace">#1</text>
          <text x="40" y="63" fill="#E8ECF4" fontSize="9" fontWeight="700" fontFamily="sans-serif">WWCD</text>
          <rect x="20" y="70" width="66" height="5" rx="2.5" fill="url(#limeBeam)" />

          <rect x="12" y="94" width="86" height="36" rx="8" fill="#192133" />
          <text x="20" y="109" fill="#9AA6BF" fontSize="10" fontWeight="800" fontFamily="monospace">#2</text>
          <text x="40" y="109" fill="#E8ECF4" fontSize="9" fontWeight="700" fontFamily="sans-serif">PTS</text>
          <rect x="20" y="116" width="50" height="5" rx="2.5" fill="url(#cyanBeam)" />

          <rect x="12" y="140" width="86" height="36" rx="8" fill="#192133" />
          <text x="20" y="155" fill="#9AA6BF" fontSize="10" fontWeight="800" fontFamily="monospace">#3</text>
          <text x="40" y="155" fill="#E8ECF4" fontSize="9" fontWeight="700" fontFamily="sans-serif">ELIMS</text>
          <rect x="20" y="162" width="38" height="5" rx="2.5" fill="#8B5CF6" />

          {/* Mini Crest CTA */}
          <rect x="12" y="192" width="86" height="44" rx="10" fill="url(#limeBeam)" />
          <text x="55" y="212" textAnchor="middle" fill="#0B0E14" fontSize="9.5" fontWeight="900" fontFamily="monospace">
            POINTS
          </text>
          <text x="55" y="225" textAnchor="middle" fill="#0B0E14" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            TABLE LIVE
          </text>
        </g>
      </svg>
    </div>
  )
}

export type SectionIllustrationKind =
  | 'tournaments'
  | 'rankings'
  | 'orgs'
  | 'players'
  | 'creators'
  | 'codex'
  | 'transfers'
  | 'news'
  | 'games'

export function SectionEmblemIllustration({
  kind,
  className = 'h-10 w-10',
  ...rest
}: {
  kind: SectionIllustrationKind
  className?: string
} & SVGProps<SVGSVGElement>) {
  switch (kind) {
    case 'orgs':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <path d="M20 8L30 12.5V20.5C30 26.2 25.7 30.8 20 32.5C14.3 30.8 10 26.2 10 20.5V12.5L20 8Z" fill="#C6F135" fillOpacity="0.18" stroke="#C6F135" strokeWidth="1.8" />
          <path d="M16 19L19 22L25 16" stroke="#C6F135" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'players':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <circle cx="20" cy="15" r="5" fill="#38BDF8" fillOpacity="0.25" stroke="#38BDF8" strokeWidth="1.8" />
          <path d="M11.5 29.5C12.5 24.5 16 22.5 20 22.5C24 22.5 27.5 24.5 28.5 29.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="30" cy="11" r="2.5" fill="#C6F135" />
        </svg>
      )
    case 'creators':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <rect x="10" y="13" width="20" height="14" rx="4" fill="#A855F7" fillOpacity="0.2" stroke="#C084FC" strokeWidth="1.7" />
          <path d="M18 17L24 20L18 23V17Z" fill="#C6F135" />
          <path d="M15 30H25" stroke="#C084FC" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'codex':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <circle cx="20" cy="20" r="9" stroke="#C6F135" strokeWidth="1.7" />
          <circle cx="20" cy="20" r="3" fill="#C6F135" />
          <path d="M20 8V13M20 27V32M8 20H13M27 20H32" stroke="#38BDF8" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'tournaments':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <path d="M14 11H26V18C26 21.5 23.3 24 20 24C16.7 24 14 21.5 14 18V11Z" fill="#FF5A36" fillOpacity="0.25" stroke="#FF876C" strokeWidth="1.7" />
          <path d="M14 13H10.5C10.5 17 12 19 14 19.5M26 13H29.5C29.5 17 28 19 26 19.5" stroke="#FF876C" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M20 24V29M15 29H25" stroke="#C6F135" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'rankings':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <rect x="9" y="21" width="6" height="9" rx="2" fill="#38BDF8" fillOpacity="0.4" stroke="#38BDF8" />
          <rect x="17" y="11" width="6" height="19" rx="2" fill="#C6F135" fillOpacity="0.35" stroke="#C6F135" />
          <rect x="25" y="16" width="6" height="14" rx="2" fill="#A855F7" fillOpacity="0.4" stroke="#C084FC" />
        </svg>
      )
    case 'transfers':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <path d="M11 16H28M28 16L24 12M28 16L24 20" stroke="#C6F135" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 25H12M12 25L16 21M12 25L16 29" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'news':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <rect x="10" y="11" width="20" height="18" rx="4" fill="#1E273B" stroke="#C6F135" strokeWidth="1.6" />
          <path d="M14 16H26M14 20H22M14 24H19" stroke="#E8ECF4" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true" {...rest}>
          <rect width="40" height="40" rx="12" fill="#182032" stroke="#2D3B56" />
          <rect x="10" y="14" width="20" height="12" rx="6" fill="#C6F135" fillOpacity="0.2" stroke="#C6F135" strokeWidth="1.7" />
          <path d="M15 20H19M17 18V22" stroke="#C6F135" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="24" cy="19" r="1.3" fill="#38BDF8" />
          <circle cx="26.5" cy="21" r="1.3" fill="#FF5A36" />
        </svg>
      )
  }
}
