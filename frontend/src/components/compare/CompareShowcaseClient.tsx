'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Award, Download, Flame, Medal, ShieldCheck, Trophy } from 'lucide-react'

function EdgeCrestIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="et-edge-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M12 2L21 9.5L17.5 21H6.5L3 9.5L12 2Z"
        fill="url(#et-edge-grad)"
        fillOpacity="0.22"
        stroke="url(#et-edge-grad)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 14L12 10.2L15.5 14M9.5 17L12 14.3L14.5 17"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
import { Media } from '@/components/ui/Media'
import { ShareButton } from '@/components/ui/ShareButton'
import { getGameCardTheme } from '@/lib/game-theme'
import { playerProfileHref } from '@/lib/player-profile'
import { tournamentProfileHref } from '@/lib/profile-hrefs'
import type { GameComparisonResult } from '@/lib/compare-metrics'
import type { ComputedHonoursScore } from '@/lib/compare-honours'

export interface ComparePlayerCardData {
  id: string
  slug: string
  ign: string
  role: string
  teamName: string | null
  orgLogoUrl?: string | null
  photoUrl: string | null
  titles: number
  podiums: number
  mvps: number
  awardsCount: number
  weighted: ComputedHonoursScore
  topEvents: Array<{
    id: string
    tournamentName: string
    tournamentSlug: string | null
    tournamentLogoUrl: string | null
    tournamentTier: string
    teamPlacement: number | null
    elims: number
  }>
  topAwards: Array<{
    title: string
    tournamentName?: string | null
    year?: string | number | null
    tournamentLogoUrl?: string | null
    tierLabel?: string
  }>
}

interface CompareShowcaseClientProps {
  gameSlug: string
  gameName: string
  gameLogoUrl?: string | null
  playerA: ComparePlayerCardData
  playerB: ComparePlayerCardData
  comparison: GameComparisonResult
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)] as const
}

function polygonPoints(cx: number, cy: number, maxR: number, ratios: number[]) {
  const step = 360 / ratios.length
  return ratios
    .map((ratio, i) => {
      const [x, y] = polar(cx, cy, maxR * Math.max(0.08, Math.min(1, ratio)), i * step)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

const ORG_BRAND_COLORS: Array<[RegExp, string]> = [
  [/godlike|gdl/i, '#F5C84B'],
  [/soul|s8ul/i, '#38BDF8'],
  [/xspark|txs/i, '#EF4444'],
  [/revenant|rnt/i, '#F43F5E'],
  [/entity/i, '#F97316'],
  [/orangutan|og/i, '#FB923C'],
  [/blind/i, '#A78BFA'],
  [/global esports|ge\b/i, '#22D3EE'],
  [/reckoning|rge/i, '#34D399'],
  [/medal/i, '#FBBF24'],
  [/liquid/i, '#3B82F6'],
  [/faze/i, '#EF4444'],
  [/fnatic/i, '#F97316'],
  [/navi|natus vincere/i, '#FACC15'],
  [/vitality/i, '#FDE047'],
  [/g2/i, '#EF4444'],
  [/sentinels/i, '#F43F5E'],
  [/paper rex|prx/i, '#EC4899'],
  [/t1\b/i, '#E11D48'],
  [/gen\.?g/i, '#EAB308'],
  [/cloud9|c9/i, '#38BDF8'],
  [/falcons/i, '#10B981'],
  [/spirit/i, '#E4E4E7'],
  [/mibr/i, '#3B82F6'],
  [/furia/i, '#A1A1AA'],
  [/heretics/i, '#F97316'],
  [/loud/i, '#22C55E'],
  [/nrg/i, '#F43F5E'],
  [/tsm/i, '#E4E4E7'],
]

const FALLBACK_PALETTE = ['#F5C84B', '#38BDF8', '#34D399', '#F43F5E', '#FB923C', '#A78BFA']

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(196,181,253,${alpha})`
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function resolvePlayerColor(orgName?: string | null, seed = '', avoid?: string): string {
  const clean = (orgName ?? '').trim()
  if (clean) {
    for (const [re, color] of ORG_BRAND_COLORS) {
      if (re.test(clean) && color !== avoid) return color
    }
  }
  let hash = 0
  const key = `${clean}-${seed}`
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  }
  for (let offset = 0; offset < FALLBACK_PALETTE.length; offset++) {
    const pick = FALLBACK_PALETTE[(hash + offset) % FALLBACK_PALETTE.length]!
    if (pick !== avoid) return pick
  }
  return '#38BDF8'
}

export function CompareShowcaseClient({
  gameSlug,
  gameName,
  gameLogoUrl,
  playerA,
  playerB,
  comparison,
}: CompareShowcaseClientProps) {
  const theme = getGameCardTheme(gameSlug)
  const colorA = resolvePlayerColor(playerA.teamName, playerA.ign)
  const colorB = resolvePlayerColor(playerB.teamName, playerB.ign, colorA)
  const [downloading, setDownloading] = useState(false)

  function downloadComparisonPoster() {
    if (downloading) return
    setDownloading(true)
    try {
      const W = 1200
      const H = 720
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Matte obsidian canvas
      ctx.fillStyle = '#09090E'
      ctx.fillRect(0, 0, W, H)

      // Dual org-color radial corner glows
      const gA = ctx.createRadialGradient(220, 170, 20, 220, 170, 420)
      gA.addColorStop(0, hexToRgba(colorA, 0.28))
      gA.addColorStop(1, 'rgba(9,9,14,0)')
      ctx.fillStyle = gA
      ctx.fillRect(0, 0, W, H)

      const gB = ctx.createRadialGradient(W - 220, 170, 20, W - 220, 170, 420)
      gB.addColorStop(0, hexToRgba(colorB, 0.28))
      gB.addColorStop(1, 'rgba(9,9,14,0)')
      ctx.fillStyle = gB
      ctx.fillRect(0, 0, W, H)

      // Header bar
      ctx.fillStyle = 'rgba(0,0,0,0.45)'
      ctx.fillRect(0, 0, W, 56)
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      ctx.fillRect(0, 56, W, 1)

      ctx.font = 'bold 14px monospace'
      ctx.fillStyle = theme.accentHex
      ctx.textAlign = 'left'
      ctx.fillText(`${gameName.toUpperCase()}  ·  HEAD-TO-HEAD COMPARISON`, 40, 34)
      ctx.fillStyle = '#FFFFFF'
      ctx.textAlign = 'right'
      ctx.font = '900 16px sans-serif'
      ctx.fillText('ESPORTSTALKS', W - 40, 34)

      // Player A & B names + orgs
      ctx.textAlign = 'left'
      ctx.fillStyle = colorA
      ctx.font = 'bold 13px monospace'
      ctx.fillText((playerA.role || 'PRO PLAYER').toUpperCase(), 48, 118)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 44px sans-serif'
      ctx.fillText(playerA.ign.toUpperCase().slice(0, 16), 48, 164)
      ctx.fillStyle = '#A1A1AA'
      ctx.font = 'bold 14px monospace'
      ctx.fillText((playerA.teamName || 'FREE AGENT').toUpperCase(), 48, 190)

      ctx.textAlign = 'right'
      ctx.fillStyle = colorB
      ctx.font = 'bold 13px monospace'
      ctx.fillText((playerB.role || 'PRO PLAYER').toUpperCase(), W - 48, 118)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 44px sans-serif'
      ctx.fillText(playerB.ign.toUpperCase().slice(0, 16), W - 48, 164)
      ctx.fillStyle = '#A1A1AA'
      ctx.font = 'bold 14px monospace'
      ctx.fillText((playerB.teamName || 'FREE AGENT').toUpperCase(), W - 48, 190)

      // Center VS + Stats Won Score
      ctx.textAlign = 'center'
      ctx.fillStyle = '#15151E'
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(W / 2 - 44, 102, 88, 64, 14)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 26px sans-serif'
      ctx.fillText('VS', W / 2, 143)

      ctx.fillStyle = '#D4D4D8'
      ctx.font = '900 20px monospace'
      ctx.fillText(`${winsA}  –  ${winsB}`, W / 2, 196)
      ctx.fillStyle = '#71717A'
      ctx.font = 'bold 10px monospace'
      ctx.fillText('STATS WON', W / 2, 212)

      // Honours summary row
      const drawTile = (x: number, y: number, w: number, label: string, val: string, valColor: string) => {
        ctx.fillStyle = 'rgba(255,255,255,0.04)'
        ctx.strokeStyle = 'rgba(255,255,255,0.1)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(x, y, w, 54, 10)
        ctx.fill()
        ctx.stroke()
        ctx.textAlign = 'center'
        ctx.fillStyle = valColor
        ctx.font = '900 20px monospace'
        ctx.fillText(val, x + w / 2, y + 28)
        ctx.fillStyle = '#9CA3AF'
        ctx.font = 'bold 10px monospace'
        ctx.fillText(label, x + w / 2, y + 44)
      }

      drawTile(48, 216, 88, 'TITLES', String(playerA.titles), '#FDE68A')
      drawTile(146, 216, 88, 'TOP 3', String(playerA.podiums), '#FFFFFF')
      drawTile(244, 216, 88, 'AWARDS', String(playerA.awardsCount), colorA)
      drawTile(342, 216, 118, 'HONOURS PTS', String(playerA.weighted.totalScore), '#F5C84B')

      drawTile(W - 460, 216, 118, 'HONOURS PTS', String(playerB.weighted.totalScore), '#F5C84B')
      drawTile(W - 332, 216, 88, 'AWARDS', String(playerB.awardsCount), colorB)
      drawTile(W - 234, 216, 88, 'TOP 3', String(playerB.podiums), '#FFFFFF')
      drawTile(W - 136, 216, 88, 'TITLES', String(playerB.titles), '#FDE68A')

      // Overall power share meter
      const barY = 296
      const barW = W - 96
      ctx.textAlign = 'left'
      ctx.fillStyle = colorA
      ctx.font = 'bold 11px monospace'
      ctx.fillText(`${playerA.ign.toUpperCase()} · ${shareA}%`, 48, barY - 8)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#71717A'
      ctx.fillText('OVERALL POWER SHARE', W / 2, barY - 8)
      ctx.textAlign = 'right'
      ctx.fillStyle = colorB
      ctx.fillText(`${shareB}% · ${playerB.ign.toUpperCase()}`, W - 48, barY - 8)

      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fillRect(48, barY, barW, 12)
      ctx.fillStyle = colorA
      ctx.fillRect(48, barY, Math.round((barW * shareA) / 100), 12)
      ctx.fillStyle = colorB
      ctx.fillRect(48 + Math.round((barW * shareA) / 100), barY, barW - Math.round((barW * shareA) / 100), 12)

      // Stat bars
      const rows = comparison.rows.slice(0, 7)
      let rowY = 342
      const halfW = (W - 116) / 2
      for (const r of rows) {
        const mx = Math.max(1, r.valA, r.valB)
        const pA = r.hasData
          ? r.higherIsBetter
            ? Math.max(0.06, r.valA / mx)
            : r.valA > 0
              ? Math.max(0.12, Math.min(r.valA || mx, r.valB || mx) / r.valA)
              : 0
          : 0
        const pB = r.hasData
          ? r.higherIsBetter
            ? Math.max(0.06, r.valB / mx)
            : r.valB > 0
              ? Math.max(0.12, Math.min(r.valA || mx, r.valB || mx) / r.valB)
              : 0
          : 0

        ctx.textAlign = 'left'
        ctx.fillStyle = r.winner === 'a' ? colorA : '#A1A1AA'
        ctx.font = r.winner === 'a' ? '900 16px monospace' : '600 15px monospace'
        ctx.fillText(r.displayA, 48, rowY)

        ctx.textAlign = 'center'
        ctx.fillStyle = '#D4D4D8'
        ctx.font = 'bold 12px monospace'
        ctx.fillText(r.label.toUpperCase(), W / 2, rowY)

        ctx.textAlign = 'right'
        ctx.fillStyle = r.winner === 'b' ? colorB : '#A1A1AA'
        ctx.font = r.winner === 'b' ? '900 16px monospace' : '600 15px monospace'
        ctx.fillText(r.displayB, W - 48, rowY)

        const bY = rowY + 8
        ctx.fillStyle = 'rgba(255,255,255,0.07)'
        ctx.fillRect(48, bY, halfW, 8)
        ctx.fillRect(48 + halfW + 20, bY, halfW, 8)

        ctx.fillStyle = r.winner === 'a' ? colorA : hexToRgba(colorA, 0.35)
        const fA = Math.round(halfW * pA)
        ctx.fillRect(48 + halfW - fA, bY, fA, 8)

        ctx.fillStyle = r.winner === 'b' ? colorB : hexToRgba(colorB, 0.35)
        ctx.fillRect(48 + halfW + 20, bY, Math.round(halfW * pB), 8)

        rowY += 46
      }

      // Footer
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fillRect(0, H - 44, W, 1)
      ctx.textAlign = 'left'
      ctx.fillStyle = '#71717A'
      ctx.font = 'bold 11px monospace'
      ctx.fillText('VERIFIED ESPORTSTALKS DATABASE  ·  TIER-WEIGHTED HONOURS (S=3x  A=2x  B=1x)', 40, H - 18)
      ctx.textAlign = 'right'
      ctx.fillStyle = '#A1A1AA'
      ctx.fillText(`esportstalks.com/${gameSlug}/compare`, W - 40, H - 18)

      const link = document.createElement('a')
      link.download = `${gameSlug}-${playerA.slug}-vs-${playerB.slug}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } finally {
      setDownloading(false)
    }
  }

  const totalScore =
    comparison.scoreA + comparison.scoreB > 0
      ? comparison.scoreA + comparison.scoreB
      : 1
  const shareA = Math.round((comparison.scoreA / totalScore) * 100)
  const shareB = 100 - shareA

  const winsA = comparison.rows.filter((r) => r.winner === 'a').length
  const winsB = comparison.rows.filter((r) => r.winner === 'b').length

  // Build radar axes from up to 6 key rows
  const radarRows = comparison.rows.slice(0, 6)
  const radarA: number[] = []
  const radarB: number[] = []
  for (const r of radarRows) {
    const mx = Math.max(1, r.valA, r.valB)
    if (!r.hasData) {
      radarA.push(0.12)
      radarB.push(0.12)
    } else if (r.higherIsBetter) {
      radarA.push(r.valA / mx)
      radarB.push(r.valB / mx)
    } else {
      const best = Math.min(r.valA || mx, r.valB || mx)
      radarA.push(r.valA > 0 ? best / r.valA : 0.1)
      radarB.push(r.valB > 0 ? best / r.valB : 0.1)
    }
  }

  // Real Tier-Weighted Honours Algorithm (S=3x, A=2x, B=1x, C=0.5x; Titles heavily prioritized)
  const trophyScoreA = playerA.weighted.totalScore
  const trophyScoreB = playerB.weighted.totalScore
  const trophyLeader =
    trophyScoreA === trophyScoreB ? 'Even' : trophyScoreA > trophyScoreB ? playerA.ign : playerB.ign

  const winnerHonoursSide: 'a' | 'b' | 'tie' =
    trophyScoreA === trophyScoreB ? 'tie' : trophyScoreA > trophyScoreB ? 'a' : 'b'
  const awardsWinnerSide: 'a' | 'b' | 'tie' =
    playerA.awardsCount === playerB.awardsCount
      ? 'tie'
      : playerA.awardsCount > playerB.awardsCount
        ? 'a'
        : 'b'
  const titlesWinnerSide: 'a' | 'b' | 'tie' =
    playerA.titles === playerB.titles
      ? 'tie'
      : playerA.titles > playerB.titles
        ? 'a'
        : 'b'

  const cx = 160
  const cy = 140
  const maxR = 92
  const canDrawRadar = radarRows.length >= 3

  return (
    <div className="space-y-6">
      {/* ================================================================= */}
      {/* SCREENSHOT-READY BROADCAST VERSUS POSTER                          */}
      {/* ================================================================= */}
      <article
        aria-label={`${playerA.ign} vs ${playerB.ign} broadcast poster`}
        className={`relative overflow-hidden rounded-3xl border border-t-2 border-white/[0.12] bg-[#09090E] text-white shadow-[0_30px_80px_-24px_rgba(0,0,0,0.85)] ${theme.topRailClass}`}
      >
        {/* Ambient Dual-Color Broadcast Arena Lighting */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.backdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 55% 65% at 15% 30%, ${hexToRgba(colorA, 0.24)}, transparent 70%), radial-gradient(ellipse 55% 65% at 85% 30%, ${hexToRgba(colorB, 0.24)}, transparent 70%), linear-gradient(180deg, rgba(9,9,14,0.45) 0%, rgba(9,9,14,0.92) 72%, #09090E 100%)`,
          }}
        />
        {/* Subtle Tactical Dot Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Branded Poster Top Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-black/40 px-5 py-3 backdrop-blur-sm sm:px-7">
          <div className="flex items-center gap-2.5">
            {gameLogoUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={gameLogoUrl}
                alt={gameName}
                className="h-5 w-5 object-contain"
              />
            )}
            <span className={`font-mono text-[10px] font-black tracking-[0.2em] uppercase ${theme.textClass}`}>
              {gameName} · Head-to-Head Comparison
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-white/[0.1] bg-white/[0.05] px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.16em] text-zinc-300 uppercase">
              {comparison.genre.replace('_', ' ')}
            </span>
            <span className="font-heading text-xs font-black tracking-tight text-white/80 uppercase">
              EsportsTalks
            </span>
          </div>
        </div>

        {/* DRAMATIC VERSUS STAGE */}
        <div className="relative z-10 grid grid-cols-1 items-stretch md:grid-cols-[1fr_auto_1fr]">
          {/* PLAYER A SIDE (Violet Corner) */}
          <div className="relative flex min-h-[240px] flex-col justify-end overflow-hidden sm:min-h-[290px]">
            <Link
              href={playerProfileHref(gameSlug, playerA.slug)}
              className="group relative flex h-full w-full items-end gap-4 p-5 sm:p-7"
            >
              {/* Huge Frameless Left Portrait (Directly on Stage Background) */}
              <div className="relative h-52 w-36 shrink-0 overflow-hidden sm:h-64 sm:w-48">
                <Media
                  src={playerA.photoUrl}
                  alt={playerA.ign}
                  fallbackText={playerA.ign}
                  className="h-full w-full bg-transparent"
                  imgClassName="h-full w-full object-cover object-top drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition duration-500 group-hover:scale-105"
                  rounded="none"
                />
              </div>

              <div className="min-w-0 flex-1 pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorA }} aria-hidden="true" />
                  <span className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase" style={{ color: colorA }}>
                    {playerA.role || 'Pro Player'}
                  </span>
                  {comparison.overallWinner === 'a' && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-0.5 font-mono text-[9px] font-black text-amber-200 uppercase shadow-[0_0_16px_rgba(245,158,11,0.2)]">
                      <EdgeCrestIcon className="h-3.5 w-3.5" />
                      Edge
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 truncate font-heading text-3xl font-black leading-none tracking-tight text-white uppercase group-hover:text-[#DDD6FE] sm:text-4xl lg:text-5xl">
                  {playerA.ign}
                </h2>
                <div className="mt-2.5 flex items-center gap-2.5">
                  {playerA.orgLogoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={playerA.orgLogoUrl}
                      alt=""
                      className="h-7 w-7 shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] sm:h-8 sm:w-8"
                    />
                  )}
                  <span className="truncate font-mono text-xs font-bold text-zinc-200 uppercase">
                    {playerA.teamName ?? 'Free Agent'}
                  </span>
                </div>

                {/* Bigger Honours Tiles (Titles prioritized) */}
                <div className="mt-4 grid max-w-[300px] grid-cols-3 gap-2 font-mono">
                  <div className="rounded-xl border border-amber-400/25 bg-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-lg font-black text-amber-300 tabular-nums sm:text-xl">{playerA.titles}</p>
                    <p className="text-[9px] font-bold tracking-wider text-zinc-300 uppercase">Titles</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-lg font-black text-white tabular-nums sm:text-xl">{playerA.podiums}</p>
                    <p className="text-[9px] font-bold tracking-wider text-zinc-300 uppercase">Top 3</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-lg font-black text-[#C4B5FD] tabular-nums sm:text-xl">{playerA.awardsCount}</p>
                    <p className="text-[9px] font-bold tracking-wider text-zinc-300 uppercase">Awards</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>

          {/* CENTER VS CLASH EMBLEM */}
          <div className="relative flex flex-row items-center justify-center gap-4 px-4 py-3 md:flex-col md:py-6">
            <div aria-hidden="true" className="hidden h-full w-px bg-gradient-to-b from-transparent via-white/20 to-transparent md:block" />
            <div className="flex shrink-0 flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white/20 bg-gradient-to-br from-[#C4B5FD]/25 via-[#0F0E16] to-sky-400/25 shadow-[0_0_32px_rgba(196,181,253,0.22)]">
                <span className="font-heading text-xl font-black tracking-wider text-white uppercase">
                  VS
                </span>
              </div>
              <div className="rounded-xl border border-white/[0.14] bg-black/75 px-3.5 py-1.5 font-mono text-lg font-black tabular-nums shadow-lg sm:text-xl">
                <span className={winsA > winsB ? 'text-[#C4B5FD]' : 'text-zinc-400'}>{winsA}</span>
                <span className="mx-2 text-zinc-500">–</span>
                <span className={winsB > winsA ? 'text-sky-300' : 'text-zinc-400'}>{winsB}</span>
              </div>
              <span className="font-mono text-[8px] font-bold tracking-[0.18em] text-zinc-500 uppercase">
                Stats Won
              </span>
            </div>
            <div aria-hidden="true" className="hidden h-full w-px bg-gradient-to-b from-transparent via-white/20 to-transparent md:block" />
          </div>

          {/* PLAYER B SIDE (Sky Corner) */}
          <div className="relative flex min-h-[240px] flex-col justify-end overflow-hidden sm:min-h-[290px]">
            <Link
              href={playerProfileHref(gameSlug, playerB.slug)}
              className="group relative flex h-full w-full flex-row-reverse items-end gap-4 p-5 text-right sm:p-7"
            >
              {/* Huge Frameless Right Portrait (Directly on Stage Background) */}
              <div className="relative h-52 w-36 shrink-0 overflow-hidden sm:h-64 sm:w-48">
                <Media
                  src={playerB.photoUrl}
                  alt={playerB.ign}
                  fallbackText={playerB.ign}
                  className="h-full w-full bg-transparent"
                  imgClassName="h-full w-full object-cover object-top drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition duration-500 group-hover:scale-105"
                  rounded="none"
                />
              </div>

              <div className="min-w-0 flex-1 pb-2">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {comparison.overallWinner === 'b' && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-0.5 font-mono text-[9px] font-black text-amber-200 uppercase shadow-[0_0_16px_rgba(245,158,11,0.2)]">
                      <EdgeCrestIcon className="h-3.5 w-3.5" />
                      Edge
                    </span>
                  )}
                  <span className="font-mono text-[10px] font-bold tracking-[0.18em] uppercase" style={{ color: colorB }}>
                    {playerB.role || 'Pro Player'}
                  </span>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorB }} aria-hidden="true" />
                </div>
                <h2 className="mt-1.5 truncate font-heading text-3xl font-black leading-none tracking-tight text-white uppercase group-hover:text-sky-200 sm:text-4xl lg:text-5xl">
                  {playerB.ign}
                </h2>
                <div className="mt-2.5 flex items-center justify-end gap-2.5">
                  <span className="truncate font-mono text-xs font-bold text-zinc-200 uppercase">
                    {playerB.teamName ?? 'Free Agent'}
                  </span>
                  {playerB.orgLogoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={playerB.orgLogoUrl}
                      alt=""
                      className="h-7 w-7 shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] sm:h-8 sm:w-8"
                    />
                  )}
                </div>

                {/* Bigger Honours Tiles (Titles prioritized) */}
                <div className="mt-4 ml-auto grid max-w-[300px] grid-cols-3 gap-2 font-mono">
                  <div className="rounded-xl border border-amber-400/25 bg-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-lg font-black text-amber-300 tabular-nums sm:text-xl">{playerB.titles}</p>
                    <p className="text-[9px] font-bold tracking-wider text-zinc-300 uppercase">Titles</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-lg font-black text-white tabular-nums sm:text-xl">{playerB.podiums}</p>
                    <p className="text-[9px] font-bold tracking-wider text-zinc-300 uppercase">Top 3</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-lg font-black text-sky-300 tabular-nums sm:text-xl">{playerB.awardsCount}</p>
                    <p className="text-[9px] font-bold tracking-wider text-zinc-300 uppercase">Awards</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* OVERALL DOMINANCE METER */}
        <div className="relative z-10 border-t border-white/[0.08] bg-black/45 px-5 py-3.5 sm:px-7">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tabular-nums">
            <span className="text-[#C4B5FD]">{playerA.ign} · {shareA}%</span>
            <span className="text-zinc-400">Overall Power Share</span>
            <span className="text-sky-300">{shareB}% · {playerB.ign}</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full transition-all duration-700"
              style={{ width: `${shareA}%`, backgroundColor: colorA }}
            />
            <div
              className="h-full transition-all duration-700"
              style={{ width: `${shareB}%`, backgroundColor: colorB }}
            />
          </div>
        </div>

        {/* IN-DEPTH VISUAL CORE: RADAR OVERLAY + STAT BARS */}
        <div className="relative z-10 grid grid-cols-1 gap-6 border-t border-white/[0.08] p-5 sm:p-7 lg:grid-cols-12">
          {/* Dual-Player Overlaid Radar Chart */}
          {canDrawRadar && (
            <div className="flex flex-col items-center justify-between rounded-2xl border border-white/[0.08] bg-black/40 p-4 lg:col-span-5">
              <div className="flex w-full items-center justify-between">
                <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-zinc-400 uppercase">
                  Tactical Fingerprint
                </p>
                <div className="flex items-center gap-3 font-mono text-[9px] font-bold uppercase">
                  <span className="flex items-center gap-1 text-[#C4B5FD]">
                    <span className="h-2 w-2 rounded-full bg-[#C4B5FD]" />
                    {playerA.ign}
                  </span>
                  <span className="flex items-center gap-1 text-sky-300">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    {playerB.ign}
                  </span>
                </div>
              </div>

              <svg
                viewBox="0 0 320 280"
                className="my-2 h-auto w-full max-w-[320px]"
                role="img"
                aria-label={`Radar chart comparing ${playerA.ign} and ${playerB.ign}`}
              >
                {/* Concentric Grid Rings */}
                {[0.25, 0.5, 0.75, 1].map((scale) => (
                  <polygon
                    key={scale}
                    points={polygonPoints(cx, cy, maxR * scale, radarRows.map(() => 1))}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                  />
                ))}
                {/* Axis Spokes & Labels */}
                {radarRows.map((row, idx) => {
                  const angle = (360 / radarRows.length) * idx
                  const [ax, ay] = polar(cx, cy, maxR, angle)
                  const [lx, ly] = polar(cx, cy, maxR + 24, angle)
                  return (
                    <g key={row.key}>
                      <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#A1A1AA"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="700"
                      >
                        {row.label.length > 14 ? row.label.slice(0, 12) : row.label}
                      </text>
                    </g>
                  )
                })}
                {/* Player A Polygon (Dynamic Org Color) */}
                <polygon
                  points={polygonPoints(cx, cy, maxR, radarA)}
                  fill={hexToRgba(colorA, 0.25)}
                  stroke={colorA}
                  strokeWidth="2"
                />
                {/* Player B Polygon (Dynamic Org Color) */}
                <polygon
                  points={polygonPoints(cx, cy, maxR, radarB)}
                  fill={hexToRgba(colorB, 0.22)}
                  stroke={colorB}
                  strokeWidth="2"
                />
              </svg>

              {/* Quick Verdict Strip with Winner Accent Glow */}
              <div className="grid w-full grid-cols-2 gap-2 border-t border-white/[0.08] pt-3">
                <div
                  className={`rounded-xl border px-3 py-2.5 text-center ${
                    comparison.overallWinner === 'a'
                      ? 'border-[#C4B5FD]/45 bg-[#C4B5FD]/[0.1]'
                      : comparison.overallWinner === 'b'
                        ? 'border-sky-400/45 bg-sky-400/[0.1]'
                        : 'border-white/[0.08] bg-white/[0.03]'
                  }`}
                >
                  <p className="font-mono text-[8px] font-bold tracking-wider text-zinc-300 uppercase">
                    Tactical Stat Leader
                  </p>
                  <p className="mt-1 flex items-center justify-center gap-1 truncate font-heading text-xs font-black text-white uppercase">
                    {comparison.overallWinner !== 'tie' && <EdgeCrestIcon className="h-3.5 w-3.5 shrink-0" />}
                    <span>
                      {comparison.overallWinner === 'a'
                        ? playerA.ign
                        : comparison.overallWinner === 'b'
                          ? playerB.ign
                          : 'Even'}
                    </span>
                  </p>
                </div>
                <div
                  className={`rounded-xl border px-3 py-2.5 text-center ${
                    winnerHonoursSide === 'a'
                      ? 'border-[#C4B5FD]/45 bg-[#C4B5FD]/[0.1]'
                      : winnerHonoursSide === 'b'
                        ? 'border-sky-400/45 bg-sky-400/[0.1]'
                        : 'border-white/[0.08] bg-white/[0.03]'
                  }`}
                >
                  <p className="font-mono text-[8px] font-bold tracking-wider text-zinc-300 uppercase">
                    Honours Leader
                  </p>
                  <p className="mt-1 flex items-center justify-center gap-1 truncate font-heading text-xs font-black text-amber-200 uppercase">
                    {winnerHonoursSide !== 'tie' && <EdgeCrestIcon className="h-3.5 w-3.5 shrink-0" />}
                    <span>{trophyLeader}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Opposing Head-to-Head Stat Bars */}
          <div className={`flex flex-col justify-center space-y-4 ${canDrawRadar ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
            {comparison.rows.map((row) => {
              const aBetter = row.winner === 'a'
              const bBetter = row.winner === 'b'
              const maxVal = Math.max(1, row.valA, row.valB)
              const pctA = row.hasData
                ? row.higherIsBetter
                  ? Math.max(6, Math.round((row.valA / maxVal) * 100))
                  : row.valA > 0
                    ? Math.max(12, Math.round((Math.min(row.valA || maxVal, row.valB || maxVal) / row.valA) * 100))
                    : 0
                : 0
              const pctB = row.hasData
                ? row.higherIsBetter
                  ? Math.max(6, Math.round((row.valB / maxVal) * 100))
                  : row.valB > 0
                    ? Math.max(12, Math.round((Math.min(row.valA || maxVal, row.valB || maxVal) / row.valB) * 100))
                    : 0
                : 0

              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <span
                      className={`font-mono text-sm tabular-nums sm:text-base ${
                        aBetter ? 'font-black text-[#C4B5FD]' : 'font-semibold text-zinc-400'
                      }`}
                    >
                      {row.displayA}
                    </span>
                    <span className="text-center font-mono text-[10px] font-bold tracking-[0.12em] text-zinc-300 uppercase">
                      {row.label}
                    </span>
                    <span
                      className={`text-right font-mono text-sm tabular-nums sm:text-base ${
                        bBetter ? 'font-black text-sky-300' : 'font-semibold text-zinc-400'
                      }`}
                    >
                      {row.displayB}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="flex h-2.5 justify-end overflow-hidden rounded-l-full bg-white/[0.06]">
                      <div
                        className={`h-full rounded-l-full transition-all duration-500 ${
                          aBetter ? 'bg-[#C4B5FD]' : 'bg-[#C4B5FD]/30'
                        }`}
                        style={{ width: `${pctA}%` }}
                      />
                    </div>
                    <div className="flex h-2.5 justify-start overflow-hidden rounded-r-full bg-white/[0.06]">
                      <div
                        className={`h-full rounded-r-full transition-all duration-500 ${
                          bBetter ? 'bg-sky-400' : 'bg-sky-400/30'
                        }`}
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Shareable Poster Footer Strip */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] bg-black/50 px-5 py-2.5 font-mono text-[10px] text-zinc-400 sm:px-7">
          <span className="flex items-center gap-1.5">
            <Flame className="h-3 w-3 text-amber-300" aria-hidden="true" />
            Verified EsportsTalks Database · Screenshot Ready
          </span>
          <span className="text-zinc-500 uppercase">esportstalks.com/{gameSlug}/compare</span>
        </div>
      </article>

      {/* ================================================================= */}
      {/* FULL TOURNAMENT & INDIVIDUAL ACHIEVEMENTS BREAKDOWN               */}
      {/* ================================================================= */}
      <section aria-label="Tournament achievements comparison" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[
          {
            side: 'a' as const,
            player: playerA,
            other: playerB,
            accent: 'text-[#C4B5FD]',
            border: 'border-t-[#C4B5FD]/65',
            winBorder: 'border-[#C4B5FD]/55 shadow-[0_0_32px_-12px_rgba(196,181,253,0.45)] bg-gradient-to-b from-[#C4B5FD]/[0.07] to-[#101014]',
          },
          {
            side: 'b' as const,
            player: playerB,
            other: playerA,
            accent: 'text-sky-300',
            border: 'border-t-sky-400/65',
            winBorder: 'border-sky-400/55 shadow-[0_0_32px_-12px_rgba(56,189,248,0.45)] bg-gradient-to-b from-sky-400/[0.07] to-[#101014]',
          },
        ].map(({ side, player, other, accent, border, winBorder }) => {
          const isHonoursWinner = winnerHonoursSide === side
          const isAwardsWinner = awardsWinnerSide === side
          const isTitlesWinner = titlesWinnerSide === side
          return (
          <div
            key={`honours-${player.id}`}
            className={`overflow-hidden rounded-2xl border border-t-2 p-5 transition ${
              isHonoursWinner ? winBorder : `border-white/[0.09] bg-[#101014]`
            } ${border}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3.5">
              <div>
                <p className={`flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.16em] uppercase ${accent}`}>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Tournament &amp; Individual Honours
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-black text-white uppercase">
                    {player.ign}
                  </h3>
                  <span className="rounded-md border border-white/[0.1] bg-[#16161D] px-2 py-0.5 font-mono text-[10px] font-black text-zinc-200 tabular-nums">
                    {player.weighted.totalScore.toLocaleString()} PTS
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
                <span
                  className={`rounded-md border px-2 py-1 ${
                    isTitlesWinner
                      ? 'border-amber-400/50 bg-amber-400/20 text-amber-200'
                      : 'border-white/[0.09] bg-[#16161D] text-zinc-400'
                  }`}
                >
                  {player.titles} vs {other.titles} #1
                </span>
                <span
                  className={`rounded-md border px-2 py-1 ${
                    isAwardsWinner
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/[0.09] bg-[#16161D] text-zinc-400'
                  }`}
                >
                  {player.awardsCount} vs {other.awardsCount} Awards
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Top Divisional Tournament Finishes
              </p>
              {player.topEvents.length === 0 ? (
                <p className="text-xs text-[#71717A]">No tournament placements logged yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {player.topEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0B0B0F] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 min-w-[28px] shrink-0 items-center justify-center rounded font-mono text-[10px] font-black tabular-nums ${
                            ev.teamPlacement === 1
                              ? 'bg-amber-300 text-[#07060B]'
                              : ev.teamPlacement === 2
                                ? 'bg-zinc-200 text-[#07060B]'
                                : ev.teamPlacement === 3
                                  ? 'bg-orange-400 text-[#07060B]'
                                  : 'bg-[#16161D] text-zinc-400'
                          }`}
                        >
                          #{ev.teamPlacement}
                        </span>
                        {ev.tournamentLogoUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={ev.tournamentLogoUrl}
                            alt=""
                            className="h-5 w-5 shrink-0 object-contain"
                          />
                        )}
                        {ev.tournamentSlug ? (
                          <Link
                            href={tournamentProfileHref(gameSlug, ev.tournamentSlug)}
                            className="truncate text-xs font-bold text-white hover:underline"
                          >
                            {ev.tournamentName}
                          </Link>
                        ) : (
                          <span className="truncate text-xs font-bold text-white">
                            {ev.tournamentName}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[10px] font-bold text-emerald-400 tabular-nums">
                        {ev.elims > 0 ? `${ev.elims} K` : ev.tournamentTier}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2 border-t border-white/[0.07] pt-4">
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
                <Award className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Individual Awards &amp; Achievements
              </p>
              {player.topAwards.length === 0 ? (
                <p className="text-xs text-[#71717A]">No individual awards logged yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {player.topAwards.map((ach, idx) => (
                    <div
                      key={`${ach.title}-${idx}`}
                      className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#0B0B0F] p-2.5"
                    >
                      {ach.tournamentLogoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={ach.tournamentLogoUrl}
                          alt=""
                          className="h-7 w-7 shrink-0 object-contain"
                        />
                      ) : (
                        <Medal className="h-5 w-5 shrink-0 text-amber-300/80" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-heading text-xs font-black text-white uppercase">
                          {ach.title}
                        </p>
                        <p className="truncate font-mono text-[9px] text-[#9CA3AF]">
                          {[ach.tierLabel, ach.tournamentName, ach.year].filter(Boolean).join(' · ') || 'Award'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          )
        })}
      </section>

      {/* ================================================================= */}
      {/* METHODOLOGY: HOW PLAYERS ARE COMPARED                             */}
      {/* ================================================================= */}
      <section
        aria-label="How players are compared"
        className="rounded-2xl border border-white/[0.08] bg-[#0D0D12] p-5 text-white sm:p-6"
      >
        <div className="border-b border-white/[0.07] pb-3.5">
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9CA3AF] uppercase">
            Transparent Algorithm
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-black text-white uppercase sm:text-xl">
            How Players Are Compared
          </h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#9CA3AF]">
            Raw counts alone can mislead — winning an international S-Tier championship is weighted far higher than a minor event. Every comparison combines <span className="font-semibold text-white">game-specific in-game stats</span> with a <span className="font-semibold text-white">tier-weighted Honours Score</span> where titles carry the highest priority.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/[0.07] bg-[#13131A] p-4">
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4B5FD] uppercase">
              1. Tournament Tier Multipliers
            </p>
            <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-zinc-300">
              <li className="flex justify-between"><span>S-Tier / Global / Major</span><strong className="text-amber-300">3.0×</strong></li>
              <li className="flex justify-between"><span>A-Tier / Official League</span><strong className="text-white">2.0×</strong></li>
              <li className="flex justify-between"><span>B-Tier / Invitational</span><strong className="text-zinc-200">1.0×</strong></li>
              <li className="flex justify-between"><span>C-Tier / Qualifier</span><strong className="text-zinc-400">0.5×</strong></li>
            </ul>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#13131A] p-4">
            <p className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              2. Placement Base Points
            </p>
            <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-zinc-300">
              <li className="flex justify-between"><span>1st Place (Title)</span><strong className="text-amber-300">100 pts × tier</strong></li>
              <li className="flex justify-between"><span>2nd Place</span><strong className="text-zinc-200">45 pts × tier</strong></li>
              <li className="flex justify-between"><span>3rd Place</span><strong className="text-orange-300">25 pts × tier</strong></li>
              <li className="flex justify-between"><span>4th–8th Finish</span><strong className="text-zinc-400">10 pts × tier</strong></li>
            </ul>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#13131A] p-4">
            <p className="font-mono text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
              3. Individual Award Points
            </p>
            <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-zinc-300">
              <li className="flex justify-between"><span>FMVP / Tournament MVP</span><strong className="text-emerald-400">35 pts × tier</strong></li>
              <li className="flex justify-between"><span>Best Fragger / IGL / Role</span><strong className="text-white">20 pts × tier</strong></li>
              <li className="flex justify-between"><span>Other / Recognition</span><strong className="text-zinc-400">10 pts × tier</strong></li>
            </ul>
          </div>
        </div>

        {/* Live Calculation Breakdown + Bottom Share Action */}
        <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.07] pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { p: playerA, color: colorA },
              { p: playerB, color: colorB },
            ].map(({ p, color }) => (
              <div key={`calc-${p.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0B0B0F] px-4 py-3 font-mono text-[11px] tabular-nums">
                <span className="font-black uppercase" style={{ color }}>{p.ign}</span>
                <span className="text-zinc-400">
                  Placements <strong className="text-white">{p.weighted.placementScore}</strong> + Awards{' '}
                  <strong className="text-white">{p.weighted.awardScore}</strong> ={' '}
                  <strong className="text-amber-300">{p.weighted.totalScore.toLocaleString()} PTS</strong>
                </span>
              </div>
            ))}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadComparisonPoster}
              disabled={downloading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.14] bg-white px-4 font-mono text-xs font-black text-[#07060B] uppercase transition hover:bg-zinc-200 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {downloading ? 'Exporting…' : 'Download PNG'}
            </button>
            <ShareButton
              title={`${playerA.ign} vs ${playerB.ign} — ${gameName} Comparison`}
              size="md"
            />
          </div>
        </div>
      </section>
    </div>
  )
}
