'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Grid3X3,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  MoveRight,
  RotateCcw,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

type PinKind = 'primary' | 'hot_drop' | 'rotation' | 'compound'
type ToolMode = 'pin' | 'arrow' | 'pan'

interface MapPinItem {
  id: string
  x: number // 0-100%
  y: number // 0-100%
  team: string
  kind: PinKind
  color: string
  note: string
  grid: string
}

interface RotationArrow {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  label: string
}

const PIN_KINDS: { key: PinKind; label: string; color: string }[] = [
  { key: 'primary', label: 'Primary Drop', color: '#8E5CF6' },
  { key: 'hot_drop', label: 'Hot Drop', color: '#F43F5E' },
  { key: 'compound', label: 'Compound', color: '#10B981' },
  { key: 'rotation', label: 'Rotation Point', color: '#F59E0B' },
]

const COLOR_SWATCHES = ['#8E5CF6', '#F43F5E', '#10B981', '#F59E0B', '#38BDF8', '#FFFFFF']
const TILED_MAPS = ['erangel', 'miramar', 'rondo', 'taego', 'vikendi', 'sanhok'] as const
const TILE_CDN_BASE = 'https://cdn.esportstalks.com/maps'
const MAX_TILE_ZOOM = 5 // 2^5 * 256 = 8192x8192 native 8K
const TILE_SIZE = 256
const MIN_SCALE = 1
const MAX_SCALE = 10

function resolveTiledMapSlug(mapKey: string, mapName: string): string | null {
  const hay = `${mapKey} ${mapName}`.toLowerCase()
  for (const slug of TILED_MAPS) {
    if (hay.includes(slug)) return slug
  }
  return null
}

function coordToGrid(xPct: number, yPct: number) {
  const cols = 'ABCDEFGH'
  const colIdx = Math.min(7, Math.max(0, Math.floor((xPct / 100) * 8)))
  const rowIdx = Math.min(8, Math.max(1, Math.floor((yPct / 100) * 8) + 1))
  return `${cols[colIdx]}${rowIdx}`
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

export function InteractiveDropMapClient({
  mapKey,
  mapName,
  imageUrl,
  gameName,
}: {
  mapKey: string
  mapName: string
  imageUrl: string
  gameName: string
}) {
  const storageKey = `et_dropmap_v1_${mapKey}`
  const tiledSlug = useMemo(() => resolveTiledMapSlug(mapKey, mapName), [mapKey, mapName])

  const [pins, setPins] = useState<MapPinItem[]>([])
  const [arrows, setArrows] = useState<RotationArrow[]>([])
  const [showGrid, setShowGrid] = useState(true)
  const [tool, setTool] = useState<ToolMode>('pan')
  const [pendingStart, setPendingStart] = useState<{ x: number; y: number } | null>(null)
  const [teamInput, setTeamInput] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [kind, setKind] = useState<PinKind>('primary')
  const [color, setColor] = useState('#8E5CF6')
  const [copied, setCopied] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [tilesFailed, setTilesFailed] = useState(false)

  // Pan & Zoom state (world = 0..100% square inside viewport)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [vpSize, setVpSize] = useState(720)
  const [scale, setScale] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 }) // normalized in px relative to viewport
  const dragRef = useRef<{
    active: boolean
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false })

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return
      const parsed = JSON.parse(raw) as { pins?: MapPinItem[]; arrows?: RotationArrow[] }
      if (Array.isArray(parsed.pins)) setPins(parsed.pins)
      if (Array.isArray(parsed.arrows)) setArrows(parsed.arrows)
    } catch {
      /* ignore corrupt storage */
    }
  }, [storageKey])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ pins, arrows }))
    } catch {
      /* ignore quota errors */
    }
  }, [storageKey, pins, arrows])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0) setVpSize(Math.min(rect.width, rect.height || rect.width))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fullscreen])

  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [fullscreen])

  const clampPan = useCallback(
    (nx: number, ny: number, nextScale: number) => {
      const maxOffset = Math.max(0, (vpSize * nextScale - vpSize) / 2)
      return {
        x: clamp(nx, -maxOffset, maxOffset),
        y: clamp(ny, -maxOffset, maxOffset),
      }
    },
    [vpSize]
  )

  const zoomAt = useCallback(
    (nextScaleRaw: number, focalClientX?: number, focalClientY?: number) => {
      const nextScale = clamp(nextScaleRaw, MIN_SCALE, MAX_SCALE)
      setScale((prevScale) => {
        if (Math.abs(nextScale - prevScale) < 0.001) return prevScale
        setPan((prevPan) => {
          if (nextScale <= 1.001) return { x: 0, y: 0 }
          const el = viewportRef.current
          if (!el || focalClientX == null || focalClientY == null) {
            const ratio = nextScale / prevScale
            return clampPan(prevPan.x * ratio, prevPan.y * ratio, nextScale)
          }
          const rect = el.getBoundingClientRect()
          const fx = focalClientX - (rect.left + rect.width / 2)
          const fy = focalClientY - (rect.top + rect.height / 2)
          const ratio = nextScale / prevScale
          const nx = fx - (fx - prevPan.x) * ratio
          const ny = fy - (fy - prevPan.y) * ratio
          return clampPan(nx, ny, nextScale)
        })
        return nextScale
      })
    },
    [clampPan]
  )

  // Non-passive wheel listener for smooth zoom toward cursor
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22
      zoomAt(scale * factor, e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [scale, zoomAt])

  const clientToWorldPct = (clientX: number, clientY: number) => {
    const el = viewportRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    const worldSize = rect.width * scale
    const centerX = rect.left + rect.width / 2 + pan.x
    const centerY = rect.top + rect.height / 2 + pan.y
    const left = centerX - worldSize / 2
    const top = centerY - worldSize / 2
    const x = clamp(((clientX - left) / worldSize) * 100, 0, 100)
    const y = clamp(((clientY - top) / worldSize) * 100, 0, 100)
    return { x, y }
  }

  const handlePlaceAt = (clientX: number, clientY: number) => {
    const pt = clientToWorldPct(clientX, clientY)
    if (!pt) return

    if (tool === 'arrow') {
      if (!pendingStart) {
        setPendingStart(pt)
      } else {
        setArrows((prev) => [
          ...prev,
          {
            id: `ar-${Date.now()}`,
            x1: pendingStart.x,
            y1: pendingStart.y,
            x2: pt.x,
            y2: pt.y,
            color,
            label: teamInput.trim(),
          },
        ])
        setPendingStart(null)
      }
      return
    }

    if (tool === 'pin') {
      const label = teamInput.trim() || `Team ${pins.length + 1}`
      setPins((prev) => [
        ...prev,
        {
          id: `pin-${Date.now()}`,
          x: pt.x,
          y: pt.y,
          team: label,
          kind,
          color,
          note: noteInput.trim(),
          grid: coordToGrid(pt.x, pt.y),
        },
      ])
      setNoteInput('')
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
    if (dragRef.current.moved && scale > 1.001) {
      setPan(clampPan(dragRef.current.originX + dx, dragRef.current.originY + dy, scale))
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return
    const wasMoved = dragRef.current.moved
    dragRef.current.active = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    if (!wasMoved && (tool === 'pin' || tool === 'arrow')) {
      handlePlaceAt(e.clientX, e.clientY)
    }
  }

  // Optimal zoom level for visible pixel density (razor-sharp on retina displays!)
  const useTiles = Boolean(tiledSlug) && !tilesFailed
  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
  const desiredPx = vpSize * scale * dpr
  const tileZoom = clamp(Math.ceil(Math.log2(Math.max(1, desiredPx / TILE_SIZE))), 1, MAX_TILE_ZOOM)
  const tileGrid = 1 << tileZoom

  // Only mount tiles currently intersecting the viewport (+1 tile buffer)
  const visibleTiles = useMemo(() => {
    if (!useTiles || !tiledSlug) return []
    const worldSize = vpSize * scale
    const worldLeft = vpSize / 2 + pan.x - worldSize / 2
    const worldTop = vpSize / 2 + pan.y - worldSize / 2
    const visX0 = clamp(-worldLeft / worldSize, 0, 1)
    const visY0 = clamp(-worldTop / worldSize, 0, 1)
    const visX1 = clamp((vpSize - worldLeft) / worldSize, 0, 1)
    const visY1 = clamp((vpSize - worldTop) / worldSize, 0, 1)

    const xMin = clamp(Math.floor(visX0 * tileGrid) - 1, 0, tileGrid - 1)
    const xMax = clamp(Math.ceil(visX1 * tileGrid), 0, tileGrid - 1)
    const yMin = clamp(Math.floor(visY0 * tileGrid) - 1, 0, tileGrid - 1)
    const yMax = clamp(Math.ceil(visY1 * tileGrid), 0, tileGrid - 1)

    const out: Array<{ x: number; y: number; key: string; url: string }> = []
    for (let x = xMin; x <= xMax; x++) {
      for (let y = yMin; y <= yMax; y++) {
        out.push({
          x,
          y,
          key: `${tileZoom}-${x}-${y}`,
          url: `${TILE_CDN_BASE}/${tiledSlug}/${tileZoom}/${x}/${y}.webp`,
        })
      }
    }
    return out
  }, [useTiles, tiledSlug, vpSize, scale, pan.x, pan.y, tileGrid, tileZoom])

  const handleCopyCallouts = async () => {
    const lines = [
      `📍 ${gameName} — ${mapName} Drop Board (${pins.length} pins, ${arrows.length} routes)`,
      ...pins.map(
        (p) =>
          `• [${p.grid}] ${p.team} (${PIN_KINDS.find((k) => k.key === p.kind)?.label ?? p.kind})${
            p.note ? ` — ${p.note}` : ''
          }`
      ),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <section
      aria-label={`${mapName} Interactive Caster Drop Board`}
      className={
        fullscreen
          ? 'fixed inset-0 z-[100] flex flex-col overflow-auto bg-[#07050E]/98 p-4 text-white backdrop-blur-xl sm:p-5'
          : 'mt-5 rounded-3xl border border-white/15 bg-[#0B0814]/85 p-4 text-white backdrop-blur-xl sm:p-5'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
              Caster Analysis Board · {gameName}
            </p>
            {useTiles && (
              <span className="rounded-md border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                8K DEEP-ZOOM · z{tileZoom}
              </span>
            )}
          </div>
          <h3 className="mt-0.5 font-heading text-lg font-extrabold text-white">
            {mapName} Interactive Drop &amp; Rotation Map
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTool('pan')
              setPendingStart(null)
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              tool === 'pan'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                : 'border-white/15 bg-white/[0.04] text-white/75 hover:text-white'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            Pan / Zoom
          </button>
          <button
            type="button"
            onClick={() => {
              setTool('pin')
              setPendingStart(null)
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              tool === 'pin'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                : 'border-white/15 bg-white/[0.04] text-white/75 hover:text-white'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Pin Team
          </button>
          <button
            type="button"
            onClick={() => {
              setTool('arrow')
              setPendingStart(null)
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              tool === 'arrow'
                ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                : 'border-white/15 bg-white/[0.04] text-white/75 hover:text-white'
            }`}
          >
            <MoveRight className="h-3.5 w-3.5" />
            {pendingStart ? 'Click End…' : 'Draw Route'}
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showGrid
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                : 'border-white/15 bg-white/[0.04] text-white/70 hover:text-white'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            8×8 Grid
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-white/80 hover:text-white"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Team Input Controls */}
      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <input
          type="text"
          value={teamInput}
          onChange={(e) => setTeamInput(e.target.value)}
          placeholder="Team name / tag (e.g. GODL, SouL)"
          className="h-10 rounded-xl border border-white/15 bg-[#120926] px-3 text-xs text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none sm:col-span-4"
        />
        <select
          value={kind}
          onChange={(e) => {
            const next = e.target.value as PinKind
            setKind(next)
            const matched = PIN_KINDS.find((k) => k.key === next)
            if (matched) setColor(matched.color)
          }}
          aria-label="Drop type"
          className="h-10 rounded-xl border border-white/15 bg-[#120926] px-3 text-xs text-white focus:border-[#8E5CF6] focus:outline-none sm:col-span-3"
        >
          {PIN_KINDS.map((k) => (
            <option key={k.key} value={k.key}>
              {k.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="Caster note (optional, e.g. early vehicle spawn)"
          className="h-10 rounded-xl border border-white/15 bg-[#120926] px-3 text-xs text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none sm:col-span-3"
        />
        <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
          {COLOR_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Color ${c}`}
              className={`h-6 w-6 rounded-full border-2 transition ${
                color === c ? 'scale-110 border-white' : 'border-transparent opacity-75'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {/* Interactive Deep-Zoom Map Canvas + Pinned Teams Panel */}
      <div
        className={`mt-4 grid grid-cols-1 gap-4 ${
          fullscreen ? 'min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_300px]' : 'lg:grid-cols-[minmax(0,1fr)_270px]'
        }`}
      >
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={(e) => zoomAt(scale < 2 ? 2.5 : scale < 5 ? 5 : 1, e.clientX, e.clientY)}
          role="application"
          aria-label={`${mapName} deep-zoom map. Scroll to zoom, drag to pan.`}
          className={`relative w-full overflow-hidden rounded-2xl border border-white/15 bg-[#090611] select-none touch-none ${
            fullscreen ? 'h-full min-h-[420px]' : 'aspect-square'
          } ${tool === 'arrow' ? 'cursor-crosshair' : tool === 'pin' ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
        >
          {/* Transformed World Layer (0..100% square) */}
          <div
            className="absolute top-1/2 left-1/2 will-change-transform"
            style={{
              width: vpSize,
              height: vpSize,
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${scale})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Base Low-Res Layer (instant paint, zero blank flash while zooming!) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={useTiles && tiledSlug ? `${TILE_CDN_BASE}/${tiledSlug}/0/0/0.webp` : imageUrl}
              alt={mapName}
              draggable={false}
              onError={() => {
                if (useTiles) setTilesFailed(true)
              }}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            {/* Crisp Active-Zoom Tile Layer (8K WebP pyramid from R2) */}
            {useTiles &&
              visibleTiles.map((t) => {
                const pct = 100 / tileGrid
                return (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={t.key}
                    src={t.url}
                    alt=""
                    draggable={false}
                    loading="eager"
                    decoding="async"
                    onError={() => {
                      /* fallback silently to base layer while uploading */
                    }}
                    className="pointer-events-none absolute"
                    style={{
                      left: `${t.x * pct}%`,
                      top: `${t.y * pct}%`,
                      width: `${pct + 0.04}%`,
                      height: `${pct + 0.04}%`,
                    }}
                  />
                )
              })}

            {/* 8x8 Callout Grid */}
            {showGrid && (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-8 grid-rows-8">
                {Array.from({ length: 64 }).map((_, i) => {
                  const col = 'ABCDEFGH'[i % 8]
                  const row = Math.floor(i / 8) + 1
                  return (
                    <div
                      key={i}
                      className="border border-white/18 p-0.5 font-mono text-[8px] font-bold text-white/45"
                    >
                      {col}
                      {row}
                    </div>
                  )
                })}
              </div>
            )}

            {/* SVG Rotation Arrows */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                {COLOR_SWATCHES.map((c) => (
                  <marker
                    key={c}
                    id={`arrow-${c.slice(1)}`}
                    markerWidth="4"
                    markerHeight="4"
                    refX="2.5"
                    refY="2"
                    orient="auto"
                  >
                    <path d="M0,0 L4,2 L0,4 Z" fill={c} />
                  </marker>
                ))}
              </defs>
              {arrows.map((ar) => (
                <line
                  key={ar.id}
                  x1={ar.x1}
                  y1={ar.y1}
                  x2={ar.x2}
                  y2={ar.y2}
                  stroke={ar.color}
                  strokeWidth={0.65 / Math.sqrt(scale)}
                  strokeDasharray={`${1.4 / Math.sqrt(scale)} ${0.9 / Math.sqrt(scale)}`}
                  markerEnd={`url(#arrow-${ar.color.slice(1)})`}
                />
              ))}
            </svg>

            {pendingStart && (
              <div
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400 shadow"
                style={{
                  left: `${pendingStart.x}%`,
                  top: `${pendingStart.y}%`,
                  transform: `translate(-50%, -50%) scale(${1 / scale})`,
                }}
              />
            )}

            {/* Pinned Teams (inverse-scaled so labels stay crisp at every zoom!) */}
            {pins.map((pin) => (
              <div
                key={pin.id}
                title={`${pin.team} (${pin.grid})${pin.note ? `: ${pin.note}` : ''}`}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute"
                style={{
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                  transform: `translate(-50%, -50%) scale(${1 / scale})`,
                }}
              >
                <div className="flex flex-col items-center">
                  <span
                    className="rounded-md border border-black/50 px-1.5 py-0.5 font-mono text-[10px] font-extrabold whitespace-nowrap text-white shadow-lg"
                    style={{ backgroundColor: pin.color }}
                  >
                    {pin.team}
                  </span>
                  <span
                    className="mt-0.5 h-2.5 w-2.5 rounded-full border-2 border-white shadow"
                    style={{ backgroundColor: pin.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Floating Zoom Controls */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute right-3 bottom-3 z-20 flex flex-col gap-1 rounded-xl border border-white/15 bg-[#0B0814]/90 p-1 shadow-xl backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => zoomAt(scale * 1.4)}
              aria-label="Zoom in"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 hover:text-white"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomAt(scale / 1.4)}
              aria-label="Zoom out"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 hover:text-white"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setScale(1)
                setPan({ x: 0, y: 0 })
              }}
              aria-label="Reset zoom"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Live Zoom Badge */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg border border-white/15 bg-[#0B0814]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-white/80 backdrop-blur-md">
            {scale.toFixed(1)}× {useTiles ? '· 8K Tiled' : ''}
            <span className="ml-2 hidden text-white/45 sm:inline">Scroll to zoom · Drag to pan</span>
          </div>
        </div>

        {/* Side Panel: Pinned Callouts */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.03] p-3.5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Pinned Teams ({pins.length})
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Undo last pin"
                  onClick={() => {
                    if (tool === 'arrow' && arrows.length > 0) {
                      setArrows((prev) => prev.slice(0, -1))
                    } else if (pins.length > 0) {
                      setPins((prev) => prev.slice(0, -1))
                    }
                  }}
                  className="rounded-md border border-white/10 p-1 text-white/60 hover:text-white"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Clear all"
                  onClick={() => {
                    setPins([])
                    setArrows([])
                    setPendingStart(null)
                  }}
                  className="rounded-md border border-white/10 p-1 text-rose-300/75 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {pins.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/12 p-4 text-center text-xs text-white/50">
                  Switch to <strong className="text-white/80">Pin Team</strong> and click anywhere on {mapName}. Saved automatically in your browser.
                </p>
              ) : (
                pins.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0814]/80 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="truncate font-bold text-white">{p.team}</span>
                        <span className="font-mono text-[10px] text-[#C4A8FF]">{p.grid}</span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-white/55">
                        {PIN_KINDS.find((k) => k.key === p.kind)?.label ?? p.kind}
                        {p.note ? ` · ${p.note}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPins((prev) => prev.filter((x) => x.id !== p.id))}
                      aria-label={`Remove ${p.team}`}
                      className="text-white/35 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={pins.length === 0 && arrows.length === 0}
            onClick={handleCopyCallouts}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5B2FA3] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2] disabled:opacity-40"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Callouts Copied!' : 'Copy Callouts Summary'}
          </button>
        </aside>
      </div>
    </section>
  )
}
