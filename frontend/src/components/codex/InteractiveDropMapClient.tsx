'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
  Check,
  Copy,
  Grid3X3,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  MoveRight,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

type PinKind = 'primary' | 'hot_drop' | 'rotation' | 'compound'
type ToolMode = 'pin' | 'arrow' | 'pan'

export interface DropMapTeamOption {
  id: string
  name: string
  tag: string
  logoUrl?: string | null
}

interface MapPinItem {
  id: string
  x: number // 0-100%
  y: number // 0-100%
  team: string
  logoUrl?: string | null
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
  availableTeams = [],
}: {
  mapKey: string
  mapName: string
  imageUrl: string
  gameName: string
  availableTeams?: DropMapTeamOption[]
}) {
  const storageKey = `et_dropmap_v1_${mapKey}`
  const tiledSlug = useMemo(() => resolveTiledMapSlug(mapKey, mapName), [mapKey, mapName])

  const [mounted, setMounted] = useState(false)
  const [pins, setPins] = useState<MapPinItem[]>([])
  const [arrows, setArrows] = useState<RotationArrow[]>([])
  const [showGrid, setShowGrid] = useState(true)
  const [tool, setTool] = useState<ToolMode>('pan')
  const [pendingStart, setPendingStart] = useState<{ x: number; y: number } | null>(null)

  const [teamInput, setTeamInput] = useState('')
  const [selectedTeam, setSelectedTeam] = useState<DropMapTeamOption | null>(null)
  const [teamMenuOpen, setTeamMenuOpen] = useState(false)
  const [noteInput, setNoteInput] = useState('')
  const [kind, setKind] = useState<PinKind>('primary')
  const [color, setColor] = useState('#8E5CF6')
  const [copied, setCopied] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [tilesFailed, setTilesFailed] = useState(false)

  const teamPickerRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [vpSize, setVpSize] = useState(720)
  const [scale, setScale] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragRef = useRef<{
    active: boolean
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false })

  useEffect(() => setMounted(true), [])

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

  // Close team dropdown on outside click
  useEffect(() => {
    if (!teamMenuOpen) return
    const onDown = (e: MouseEvent) => {
      if (teamPickerRef.current && !teamPickerRef.current.contains(e.target as Node)) {
        setTeamMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [teamMenuOpen])

  // Lock page scroll & handle Escape cleanly in fullscreen
  useEffect(() => {
    if (!fullscreen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [fullscreen])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setVpSize(Math.min(rect.width, rect.height))
      }
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fullscreen, mounted])

  const filteredTeams = useMemo(() => {
    const q = teamInput.trim().toLowerCase()
    if (!q) return availableTeams.slice(0, 12)
    return availableTeams
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.tag.toLowerCase().includes(q)
      )
      .slice(0, 12)
  }, [availableTeams, teamInput])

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
  }, [scale, zoomAt, fullscreen, mounted])

  const clientToWorldPct = (clientX: number, clientY: number) => {
    const el = viewportRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    const worldSize = vpSize * scale
    const centerX = rect.left + rect.width / 2 + pan.x
    const centerY = rect.top + rect.height / 2 + pan.y
    const left = centerX - worldSize / 2
    const top = centerY - worldSize / 2
    return {
      x: clamp(((clientX - left) / worldSize) * 100, 0, 100),
      y: clamp(((clientY - top) / worldSize) * 100, 0, 100),
    }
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
            label: selectedTeam?.tag || teamInput.trim(),
          },
        ])
        setPendingStart(null)
      }
      return
    }

    if (tool === 'pin') {
      const matched =
        selectedTeam && selectedTeam.name.toLowerCase() === teamInput.trim().toLowerCase()
          ? selectedTeam
          : selectedTeam && selectedTeam.tag.toLowerCase() === teamInput.trim().toLowerCase()
            ? selectedTeam
            : availableTeams.find(
                (t) =>
                  t.name.toLowerCase() === teamInput.trim().toLowerCase() ||
                  t.tag.toLowerCase() === teamInput.trim().toLowerCase()
              ) ?? null

      const label = matched?.tag || teamInput.trim() || `Team ${pins.length + 1}`
      setPins((prev) => [
        ...prev,
        {
          id: `pin-${Date.now()}`,
          x: pt.x,
          y: pt.y,
          team: label,
          logoUrl: matched?.logoUrl ?? null,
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

  const useTiles = Boolean(tiledSlug) && !tilesFailed
  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
  const desiredPx = vpSize * scale * dpr
  const tileZoom = clamp(Math.ceil(Math.log2(Math.max(1, desiredPx / TILE_SIZE))), 1, MAX_TILE_ZOOM)
  const tileGrid = 1 << tileZoom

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

  const board = (
    <section
      aria-label={`${mapName} Interactive Caster Drop Board`}
      className={
        fullscreen
          ? 'fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#07050E] p-3 text-white sm:p-4'
          : 'mt-5 rounded-3xl border border-white/15 bg-[#0B0814]/85 p-4 text-white backdrop-blur-xl sm:p-5'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          {fullscreen && (
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-100 transition hover:bg-rose-500/35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit Fullscreen
            </button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
                Caster Board · {gameName}
              </p>
              {useTiles && (
                <span className="rounded-md border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200">
                  8K DEEP-ZOOM · z{tileZoom}
                </span>
              )}
            </div>
            <h3 className="font-heading text-base font-extrabold text-white sm:text-lg">
              {mapName} Drop &amp; Rotation Map
            </h3>
          </div>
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/[0.08] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{fullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Team Search (with Logos!) & Input Controls */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <div ref={teamPickerRef} className="relative sm:col-span-4">
          <div className="relative flex items-center">
            {selectedTeam?.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={selectedTeam.logoUrl}
                alt=""
                className="pointer-events-none absolute left-2.5 h-5 w-5 rounded bg-white/95 object-contain p-0.5"
              />
            ) : (
              <Search
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/45"
                aria-hidden="true"
              />
            )}
            <input
              type="text"
              value={teamInput}
              onFocus={() => availableTeams.length > 0 && setTeamMenuOpen(true)}
              onChange={(e) => {
                setTeamInput(e.target.value)
                setSelectedTeam(null)
                if (availableTeams.length > 0) setTeamMenuOpen(true)
              }}
              placeholder={
                availableTeams.length > 0
                  ? `Search ${gameName} team or type custom…`
                  : 'Team name / tag (e.g. GODL, SouL)'
              }
              className="h-10 w-full rounded-xl border border-white/15 bg-[#120926] pr-8 pl-9 text-xs text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
            />
            {teamInput && (
              <button
                type="button"
                onClick={() => {
                  setTeamInput('')
                  setSelectedTeam(null)
                }}
                aria-label="Clear team"
                className="absolute right-2.5 text-white/45 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {teamMenuOpen && availableTeams.length > 0 && (
            <div className="absolute right-0 left-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-white/15 bg-[#100A1F]/98 p-1 shadow-2xl backdrop-blur-xl">
              {filteredTeams.length === 0 ? (
                <div className="px-3 py-2.5 text-[11px] text-white/60">
                  No matching {gameName} team. Pinning <strong className="text-white">&ldquo;{teamInput}&rdquo;</strong> as a custom tag.
                </div>
              ) : (
                filteredTeams.map((tm) => (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => {
                      setSelectedTeam(tm)
                      setTeamInput(tm.name)
                      setTeamMenuOpen(false)
                      setTool('pin')
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-white/85 transition hover:bg-[#5B2FA3]/40 hover:text-white"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded bg-white/95 p-0.5">
                        {tm.logoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={tm.logoUrl} alt="" className="h-full w-full object-contain" />
                        ) : (
                          <span className="font-mono text-[8px] font-extrabold text-[#190D33]">
                            {tm.tag.slice(0, 3)}
                          </span>
                        )}
                      </span>
                      <span className="truncate font-semibold">{tm.name}</span>
                    </span>
                    <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C4A8FF]">
                      {tm.tag}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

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
          placeholder="Caster note (optional)"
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
        className={`mt-3 grid grid-cols-1 gap-3 ${
          fullscreen ? 'min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_280px]' : 'lg:grid-cols-[minmax(0,1fr)_270px]'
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
            fullscreen ? 'h-full min-h-[300px]' : 'aspect-square'
          } ${tool === 'arrow' ? 'cursor-crosshair' : tool === 'pin' ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
        >
          {/* Transformed World Layer */}
          <div
            className="absolute top-1/2 left-1/2 will-change-transform"
            style={{
              width: vpSize,
              height: vpSize,
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${scale})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Base Low-Res Layer */}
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

            {/* Crisp Active-Zoom Tile Layer */}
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
                      /* fallback silently to base layer */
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
                className="pointer-events-none absolute h-3 w-3 rounded-full border-2 border-white bg-amber-400 shadow"
                style={{
                  left: `${pendingStart.x}%`,
                  top: `${pendingStart.y}%`,
                  transform: `translate(-50%, -50%) scale(${1 / scale})`,
                }}
              />
            )}

            {/* Pinned Teams — Real Team Logo Badge when matched, or crisp custom tag pill! */}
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
                {pin.logoUrl ? (
                  <div className="flex flex-col items-center">
                    <div
                      className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 bg-[#0B0814]/95 p-1 shadow-xl"
                      style={{ borderColor: pin.color }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pin.logoUrl}
                        alt={pin.team}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span
                      className="mt-0.5 rounded px-1 py-px font-mono text-[8px] font-extrabold whitespace-nowrap text-white shadow"
                      style={{ backgroundColor: pin.color }}
                    >
                      {pin.team}
                    </span>
                  </div>
                ) : (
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
                )}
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
            <span className="ml-2 hidden text-white/45 sm:inline">Scroll to zoom · Drag to pan · Esc to exit</span>
          </div>
        </div>

        {/* Side Panel: Pinned Callouts */}
        <aside className="flex min-h-0 flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.03] p-3.5">
          <div className="flex min-h-0 flex-1 flex-col space-y-2.5">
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

            <div className={`space-y-2 overflow-y-auto pr-1 ${fullscreen ? 'flex-1' : 'max-h-[340px]'}`}>
              {pins.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/12 p-4 text-center text-xs text-white/50">
                  Search a <strong className="text-white/80">{gameName}</strong> team above or type a custom tag, select <strong className="text-white/80">Pin Team</strong>, and click on {mapName}.
                </p>
              ) : (
                pins.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0814]/80 p-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {p.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={p.logoUrl}
                          alt=""
                          className="h-6 w-6 shrink-0 rounded-full border bg-white/95 object-contain p-0.5"
                          style={{ borderColor: p.color }}
                        />
                      ) : (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-bold text-white">{p.team}</span>
                          <span className="font-mono text-[10px] text-[#C4A8FF]">{p.grid}</span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-white/55">
                          {PIN_KINDS.find((k) => k.key === p.kind)?.label ?? p.kind}
                          {p.note ? ` · ${p.note}` : ''}
                        </p>
                      </div>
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

  if (fullscreen && mounted) {
    return createPortal(board, document.body)
  }
  return board
}
