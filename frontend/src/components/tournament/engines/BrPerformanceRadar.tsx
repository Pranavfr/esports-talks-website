'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Crown } from 'lucide-react'
import { Media } from '@/components/ui/Media'
import { playerProfileHref } from '@/lib/player-profile'
import type { TournamentPlayerStatItem } from './BattleRoyaleEngine'

const ACCENT_BORDERS = [
  'border-t-amber-400',
  'border-t-emerald-400',
  'border-t-[#C4B5FD]',
  'border-t-rose-400',
] as const

const ACCENT_TEXT = [
  'text-amber-300',
  'text-emerald-400',
  'text-[#C4B5FD]',
  'text-rose-400',
] as const

const STROKE_COLORS = ['#FBBF24', '#34D399', '#C4B5FD', '#FB7185'] as const
const FILL_COLORS = [
  'rgba(251,191,36,0.22)',
  'rgba(52,211,153,0.22)',
  'rgba(196,181,253,0.22)',
  'rgba(251,113,133,0.22)',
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
  const accentBorder = ACCENT_BORDERS[idx] ?? ACCENT_BORDERS[0]
  const accentText = ACCENT_TEXT[idx] ?? ACCENT_TEXT[0]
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
  const cy = 104
  const maxR = 64
  const avgPerMatch =
    player.matchesPlayed > 0
      ? (player.elims / player.matchesPlayed).toFixed(2)
      : '0.00'

  const axes = [
    { label: 'KILLS', val: String(player.elims), angle: 0 },
    { label: 'DMG', val: player.damage > 0 ? Math.round(player.damage).toLocaleString() : '—', angle: 72 },
    { label: 'AST', val: String(player.assists), angle: 144 },
    { label: 'MAT', val: String(player.matchesPlayed), angle: 216 },
    { label: 'MVP', val: String(player.mvps), angle: 288 },
  ]

  return (
    <aside
      aria-label="Performance Squad MVP"
      className={`overflow-hidden rounded-2xl border border-t-2 border-white/[0.08] bg-[#111115] text-white ${accentBorder}`}
    >
      {/* Header + #1-#4 Switcher */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#15151A] px-4 py-2.5">
        <div className="min-w-0">
          <p className={`flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${accentText}`}>
            <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            MVP Radar
          </p>
          <p className="mt-0.5 truncate font-mono text-[9px] text-[#9CA3AF] uppercase">
            {stageLabel || 'Event Leaders'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {top4.map((p, i) => (
            <button
              key={p.playerId}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`rounded-md border px-2 py-1 font-mono text-[10px] font-bold tabular-nums transition ${
                i === idx
                  ? 'border-white/25 bg-white text-[#07060B]'
                  : 'border-white/[0.08] bg-[#0B0B10] text-[#9CA3AF] hover:border-white/[0.2] hover:text-white'
              }`}
            >
              #{i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        {/* Player Identity — Bigger Frameless MVP Portrait */}
        <div className="flex items-end gap-3.5">
          <div className="h-28 w-24 shrink-0 overflow-hidden sm:h-32 sm:w-28">
            <Media
              src={player.playerPhotoUrl}
              alt={player.playerIgn}
              fallbackText={player.playerIgn}
              className="h-full w-full bg-transparent"
              imgClassName="h-full w-full object-cover object-top drop-shadow-[0_6px_18px_rgba(0,0,0,0.7)]"
              rounded="none"
            />
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <Link
              href={playerProfileHref(gameSlug, player.playerSlug)}
              prefetch={false}
              className="block truncate font-heading text-xl font-black uppercase tracking-tight text-white transition hover:text-[#C4B5FD]"
            >
              {player.playerIgn}
            </Link>
            <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-[#9CA3AF] uppercase">
              {player.teamTag || 'Pro Player'}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums">
              <span className={`font-bold ${accentText}`}>
                {player.elims} KILLS
              </span>
              <span className="text-white/20">·</span>
              <span className="text-[#D4D4D8]">{avgPerMatch} K/M</span>
              {player.mvps > 0 && (
                <>
                  <span className="text-white/20">·</span>
                  <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                    {player.mvps} MVP
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Pure SVG 5-Axis Radar Chart */}
        <div className="mt-3 flex justify-center rounded-xl border border-white/[0.06] bg-[#0B0B10] py-2">
          <svg
            viewBox="0 0 240 212"
            className="h-[196px] w-full max-w-[260px]"
            role="img"
            aria-label={`${player.playerIgn} performance radar`}
          >
            {[0.25, 0.5, 0.75, 1].map((ring) => (
              <polygon
                key={ring}
                points={buildPolygon(cx, cy, maxR, [ring, ring, ring, ring, ring])}
                fill="none"
                stroke="rgba(255,255,255,0.09)"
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
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="1"
                />
              )
            })}
            {/* Lobby Average (dashed) */}
            <polygon
              points={buildPolygon(cx, cy, maxR, lobbyStats.avgRatios)}
              fill="rgba(255,255,255,0.04)"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            {/* Active Player */}
            <polygon
              points={buildPolygon(cx, cy, maxR, playerRatios)}
              fill={fill}
              stroke={stroke}
              strokeWidth="2"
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
                    className="fill-white font-mono text-[11px] font-bold"
                  >
                    {ax.val}
                  </text>
                  <text
                    x={lx}
                    y={ly + 8}
                    textAnchor="middle"
                    className="fill-[#9CA3AF] font-mono text-[8px] font-bold"
                  >
                    {ax.label}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-3 flex items-center justify-center gap-5 font-mono text-[10px] text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stroke }} />
            Player
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-t border-dashed border-white/60" />
            Lobby avg
          </span>
        </div>
      </div>
    </aside>
  )
}
