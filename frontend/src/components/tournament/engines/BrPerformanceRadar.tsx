'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Crown } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'
import type { TournamentPlayerStatItem } from './BattleRoyaleEngine'

const CARD_THEMES = [
  'from-amber-500/25 via-[#18102D] to-[#0B0814] border-amber-400/45',
  'from-emerald-500/25 via-[#0F1E22] to-[#0B0814] border-emerald-400/45',
  'from-[#8E5CF6]/25 via-[#170F2B] to-[#0B0814] border-[#8E5CF6]/45',
  'from-rose-500/25 via-[#22101A] to-[#0B0814] border-rose-400/45',
] as const

const STROKE_COLORS = ['#FBBF24', '#34D399', '#C084FC', '#FB7185'] as const
const FILL_COLORS = [
  'rgba(251,191,36,0.28)',
  'rgba(52,211,153,0.28)',
  'rgba(192,132,252,0.28)',
  'rgba(251,113,133,0.28)',
] as const

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)] as const
}

function buildPolygon(cx: number, cy: number, maxR: number, ratios: number[]) {
  const step = 360 / ratios.length
  return ratios
    .map((ratio, i) => {
      const [x, y] = polar(cx, cy, maxR * Math.max(0.08, Math.min(1, ratio)), i * step)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function BrPerformanceRadar({
  gameSlug,
  playerStats,
  stageLabel,
}: {
  gameSlug: string
  playerStats: TournamentPlayerStatItem[]
  stageLabel?: string | null
}) {
  const top4 = useMemo(() => {
    return [...playerStats]
      .sort(
        (a, b) =>
          b.mvps - a.mvps ||
          b.elims - a.elims ||
          b.damage - a.damage
      )
      .slice(0, 4)
  }, [playerStats])

  const [activeIdx, setActiveIdx] = useState(0)

  const lobbyStats = useMemo(() => {
    const count = Math.max(1, playerStats.length)
    const maxElims = Math.max(1, ...playerStats.map((p) => p.elims))
    const maxDamage = Math.max(1, ...playerStats.map((p) => p.damage))
    const maxAssists = Math.max(1, ...playerStats.map((p) => p.assists))
    const maxMatches = Math.max(1, ...playerStats.map((p) => p.matchesPlayed))
    const maxMvps = Math.max(1, ...playerStats.map((p) => p.mvps))

    const avgElims = playerStats.reduce((s, p) => s + p.elims, 0) / count
    const avgDamage = playerStats.reduce((s, p) => s + p.damage, 0) / count
    const avgAssists = playerStats.reduce((s, p) => s + p.assists, 0) / count
    const avgMatches = playerStats.reduce((s, p) => s + p.matchesPlayed, 0) / count
    const avgMvps = playerStats.reduce((s, p) => s + p.mvps, 0) / count

    return {
      maxElims,
      maxDamage,
      maxAssists,
      maxMatches,
      maxMvps,
      avgRatios: [
        avgElims / maxElims,
        avgDamage / maxDamage,
        avgAssists / maxAssists,
        avgMatches / maxMatches,
        avgMvps / maxMvps,
      ],
    }
  }, [playerStats])

  if (top4.length === 0) return null

  const idx = Math.min(activeIdx, top4.length - 1)
  const player = top4[idx]
  const theme = CARD_THEMES[idx] ?? CARD_THEMES[0]
  const stroke = STROKE_COLORS[idx] ?? STROKE_COLORS[0]
  const fill = FILL_COLORS[idx] ?? FILL_COLORS[0]

  const playerRatios = [
    player.elims / lobbyStats.maxElims,
    player.damage / lobbyStats.maxDamage,
    player.assists / lobbyStats.maxAssists,
    player.matchesPlayed / lobbyStats.maxMatches,
    player.mvps / lobbyStats.maxMvps,
  ]

  const cx = 120
  const cy = 105
  const maxR = 64
  const avgPerMatch =
    player.matchesPlayed > 0
      ? (player.elims / player.matchesPlayed).toFixed(1)
      : '0.0'

  const axes = [
    { label: 'KILLS', val: String(player.elims), angle: 0 },
    { label: 'DMG', val: player.damage > 0 ? player.damage.toLocaleString() : '—', angle: 72 },
    { label: 'AST', val: String(player.assists), angle: 144 },
    { label: 'MAT', val: String(player.matchesPlayed), angle: 216 },
    { label: 'MVP', val: String(player.mvps), angle: 288 },
  ]

  return (
    <aside
      aria-label="Performance Squad MVP"
      className={`overflow-hidden rounded-3xl border bg-gradient-to-br p-4 text-white shadow-2xl backdrop-blur-xl sm:p-5 ${theme}`}
    >
      {/* Header + #1-#4 Switcher */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-amber-200 uppercase">
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            Performance Squad
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-white/55 uppercase">
            {stageLabel || 'Event MVP Leaders'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {top4.map((p, i) => (
            <button
              key={p.playerId}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`rounded-md px-2 py-1 font-mono text-[10px] font-extrabold transition ${
                i === idx
                  ? 'bg-white text-[#0B0814] shadow-sm'
                  : 'border border-white/15 bg-black/30 text-white/70 hover:text-white'
              }`}
            >
              #{i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Player Identity */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={playerProfileHref(gameSlug, player.playerSlug)}
            prefetch={false}
            className="block truncate font-heading text-2xl font-extrabold tracking-tight text-white transition hover:text-[#E6D6FF]"
          >
            {player.playerIgn}
          </Link>
          <p className="mt-0.5 font-mono text-xs font-bold text-white/70 uppercase">
            {player.teamTag || 'Pro Player'} · {avgPerMatch} K/M
          </p>
        </div>

        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-[#0B0814]/80 shadow-lg">
          <Media
            src={player.playerPhotoUrl}
            alt={player.playerIgn}
            fallbackText={player.playerIgn}
            className="h-full w-full"
            imgClassName="h-full w-full object-cover object-top"
            rounded="none"
          />
        </div>
      </div>

      {/* Pure SVG 5-Axis Radar Chart */}
      <div className="mt-2 flex justify-center">
        <svg
          viewBox="0 0 240 215"
          className="h-[200px] w-full max-w-[260px]"
          role="img"
          aria-label={`${player.playerIgn} performance radar`}
        >
          {[0.25, 0.5, 0.75, 1].map((ring) => (
            <polygon
              key={ring}
              points={buildPolygon(cx, cy, maxR, [ring, ring, ring, ring, ring])}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
          ))}
          {axes.map((ax) => {
            const [x, y] = polar(cx, cy, maxR, ax.angle)
            return (
              <line
                key={ax.label}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
              />
            )
          })}
          {/* Lobby Average (dashed) */}
          <polygon
            points={buildPolygon(cx, cy, maxR, lobbyStats.avgRatios)}
            fill="rgba(255,255,255,0.06)"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          {/* Active Player */}
          <polygon
            points={buildPolygon(cx, cy, maxR, playerRatios)}
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
          {/* Axis labels + values */}
          {axes.map((ax) => {
            const [lx, ly] = polar(cx, cy, maxR + 24, ax.angle)
            return (
              <g key={`lbl-${ax.label}`}>
                <text
                  x={lx}
                  y={ly - 4}
                  textAnchor="middle"
                  className="fill-white text-[11px] font-extrabold"
                >
                  {ax.val}
                </text>
                <text
                  x={lx}
                  y={ly + 8}
                  textAnchor="middle"
                  className="fill-white/55 font-mono text-[8px] font-bold"
                >
                  {ax.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 border-t border-white/10 pt-2.5 font-mono text-[10px] text-white/60">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stroke }} />
          Player
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 border-t border-dashed border-white/70" />
          Lobby avg
        </span>
      </div>
    </aside>
  )
}
