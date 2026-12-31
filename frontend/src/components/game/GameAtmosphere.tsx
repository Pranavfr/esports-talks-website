import { getGameCardTheme } from '@/lib/game-theme'

type MotifFamily =
  | 'br_zone'      // BGMI, PUBG, PUBGM, New State
  | 'valorant'     // Valorant
  | 'cs2'          // CS2, Standoff 2
  | 'lol'          // LoL, Wild Rift, TFT
  | 'dota2'        // Dota 2, Deadlock
  | 'free_fire'    // Free Fire
  | 'apex'         // Apex Legends
  | 'mlbb'         // MLBB, Pokemon Unite
  | 'hok'          // Honor of Kings, AoV, Smite 2
  | 'fortnite'     // Fortnite, Brawl Stars
  | 'r6'           // Rainbow Six Siege, Halo
  | 'ow2'          // Overwatch 2, Marvel Rivals
  | 'rocket'       // Rocket League, Racing
  | 'cod'          // CoD, CoDM, Warzone
  | 'default'

export function resolveGameMotif(gameSlug?: string | null): MotifFamily {
  const s = (gameSlug ?? '').toLowerCase().trim()
  if (s === 'bgmi' || s === 'pubg' || s === 'pubgm' || s === 'new-state-mobile' || s.includes('pubg') || s.includes('bgmi')) return 'br_zone'
  if (s === 'valorant' || s.includes('valorant')) return 'valorant'
  if (s === 'cs2' || s === 'standoff-2' || s === 'standoff2' || s.includes('counter-strike')) return 'cs2'
  if (s === 'lol' || s === 'wild-rift' || s === 'tft' || s.includes('league-of-legends')) return 'lol'
  if (s === 'dota2' || s === 'deadlock' || s.includes('dota')) return 'dota2'
  if (s === 'free-fire' || s.includes('free-fire')) return 'free_fire'
  if (s === 'apex' || s.includes('apex')) return 'apex'
  if (s === 'mlbb' || s === 'pu' || s.includes('mobile-legends')) return 'mlbb'
  if (s === 'hok' || s === 'aov' || s === 'smite-2' || s.includes('honor')) return 'hok'
  if (s === 'fortnite' || s === 'brawl-stars' || s.includes('fortnite')) return 'fortnite'
  if (s === 'r6' || s === 'halo-infinite' || s.includes('rainbow')) return 'r6'
  if (s === 'ow2' || s === 'marvel-rivals' || s.includes('overwatch')) return 'ow2'
  if (s === 'rocket-league' || s === 'f1' || s === 'tm' || s === 'rennsport' || s.includes('rocket')) return 'rocket'
  if (s === 'cod' || s === 'codm' || s === 'warzone' || s.includes('call-of-duty')) return 'cod'
  return 'default'
}

export const GAME_SIGNATURE_LABEL: Record<MotifFamily, string> = {
  br_zone: 'Safe Zone · Arsenal',
  valorant: 'Protocol · Agents',
  cs2: 'Tactical · Site A/B',
  lol: 'Hextech · Champions',
  dota2: 'Ancient · Heroes',
  free_fire: 'Drop Zone · Survival',
  apex: 'Outlands · Legends',
  mlbb: 'Arcane · Heroes',
  hok: 'Imperial · Heroes',
  fortnite: 'Storm Rift · Island',
  r6: 'Breach · Operators',
  ow2: 'Strike · Heroes',
  rocket: 'Arena · Boost',
  cod: 'Night Ops · Loadout',
  default: 'Esports Circuit',
}

/**
 * Pure zero-JS, zero-blur SVG/CSS in-game atmospheric motif overlay.
 * Layers safely behind card/hero content (`pointer-events-none absolute inset-0`).
 */
export function GameAtmosphere({
  gameSlug,
  intensity = 'medium',
}: {
  gameSlug?: string | null
  intensity?: 'subtle' | 'medium' | 'bold'
}) {
  const motif = resolveGameMotif(gameSlug)
  const theme = getGameCardTheme(gameSlug)
  const op = intensity === 'subtle' ? 0.16 : intensity === 'bold' ? 0.34 : 0.24
  const accent = theme.accentHex

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Signature In-Game Vector HUD / Geometry */}
      {motif === 'br_zone' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Topographic contour rings + shrinking safe zone + sniper crosshair */}
          <circle cx="650" cy="160" r="190" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="8 6" />
          <circle cx="650" cy="160" r="145" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.7" />
          <circle cx="650" cy="160" r="100" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.65" />
          <circle cx="650" cy="160" r="52" fill="none" stroke={accent} strokeWidth="1" />
          {/* Precision scope crosshair */}
          <line x1="650" y1="78" x2="650" y2="128" stroke={accent} strokeWidth="1.4" />
          <line x1="650" y1="192" x2="650" y2="242" stroke={accent} strokeWidth="1.4" />
          <line x1="568" y1="160" x2="618" y2="160" stroke={accent} strokeWidth="1.4" />
          <line x1="682" y1="160" x2="732" y2="160" stroke={accent} strokeWidth="1.4" />
          <circle cx="650" cy="160" r="3" fill={accent} />
          {/* Compass bearing ticks along top */}
          {Array.from({ length: 16 }).map((_, i) => (
            <line
              key={i}
              x1={420 + i * 24}
              y1="14"
              x2={420 + i * 24}
              y2={i % 4 === 0 ? '26' : '20'}
              stroke={accent}
              strokeWidth="1"
              opacity="0.55"
            />
          ))}
        </svg>
      )}

      {motif === 'valorant' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Sharp diagonal Valorant slashes + angular Spike diamond + corner HUD brackets */}
          <polygon points="560,0 610,0 470,320 420,320" fill={accent} opacity="0.22" />
          <polygon points="650,0 676,0 536,320 510,320" fill={accent} opacity="0.34" />
          <polygon points="730,0 742,0 602,320 590,320" fill="#FFFFFF" opacity="0.16" />
          <polygon points="695,125 730,160 695,195 660,160" fill="none" stroke={accent} strokeWidth="2" />
          <polygon points="695,142 713,160 695,178 677,160" fill={accent} opacity="0.45" />
          {/* Precision corner brackets */}
          <path d="M 18 44 L 18 18 L 44 18" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M 782 276 L 782 302 L 756 302" fill="none" stroke={accent} strokeWidth="2" />
          <line x1="695" y1="90" x2="695" y2="115" stroke={accent} strokeWidth="1.5" />
          <line x1="695" y1="205" x2="695" y2="230" stroke={accent} strokeWidth="1.5" />
        </svg>
      )}

      {motif === 'cs2' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Tactical hazard chevrons + crosshair reticle + bomb-site diamond */}
          {Array.from({ length: 6 }).map((_, i) => (
            <path
              key={i}
              d={`M ${540 + i * 32} 250 L ${560 + i * 32} 280 L ${540 + i * 32} 310`}
              fill="none"
              stroke={accent}
              strokeWidth="4"
              opacity={0.18 + i * 0.06}
            />
          ))}
          <circle cx="660" cy="140" r="68" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="10 6" />
          <line x1="660" y1="54" x2="660" y2="116" stroke={accent} strokeWidth="2" />
          <line x1="660" y1="164" x2="660" y2="226" stroke={accent} strokeWidth="2" />
          <line x1="574" y1="140" x2="636" y2="140" stroke={accent} strokeWidth="2" />
          <line x1="684" y1="140" x2="746" y2="140" stroke={accent} strokeWidth="2" />
          <rect x="652" y="132" width="16" height="16" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.55" />
          <path d="M 18 42 L 18 18 L 42 18" fill="none" stroke={accent} strokeWidth="1.8" />
        </svg>
      )}

      {motif === 'lol' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Hextech diamond lattice + arcane gold filigree */}
          <polygon points="650,40 760,160 650,280 540,160" fill="none" stroke="#F59E0B" strokeWidth="1.8" />
          <polygon points="650,74 726,160 650,246 574,160" fill="none" stroke={accent} strokeWidth="1.5" />
          <polygon points="650,110 694,160 650,210 606,160" fill={accent} opacity="0.18" stroke={accent} strokeWidth="1" />
          <line x1="480" y1="160" x2="780" y2="160" stroke="#F59E0B" strokeWidth="1" opacity="0.45" />
          <path d="M 16 40 L 16 16 L 40 16" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
          <path d="M 784 280 L 784 304 L 760 304" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
        </svg>
      )}

      {motif === 'dota2' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Ancient river diagonal split + fractured rune square */}
          <line x1="460" y1="320" x2="780" y2="0" stroke={accent} strokeWidth="2.5" opacity="0.55" />
          <rect x="605" y="100" width="120" height="120" transform="rotate(45 665 160)" fill="none" stroke={accent} strokeWidth="2" />
          <rect x="625" y="120" width="80" height="80" transform="rotate(45 665 160)" fill={accent} opacity="0.16" stroke="#F59E0B" strokeWidth="1.2" />
          <circle cx="665" cy="160" r="14" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
          <polygon points="610,50 622,62 610,74 598,62" fill={accent} opacity="0.6" />
          <polygon points="720,246 732,258 720,270 708,258" fill="#F59E0B" opacity="0.6" />
        </svg>
      )}

      {motif === 'free_fire' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Fiery hazard diagonal stripes + survival target ring */}
          {Array.from({ length: 7 }).map((_, i) => (
            <polygon
              key={i}
              points={`${510 + i * 44},0 ${532 + i * 44},0 ${432 + i * 44},320 ${410 + i * 44},320`}
              fill={accent}
              opacity={0.07 + (i % 2) * 0.09}
            />
          ))}
          <circle cx="665" cy="160" r="95" fill="none" stroke={accent} strokeWidth="1.8" strokeDasharray="16 8" />
          <circle cx="665" cy="160" r="56" fill="none" stroke="#FBBF24" strokeWidth="1.2" opacity="0.7" />
          <line x1="665" y1="125" x2="665" y2="195" stroke={accent} strokeWidth="1.6" />
          <line x1="630" y1="160" x2="700" y2="160" stroke={accent} strokeWidth="1.6" />
        </svg>
      )}

      {motif === 'apex' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Hexagonal energy shield mesh + jump-jet chevrons */}
          {[
            [640, 80], [700, 115], [640, 150], [580, 115], [700, 185], [640, 220], [580, 185],
          ].map(([cx, cy], idx) => (
            <polygon
              key={idx}
              points={`${cx},${cy - 32} ${cx + 28},${cy - 16} ${cx + 28},${cy + 16} ${cx},${cy + 32} ${cx - 28},${cy + 16} ${cx - 28},${cy - 16}`}
              fill={idx === 2 ? accent : 'none'}
              fillOpacity="0.16"
              stroke={accent}
              strokeWidth="1.3"
            />
          ))}
          <path d="M 480 280 L 535 200 L 590 280" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.45" />
        </svg>
      )}

      {motif === 'mlbb' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Arcane prism shards + golden crest arcs */}
          <path d="M 520 320 Q 640 40 780 60" fill="none" stroke="#FBBF24" strokeWidth="1.8" opacity="0.6" />
          <path d="M 560 320 Q 660 80 790 120" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.7" />
          <polygon points="675,70 725,160 675,250 625,160" fill={accent} opacity="0.14" stroke="#FBBF24" strokeWidth="1.4" />
          <polygon points="675,105 705,160 675,215 645,160" fill="none" stroke={accent} strokeWidth="1.5" />
        </svg>
      )}

      {motif === 'hok' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Imperial jade & gold geometric lattice */}
          <rect x="580" y="75" width="170" height="170" fill="none" stroke={accent} strokeWidth="1.5" />
          <rect x="605" y="100" width="120" height="120" transform="rotate(45 665 160)" fill="none" stroke="#10B981" strokeWidth="1.5" opacity="0.75" />
          <circle cx="665" cy="160" r="46" fill="none" stroke={accent} strokeWidth="1.8" />
          <circle cx="665" cy="160" r="8" fill={accent} opacity="0.6" />
        </svg>
      )}

      {motif === 'fortnite' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Blueprint build grid + storm rift crack */}
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={`v${i}`} x1={520 + i * 48} y1="0" x2={520 + i * 48} y2="320" stroke={accent} strokeWidth="0.8" opacity="0.45" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={`h${i}`} x1="500" y1={40 + i * 48} x2="800" y2={40 + i * 48} stroke={accent} strokeWidth="0.8" opacity="0.45" />
          ))}
          <polyline points="690,20 660,110 700,150 645,235 670,305" fill="none" stroke="#22D3EE" strokeWidth="2.4" opacity="0.8" />
          <polyline points="690,20 660,110 700,150 645,235 670,305" fill="none" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.9" />
        </svg>
      )}

      {motif === 'r6' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Breaching blueprint grid + hex optic + scanlines */}
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={i} x1="480" y1={i * 26} x2="800" y2={i * 26} stroke={accent} strokeWidth="0.7" opacity="0.35" />
          ))}
          <polygon points="665,70 742,115 742,205 665,250 588,205 588,115" fill="none" stroke={accent} strokeWidth="1.8" />
          <circle cx="665" cy="160" r="32" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.6" />
          <line x1="665" y1="110" x2="665" y2="210" stroke={accent} strokeWidth="1.4" />
          <line x1="615" y1="160" x2="715" y2="160" stroke={accent} strokeWidth="1.4" />
        </svg>
      )}

      {motif === 'ow2' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Kinetic racing stripes + clean hero ring */}
          <polygon points="560,0 600,0 480,320 440,320" fill={accent} opacity="0.22" />
          <polygon points="620,0 638,0 518,320 500,320" fill="#38BDF8" opacity="0.22" />
          <circle cx="675" cy="160" r="82" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="90 24 140 24" />
          <circle cx="675" cy="160" r="56" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.4" />
        </svg>
      )}

      {motif === 'rocket' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Stadium pitch center circle + blue/orange boost trails */}
          <circle cx="670" cy="160" r="95" fill="none" stroke="#3B82F6" strokeWidth="2" />
          <circle cx="670" cy="160" r="52" fill="none" stroke="#F97316" strokeWidth="1.6" strokeDasharray="10 6" />
          <path d="M 420 260 Q 590 240 760 90" fill="none" stroke="#3B82F6" strokeWidth="3" opacity="0.65" />
          <path d="M 440 280 Q 610 250 780 120" fill="none" stroke="#F97316" strokeWidth="2.5" opacity="0.6" />
        </svg>
      )}

      {motif === 'cod' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          {/* Night-ops rangefinder reticle + horizontal NVG scanlines */}
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={i} x1="460" y1={i * 20} x2="800" y2={i * 20} stroke={accent} strokeWidth="0.6" opacity="0.28" />
          ))}
          <circle cx="660" cy="160" r="78" fill="none" stroke={accent} strokeWidth="1.5" />
          <line x1="590" y1="160" x2="730" y2="160" stroke={accent} strokeWidth="1.2" />
          <line x1="660" y1="90" x2="660" y2="230" stroke={accent} strokeWidth="1.2" />
          {[-45, -25, 25, 45].map((off) => (
            <line key={off} x1={660 + off} y1="154" x2={660 + off} y2="166" stroke={accent} strokeWidth="1.4" />
          ))}
          <path d="M 18 42 L 18 18 L 42 18" fill="none" stroke={accent} strokeWidth="1.8" />
        </svg>
      )}

      {motif === 'default' && (
        <svg className="h-full w-full" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 320" style={{ opacity: op }}>
          <polygon points="640,50 750,160 640,270 530,160" fill="none" stroke={accent} strokeWidth="1.4" />
          <polygon points="640,90 710,160 640,230 570,160" fill="none" stroke={accent} strokeWidth="1" opacity="0.6" />
        </svg>
      )}
    </div>
  )
}
