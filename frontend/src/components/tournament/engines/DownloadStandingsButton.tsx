'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import type { BrStandingRow } from '@esportstalks/backend'

export function DownloadStandingsButton({
  gameSlug,
  standings,
  stageName,
}: {
  gameSlug: string
  standings: BrStandingRow[]
  stageName?: string | null
}) {
  const [exporting, setExporting] = useState(false)
  const [format, setFormat] = useState<'jpg' | 'png'>('jpg')

  const handleDownload = async () => {
    if (exporting || standings.length === 0) return
    setExporting(true)
    try {
      const W = 1080
      const H = 1350 // Instagram 4:5 portrait broadcast ratio
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, W, H)
      bg.addColorStop(0, '#090612')
      bg.addColorStop(0.5, '#130B29')
      bg.addColorStop(1, '#080510')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Subtle purple glow orb
      const glow = ctx.createRadialGradient(W * 0.85, H * 0.08, 40, W * 0.85, H * 0.08, 460)
      glow.addColorStop(0, 'rgba(142, 92, 246, 0.35)')
      glow.addColorStop(1, 'rgba(142, 92, 246, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)

      // Top Brand Accent Bar
      const accent = ctx.createLinearGradient(0, 0, W, 0)
      accent.addColorStop(0, '#6B2CD9')
      accent.addColorStop(0.5, '#A855F7')
      accent.addColorStop(1, '#F59E0B')
      ctx.fillStyle = accent
      ctx.fillRect(0, 0, W, 8)

      // Header
      ctx.fillStyle = '#C4A8FF'
      ctx.font = 'bold 20px monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`ESPORTSTALKS  ·  ${gameSlug.toUpperCase()}`, 52, 62)

      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 50px sans-serif'
      ctx.fillText('OVERALL STANDINGS', 52, 118)

      if (stageName) {
        ctx.fillStyle = '#FCD34D'
        ctx.font = 'bold 22px monospace'
        ctx.fillText(stageName.toUpperCase(), 52, 152)
      }

      // Column headers
      const tableTop = 192
      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      ctx.beginPath()
      ctx.roundRect(44, tableTop, W - 88, 42, 10)
      ctx.fill()

      ctx.fillStyle = 'rgba(255,255,255,0.62)'
      ctx.font = 'bold 17px monospace'
      ctx.textAlign = 'left'
      ctx.fillText('#', 68, tableTop + 27)
      ctx.fillText('TEAM', 132, tableTop + 27)
      ctx.textAlign = 'right'
      ctx.fillText('WWCD', 685, tableTop + 27)
      ctx.fillText('MAT', 765, tableTop + 27)
      ctx.fillText('RANK', 845, tableTop + 27)
      ctx.fillText('KILLS', 930, tableTop + 27)
      ctx.fillStyle = '#FCD34D'
      ctx.fillText('TOTAL', 1014, tableTop + 27)

      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => resolve(img)
          img.onerror = () => resolve(null)
          img.src = src
        })

      const rows = standings.slice(0, 16)
      const rowH = Math.min(60, Math.floor((H - tableTop - 150) / Math.max(1, rows.length)))
      const startY = tableTop + 52

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]
        const y = startY + i * rowH

        // Row background (gold/silver/bronze podium glow!)
        ctx.beginPath()
        ctx.roundRect(44, y + 3, W - 88, rowH - 6, 10)
        if (r.rank === 1) {
          const g = ctx.createLinearGradient(44, y, W - 44, y)
          g.addColorStop(0, 'rgba(245, 158, 11, 0.36)')
          g.addColorStop(0.65, 'rgba(245, 158, 11, 0.10)')
          g.addColorStop(1, 'rgba(255,255,255,0.03)')
          ctx.fillStyle = g
        } else if (r.rank === 2) {
          const g = ctx.createLinearGradient(44, y, W - 44, y)
          g.addColorStop(0, 'rgba(203, 213, 225, 0.25)')
          g.addColorStop(1, 'rgba(255,255,255,0.03)')
          ctx.fillStyle = g
        } else if (r.rank === 3) {
          const g = ctx.createLinearGradient(44, y, W - 44, y)
          g.addColorStop(0, 'rgba(249, 115, 22, 0.26)')
          g.addColorStop(1, 'rgba(255,255,255,0.03)')
          ctx.fillStyle = g
        } else {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)'
        }
        ctx.fill()

        const cy = y + rowH / 2

        // Rank
        ctx.textAlign = 'left'
        ctx.font = 'bold 22px monospace'
        ctx.fillStyle =
          r.rank === 1
            ? '#FCD34D'
            : r.rank === 2
              ? '#E2E8F0'
              : r.rank === 3
                ? '#FDBA74'
                : 'rgba(255,255,255,0.65)'
        ctx.fillText(`#${r.rank}`, 62, cy + 7)

        // Logo (proxied same-origin for zero CORS taint)
        if (r.teamLogoUrl) {
          const proxied = r.teamLogoUrl.startsWith('https://cdn.esportstalks.com')
            ? `/api/map-tile?url=${encodeURIComponent(r.teamLogoUrl)}`
            : r.teamLogoUrl
          const img = await loadImg(proxied)
          if (img) {
            ctx.save()
            ctx.beginPath()
            ctx.roundRect(126, cy - 18, 36, 36, 7)
            ctx.fillStyle = 'rgba(18, 9, 38, 0.9)'
            ctx.fill()
            ctx.clip()
            ctx.drawImage(img, 128, cy - 16, 32, 32)
            ctx.restore()
          }
        }

        // Team name
        ctx.textAlign = 'left'
        ctx.fillStyle = '#FFFFFF'
        ctx.font = 'bold 22px sans-serif'
        ctx.fillText(r.teamName.slice(0, 22), 176, cy + 8)

        // Stats
        ctx.textAlign = 'right'
        ctx.font = 'bold 21px monospace'
        ctx.fillStyle = '#FCD34D'
        ctx.fillText(r.wwcd > 0 ? String(r.wwcd) : '—', 685, cy + 7)
        ctx.fillStyle = 'rgba(255,255,255,0.72)'
        ctx.fillText(String(r.matchesPlayed), 765, cy + 7)
        ctx.fillStyle = 'rgba(255,255,255,0.82)'
        ctx.fillText(String(r.placementPoints), 845, cy + 7)
        ctx.fillStyle = '#FFFFFF'
        ctx.fillText(String(r.rawElims ?? r.elimPoints), 930, cy + 7)
        ctx.font = '900 25px monospace'
        ctx.fillStyle = r.rank === 1 ? '#FCD34D' : '#C4A8FF'
        ctx.fillText(String(r.totalPoints), 1014, cy + 8)
      }

      // Footer
      ctx.fillStyle = 'rgba(11, 8, 20, 0.95)'
      ctx.fillRect(0, H - 78, W, 78)
      ctx.fillStyle = '#C4A8FF'
      ctx.font = 'bold 22px monospace'
      ctx.textAlign = 'left'
      ctx.fillText('ESPORTSTALKS.COM', 52, H - 30)
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.font = 'bold 17px monospace'
      ctx.textAlign = 'right'
      ctx.fillText('LIVE SCORES  ·  ROSTERS  ·  8K MAPS', W - 52, H - 32)

      const mime = format === 'png' ? 'image/png' : 'image/jpeg'
      const safeStage = (stageName || 'overall').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      const link = document.createElement('a')
      link.download = `et-${gameSlug}-${safeStage}-standings.${format}`
      link.href = canvas.toDataURL(mime, format === 'jpg' ? 0.93 : undefined)
      link.click()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-emerald-400/40 bg-emerald-500/15">
      <select
        value={format}
        onChange={(e) => setFormat(e.target.value as 'jpg' | 'png')}
        aria-label="Standings export format"
        className="h-8 border-r border-emerald-400/30 bg-transparent px-1.5 font-mono text-[10px] font-bold text-emerald-100 uppercase focus:outline-none [&>option]:bg-[#120926] [&>option]:text-white"
      >
        <option value="jpg">JPG</option>
        <option value="png">PNG</option>
      </select>
      <button
        type="button"
        disabled={exporting || standings.length === 0}
        onClick={handleDownload}
        title="Download customized EsportsTalks 1080×1350 standings graphic"
        className="inline-flex h-8 items-center gap-1.5 px-2.5 font-mono text-[10px] font-extrabold tracking-wider text-emerald-100 uppercase transition hover:bg-emerald-500/25 disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5" />
        <span>{exporting ? 'Saving…' : 'Standings Card'}</span>
      </button>
    </div>
  )
}
