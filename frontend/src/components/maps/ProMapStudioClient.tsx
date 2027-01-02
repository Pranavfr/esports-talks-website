'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ShareButton } from '@/components/ui/ShareButton'
import {
  ArrowLeft,
  Check,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderPlus,
  Grid3X3,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  MoveRight,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  RotateCcw,
  Ruler,
  Search,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

type ToolMode = 'pan' | 'pin' | 'arrow' | 'draw' | 'circle' | 'ruler'
type PinKind = 'primary' | 'hot_drop' | 'compound' | 'rotation'

export interface StudioTeamOption {
  id: string
  name: string
  tag: string
  logoUrl?: string | null
}

interface PinItem {
  id: string
  x: number
  y: number
  team: string
  logoUrl?: string | null
  kind: PinKind
  color: string
  note: string
  grid: string
}

interface ArrowItem {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  label: string
}

interface DrawStroke {
  id: string
  color: string
  points: Array<{ x: number; y: number }>
}

interface ZoneCircle {
  id: string
  cx: number
  cy: number
  r: number // % of map width
  phase: number
  color: string
}

interface BoardData {
  pins: PinItem[]
  arrows: ArrowItem[]
  strokes: DrawStroke[]
  circles: ZoneCircle[]
}

const EMPTY_BOARD: BoardData = { pins: [], arrows: [], strokes: [], circles: [] }

const MAPS: Array<{ slug: string; name: string; sizeKm: number; tag: string }> = [
  { slug: 'erangel', name: 'Erangel', sizeKm: 8, tag: '8×8 KM' },
  { slug: 'miramar', name: 'Miramar', sizeKm: 8, tag: '8×8 KM' },
  { slug: 'rondo', name: 'Rondo', sizeKm: 8, tag: '8×8 KM' },
  { slug: 'taego', name: 'Taego', sizeKm: 8, tag: '8×8 KM' },
  { slug: 'vikendi', name: 'Vikendi', sizeKm: 8, tag: '8×8 KM' },
  { slug: 'sanhok', name: 'Sanhok', sizeKm: 4, tag: '4×4 KM' },
]

const COLOR_SWATCHES = ['#8E5CF6', '#F43F5E', '#10B981', '#F59E0B', '#38BDF8', '#FFFFFF']
const PIN_KINDS: { key: PinKind; label: string; color: string }[] = [
  { key: 'primary', label: 'Primary Drop', color: '#8E5CF6' },
  { key: 'hot_drop', label: 'Hot Drop', color: '#F43F5E' },
  { key: 'compound', label: 'Compound', color: '#10B981' },
  { key: 'rotation', label: 'Rotation Point', color: '#F59E0B' },
]

const TILE_CDN_BASE = 'https://cdn.esportstalks.com/maps'
const MAX_TILE_ZOOM = 5 // 8192x8192 native 8K
const TILE_SIZE = 256
const MIN_SCALE = 1
const MAX_SCALE = 10

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

function coordToGrid(xPct: number, yPct: number) {
  const cols = 'ABCDEFGH'
  const colIdx = Math.min(7, Math.max(0, Math.floor((xPct / 100) * 8)))
  const rowIdx = Math.min(8, Math.max(1, Math.floor((yPct / 100) * 8) + 1))
  return `${cols[colIdx]}${rowIdx}`
}

function formatDistanceMeters(x1: number, y1: number, x2: number, y2: number, sizeKm: number) {
  const dx = ((x2 - x1) / 100) * sizeKm * 1000
  const dy = ((y2 - y1) / 100) * sizeKm * 1000
  return Math.round(Math.hypot(dx, dy))
}

export function ProMapStudioClient({
  gameSlug,
  gameName,
  availableTeams,
  initialMap = 'erangel',
}: {
  gameSlug: string
  gameName: string
  availableTeams: StudioTeamOption[]
  initialMap?: string
}) {
  const startSlug = MAPS.some((m) => m.slug === initialMap.toLowerCase())
    ? initialMap.toLowerCase()
    : 'erangel'

  const [mounted, setMounted] = useState(false)
  const [activeMapSlug, setActiveMapSlug] = useState(startSlug)
  const activeMap = useMemo(
    () => MAPS.find((m) => m.slug === activeMapSlug) ?? MAPS[0],
    [activeMapSlug]
  )

  // Multi-board preset names per map
  const [boardName, setBoardName] = useState('Default')
  const [boardsList, setBoardsList] = useState<string[]>(['Default'])
  const storageKey = `et_mapstudio_v1_${gameSlug}_${activeMapSlug}_${boardName}`
  const boardsIndexKey = `et_mapstudio_boards_${gameSlug}_${activeMapSlug}`

  const [board, setBoard] = useState<BoardData>(EMPTY_BOARD)
  const [history, setHistory] = useState<BoardData[]>([])

  // Tools & Layers
  const [tool, setTool] = useState<ToolMode>('pan')
  const [showGrid, setShowGrid] = useState(true)
  const [showPins, setShowPins] = useState(true)
  const [showRoutes, setShowRoutes] = useState(true)
  const [showZones, setShowZones] = useState(true)
  const [showDrawings, setShowDrawings] = useState(true)
  const [showRightPanel, setShowRightPanel] = useState(true)
  const [exportFormat, setExportFormat] = useState<'png' | 'jpg' | 'webp'>('jpg')
  const [fullscreen, setFullscreen] = useState(false)

  // Pending interactions
  const [pendingStart, setPendingStart] = useState<{ x: number; y: number } | null>(null)
  const [activeStroke, setActiveStroke] = useState<DrawStroke | null>(null)
  const [measurePts, setMeasurePts] = useState<{ a: { x: number; y: number } | null; b: { x: number; y: number } | null }>({
    a: null,
    b: null,
  })
  const [cursorPct, setCursorPct] = useState<{ x: number; y: number } | null>(null)

  // Team search & pin controls
  const [teamInput, setTeamInput] = useState('')
  const [selectedTeam, setSelectedTeam] = useState<StudioTeamOption | null>(null)
  const [teamMenuOpen, setTeamMenuOpen] = useState(false)
  const [noteInput, setNoteInput] = useState('')
  const [kind, setKind] = useState<PinKind>('primary')
  const [color, setColor] = useState('#8E5CF6')
  const [zonePhase, setZonePhase] = useState(1)
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')
  const [showNewBoard, setShowNewBoard] = useState(false)

  // Viewport pan/zoom
  const studioRef = useRef<HTMLDivElement>(null)
  const [studioHeight, setStudioHeight] = useState<number | null>(null)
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

  // Load saved boards index when switching maps
  useEffect(() => {
    try {
      const raw = localStorage.getItem(boardsIndexKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBoardsList(parsed)
          if (!parsed.includes(boardName)) setBoardName(parsed[0])
          return
        }
      }
    } catch {
      /* ignore */
    }
    setBoardsList(['Default'])
    setBoardName('Default')
  }, [boardsIndexKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load active board
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) {
        setBoard(EMPTY_BOARD)
        setHistory([])
        return
      }
      const parsed = JSON.parse(raw) as Partial<BoardData>
      setBoard({
        pins: Array.isArray(parsed.pins) ? parsed.pins : [],
        arrows: Array.isArray(parsed.arrows) ? parsed.arrows : [],
        strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
        circles: Array.isArray(parsed.circles) ? parsed.circles : [],
      })
      setHistory([])
    } catch {
      setBoard(EMPTY_BOARD)
    }
  }, [storageKey])

  // Persist active board
  useEffect(() => {
    if (!mounted) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(board))
    } catch {
      /* ignore */
    }
  }, [board, storageKey, mounted])

  const commitBoard = useCallback((updater: (prev: BoardData) => BoardData) => {
    setBoard((prev) => {
      setHistory((h) => [...h.slice(-29), prev])
      return updater(prev)
    })
  }, [])

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h
      const previous = h[h.length - 1]
      setBoard(previous)
      return h.slice(0, -1)
    })
  }, [])

  // Keyboard shortcuts for live-stream speed!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select'
      if (e.key === 'Escape') {
        if (fullscreen) setFullscreen(false)
        setPendingStart(null)
        setTeamMenuOpen(false)
        return
      }
      if (typing) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        handleUndo()
        return
      }
      switch (e.key.toLowerCase()) {
        case 'v': setTool('pan'); setPendingStart(null); break
        case 'p': setTool('pin'); setPendingStart(null); break
        case 'r': setTool('arrow'); setPendingStart(null); break
        case 'd': setTool('draw'); setPendingStart(null); break
        case 'c': setTool('circle'); setPendingStart(null); break
        case 'm': setTool('ruler'); setPendingStart(null); break
        case 'g': setShowGrid((v) => !v); break
        case 'f': setFullscreen((v) => !v); break
        default: break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen, handleUndo])

  // Lock page scroll in fullscreen
  useEffect(() => {
    if (!fullscreen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [fullscreen])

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

  // Dynamically fit the entire Map Studio into the remaining viewport height (zero scroll!)
  useEffect(() => {
    if (fullscreen) {
      setStudioHeight(null)
      return
    }
    const updateStudioHeight = () => {
      const el = studioRef.current
      if (!el || window.innerWidth < 1024) {
        setStudioHeight(null)
        return
      }
      const top = el.getBoundingClientRect().top
      const safeTop = Math.min(180, Math.max(88, top))
      const next = Math.max(520, Math.floor(window.innerHeight - safeTop - 16))
      setStudioHeight(next)
    }
    updateStudioHeight()
    window.addEventListener('resize', updateStudioHeight)
    const t = window.setTimeout(updateStudioHeight, 120)
    return () => {
      window.removeEventListener('resize', updateStudioHeight)
      window.clearTimeout(t)
    }
  }, [fullscreen, mounted, showNewBoard])

  // Resize observer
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
  }, [fullscreen, mounted, studioHeight, showRightPanel])

  const clampPan = useCallback(
    (nx: number, ny: number, nextScale: number) => {
      const maxOffset = Math.max(0, (vpSize * nextScale - vpSize) / 2)
      return { x: clamp(nx, -maxOffset, maxOffset), y: clamp(ny, -maxOffset, maxOffset) }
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
          return clampPan(fx - (fx - prevPan.x) * ratio, fy - (fy - prevPan.y) * ratio, nextScale)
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
      const factor = e.deltaY < 0 ? 1.24 : 1 / 1.24
      zoomAt(scale * factor, e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [scale, zoomAt, fullscreen, mounted])

  const clientToWorldPct = useCallback(
    (clientX: number, clientY: number) => {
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
    },
    [vpSize, scale, pan.x, pan.y]
  )

  const handlePlaceClick = (clientX: number, clientY: number) => {
    const pt = clientToWorldPct(clientX, clientY)
    if (!pt) return

    if (tool === 'pin') {
      const q = teamInput.trim().toLowerCase()
      const matched =
        selectedTeam && (selectedTeam.name.toLowerCase() === q || selectedTeam.tag.toLowerCase() === q)
          ? selectedTeam
          : availableTeams.find((t) => t.name.toLowerCase() === q || t.tag.toLowerCase() === q) ?? null
      const label = matched?.tag || teamInput.trim() || `Team ${board.pins.length + 1}`
      commitBoard((prev) => ({
        ...prev,
        pins: [
          ...prev.pins,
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
        ],
      }))
      setNoteInput('')
      return
    }

    if (tool === 'arrow') {
      if (!pendingStart) {
        setPendingStart(pt)
      } else {
        commitBoard((prev) => ({
          ...prev,
          arrows: [
            ...prev.arrows,
            {
              id: `ar-${Date.now()}`,
              x1: pendingStart.x,
              y1: pendingStart.y,
              x2: pt.x,
              y2: pt.y,
              color,
              label: selectedTeam?.tag || teamInput.trim(),
            },
          ],
        }))
        setPendingStart(null)
      }
      return
    }

    if (tool === 'circle') {
      if (!pendingStart) {
        setPendingStart(pt)
      } else {
        const radius = Math.max(1.5, Math.hypot(pt.x - pendingStart.x, pt.y - pendingStart.y))
        commitBoard((prev) => ({
          ...prev,
          circles: [
            ...prev.circles,
            {
              id: `z-${Date.now()}`,
              cx: pendingStart.x,
              cy: pendingStart.y,
              r: radius,
              phase: zonePhase,
              color: zonePhase <= 3 ? '#38BDF8' : '#FFFFFF',
            },
          ],
        }))
        setPendingStart(null)
        setZonePhase((p) => Math.min(8, p + 1))
      }
      return
    }

    if (tool === 'ruler') {
      if (!measurePts.a || measurePts.b) {
        setMeasurePts({ a: pt, b: null })
      } else {
        setMeasurePts({ a: measurePts.a, b: pt })
      }
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    if (tool === 'draw') {
      const pt = clientToWorldPct(e.clientX, e.clientY)
      if (!pt) return
      setActiveStroke({ id: `st-${Date.now()}`, color, points: [pt] })
      e.currentTarget.setPointerCapture(e.pointerId)
      return
    }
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
    const pt = clientToWorldPct(e.clientX, e.clientY)
    if (pt) setCursorPct(pt)

    if (tool === 'draw' && activeStroke && pt) {
      setActiveStroke((prev) =>
        prev ? { ...prev, points: [...prev.points, pt] } : null
      )
      return
    }

    if (!dragRef.current.active) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
    if (dragRef.current.moved && scale > 1.001) {
      setPan(clampPan(dragRef.current.originX + dx, dragRef.current.originY + dy, scale))
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tool === 'draw' && activeStroke) {
      if (activeStroke.points.length > 1) {
        const finished = activeStroke
        commitBoard((prev) => ({ ...prev, strokes: [...prev.strokes, finished] }))
      }
      setActiveStroke(null)
      try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* ignore */ }
      return
    }

    if (!dragRef.current.active) return
    const wasMoved = dragRef.current.moved
    dragRef.current.active = false
    try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* ignore */ }
    if (!wasMoved && tool !== 'pan') {
      handlePlaceClick(e.clientX, e.clientY)
    }
  }

  // Visible 8K tiles
  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
  const desiredPx = vpSize * scale * dpr
  const tileZoom = clamp(Math.ceil(Math.log2(Math.max(1, desiredPx / TILE_SIZE))), 1, MAX_TILE_ZOOM)
  const tileGrid = 1 << tileZoom

  const visibleTiles = useMemo(() => {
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
          key: `${activeMapSlug}-${tileZoom}-${x}-${y}`,
          url: `${TILE_CDN_BASE}/${activeMapSlug}/${tileZoom}/${x}/${y}.webp`,
        })
      }
    }
    return out
  }, [activeMapSlug, vpSize, scale, pan.x, pan.y, tileGrid, tileZoom])

  const filteredTeams = useMemo(() => {
    const q = teamInput.trim().toLowerCase()
    if (!q) return availableTeams.slice(0, 12)
    return availableTeams
      .filter((t) => t.name.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q))
      .slice(0, 12)
  }, [availableTeams, teamInput])

  const measuredMeters =
    measurePts.a && measurePts.b
      ? formatDistanceMeters(measurePts.a.x, measurePts.a.y, measurePts.b.x, measurePts.b.y, activeMap.sizeKm)
      : null

  const handleCreateBoard = () => {
    const clean = newBoardName.trim().slice(0, 32)
    if (!clean) return
    const next = boardsList.includes(clean) ? boardsList : [...boardsList, clean]
    setBoardsList(next)
    setBoardName(clean)
    setNewBoardName('')
    setShowNewBoard(false)
    try {
      localStorage.setItem(boardsIndexKey, JSON.stringify(next))
    } catch { /* ignore */ }
  }

  const handleExportSnapshot = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const OUT = 2048
      const FOOTER_H = 72
      const Z = 3 // 8x8 tiles of 256px = 2048x2048 crisp 2K HD!
      const GRID = 1 << Z
      const canvas = document.createElement('canvas')
      canvas.width = OUT
      canvas.height = OUT + FOOTER_H
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.fillStyle = '#07050E'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => resolve(img)
          img.onerror = () => resolve(null)
          img.src = src
        })

      // 1. Stitch 2048x2048 (z=3) map tiles via same-origin proxy (zero CORS taint!)
      const tileJobs: Array<Promise<void>> = []
      for (let x = 0; x < GRID; x++) {
        for (let y = 0; y < GRID; y++) {
          const rawUrl = `${TILE_CDN_BASE}/${activeMapSlug}/${Z}/${x}/${y}.webp`
          const proxied = `/api/map-tile?url=${encodeURIComponent(rawUrl)}`
          tileJobs.push(
            loadImg(proxied).then((img) => {
              if (img) ctx.drawImage(img, x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE + 0.5, TILE_SIZE + 0.5)
            })
          )
        }
      }
      await Promise.all(tileJobs)

      // 2. Optional 8x8 Grid
      if (showGrid) {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'
        ctx.lineWidth = 1.5
        ctx.font = 'bold 18px monospace'
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        const cols = 'ABCDEFGH'
        const cell = OUT / 8
        for (let i = 1; i < 8; i++) {
          ctx.beginPath()
          ctx.moveTo(i * cell, 0)
          ctx.lineTo(i * cell, OUT)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(0, i * cell)
          ctx.lineTo(OUT, i * cell)
          ctx.stroke()
        }
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            ctx.fillText(`${cols[c]}${r + 1}`, c * cell + 8, r * cell + 24)
          }
        }
      }

      // 3. Safe Zone Circles
      if (showZones) {
        for (const z of board.circles) {
          const cx = (z.cx / 100) * OUT
          const cy = (z.cy / 100) * OUT
          const r = (z.r / 100) * OUT
          ctx.save()
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.fillStyle = z.color === '#FFFFFF' ? 'rgba(255,255,255,0.08)' : 'rgba(56,189,248,0.08)'
          ctx.fill()
          ctx.strokeStyle = z.color
          ctx.lineWidth = 5
          if (z.phase <= 3) ctx.setLineDash([18, 10])
          ctx.stroke()
          ctx.setLineDash([])
          ctx.fillStyle = z.color
          ctx.font = 'bold 26px monospace'
          ctx.textAlign = 'center'
          ctx.fillText(`P${z.phase}`, cx, cy - r + 30)
          ctx.restore()
        }
      }

      // 4. Rotation Arrows
      if (showRoutes) {
        for (const ar of board.arrows) {
          const x1 = (ar.x1 / 100) * OUT
          const y1 = (ar.y1 / 100) * OUT
          const x2 = (ar.x2 / 100) * OUT
          const y2 = (ar.y2 / 100) * OUT
          const angle = Math.atan2(y2 - y1, x2 - x1)
          ctx.save()
          ctx.strokeStyle = ar.color
          ctx.fillStyle = ar.color
          ctx.lineWidth = 7
          ctx.setLineDash([18, 11])
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
          ctx.setLineDash([])
          const head = 24
          ctx.beginPath()
          ctx.moveTo(x2, y2)
          ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6))
          ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6))
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      }

      // 5. Freehand Chalk Strokes
      if (showDrawings) {
        for (const st of board.strokes) {
          if (st.points.length < 2) continue
          ctx.save()
          ctx.strokeStyle = st.color
          ctx.lineWidth = 7
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.beginPath()
          ctx.moveTo((st.points[0].x / 100) * OUT, (st.points[0].y / 100) * OUT)
          for (let i = 1; i < st.points.length; i++) {
            ctx.lineTo((st.points[i].x / 100) * OUT, (st.points[i].y / 100) * OUT)
          }
          ctx.stroke()
          ctx.restore()
        }
      }

      // 6. Pinned Teams (with real team logo badges!)
      if (showPins) {
        for (const pin of board.pins) {
          const px = (pin.x / 100) * OUT
          const py = (pin.y / 100) * OUT
          let drewLogo = false
          if (pin.logoUrl) {
            const logoSrc = pin.logoUrl.startsWith(`https://cdn.esportstalks.com`)
              ? `/api/map-tile?url=${encodeURIComponent(pin.logoUrl)}`
              : pin.logoUrl
            const logoImg = await loadImg(logoSrc)
            if (logoImg) {
              const rad = 32
              ctx.save()
              ctx.beginPath()
              ctx.arc(px, py, rad, 0, Math.PI * 2)
              ctx.fillStyle = 'rgba(11,8,20,0.95)'
              ctx.fill()
              ctx.lineWidth = 5
              ctx.strokeStyle = pin.color
              ctx.stroke()
              ctx.clip()
              ctx.drawImage(logoImg, px - rad + 6, py - rad + 6, (rad - 6) * 2, (rad - 6) * 2)
              ctx.restore()
              drewLogo = true
            }
          }
          ctx.save()
          ctx.font = 'bold 20px monospace'
          ctx.textAlign = 'center'
          const tw = ctx.measureText(pin.team).width
          const bx = px - tw / 2 - 10
          const by = drewLogo ? py + 38 : py - 18
          ctx.fillStyle = pin.color
          ctx.beginPath()
          ctx.roundRect(bx, by, tw + 20, 28, 6)
          ctx.fill()
          ctx.fillStyle = pin.color.toLowerCase() === '#ffffff' ? '#0B0814' : '#FFFFFF'
          ctx.fillText(pin.team, px, by + 21)
          ctx.restore()
        }
      }

      // 7. Broadcast Footer Watermark Bar
      ctx.fillStyle = '#0B0814'
      ctx.fillRect(0, OUT, OUT, FOOTER_H)
      ctx.fillStyle = '#C4A8FF'
      ctx.font = 'bold 24px monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`ESPORTSTALKS.COM  ·  ${gameName.toUpperCase()}  ·  ${activeMap.name.toUpperCase()} (${boardName})`, 32, OUT + 45)
      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.textAlign = 'right'
      ctx.font = 'bold 20px monospace'
      ctx.fillText(`${board.pins.length} PINS  ·  ${board.arrows.length} ROUTES  ·  ${board.circles.length} ZONES`, OUT - 32, OUT + 44)

      const safeBoard = boardName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board'
      const mime =
        exportFormat === 'jpg'
          ? 'image/jpeg'
          : exportFormat === 'webp'
            ? 'image/webp'
            : 'image/png'
      const quality = exportFormat === 'png' ? undefined : exportFormat === 'jpg' ? 0.92 : 0.9
      const link = document.createElement('a')
      link.download = `${gameSlug}-${activeMapSlug}-${safeBoard}-2k.${exportFormat}`
      link.href = canvas.toDataURL(mime, quality)
      link.click()
    } finally {
      setExporting(false)
    }
  }

  const handleCopyCallouts = async () => {
    const lines = [
      `📍 ${gameName} — ${activeMap.name} (${boardName})`,
      `Pins: ${board.pins.length} · Routes: ${board.arrows.length} · Zones: ${board.circles.length}`,
      ...board.pins.map(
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
    } catch { /* ignore */ }
  }

  const studioContent = (
    <div
      ref={studioRef}
      style={!fullscreen && studioHeight ? { height: `${studioHeight}px` } : undefined}
      className={
        fullscreen
          ? 'fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#07050E] p-2.5 text-white sm:p-3'
          : 'flex flex-col gap-2.5 rounded-2xl border border-white/[0.08] bg-[#111115] p-2.5 text-white shadow-2xl sm:p-3'
      }
    >
      {/* Top Bar: Map Switcher + Saved Boards + Fullscreen */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {fullscreen && (
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="mr-1 inline-flex items-center gap-1.5 rounded-xl border border-rose-400/45 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-100 hover:bg-rose-500/35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit
            </button>
          )}
          {MAPS.map((m) => (
            <button
              key={m.slug}
              type="button"
              onClick={() => {
                setActiveMapSlug(m.slug)
                setScale(1)
                setPan({ x: 0, y: 0 })
                setPendingStart(null)
                setMeasurePts({ a: null, b: null })
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                activeMapSlug === m.slug
                  ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow'
                  : 'border-white/[0.08] bg-white/[0.04] text-white/75 hover:border-white/30 hover:text-white'
              }`}
            >
              {m.name}
              <span className="ml-1.5 hidden font-mono text-[9px] text-white/55 sm:inline">
                {m.tag}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Saved Boards Picker */}
          <select
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            aria-label="Saved analysis board"
            className="h-8 rounded-lg border border-white/[0.08] bg-[#120926] px-2.5 text-xs font-semibold text-white focus:border-[#8E5CF6] focus:outline-none"
          >
            {boardsList.map((b) => (
              <option key={b} value={b}>
                Board: {b}
              </option>
            ))}
          </select>
          <button
            type="button"
            title="New saved board (e.g. Grand Finals M1)"
            onClick={() => setShowNewBoard((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.05] px-2 text-xs font-semibold text-white/80 hover:text-white"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
          <div className="inline-flex h-8 overflow-hidden rounded-lg border border-emerald-400/45 bg-emerald-500/20">
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'png' | 'jpg' | 'webp')}
              aria-label="Export image format"
              className="h-full border-r border-emerald-400/30 bg-transparent px-1.5 font-mono text-[10px] font-bold text-emerald-100 uppercase focus:outline-none [&>option]:bg-[#120926] [&>option]:text-white"
            >
              <option value="jpg">JPG</option>
              <option value="png">PNG</option>
              <option value="webp">WEBP</option>
            </select>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportSnapshot}
              title={`Download 2048×2048 ${exportFormat.toUpperCase()} snapshot (great for Instagram, X & streams)`}
              className="inline-flex h-full items-center gap-1.5 px-2.5 text-xs font-bold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? 'Saving…' : 'Download'}</span>
            </button>
          </div>
          <ShareButton title={`${gameName} Map Analysis`} size="sm" />
          <button
            type="button"
            onClick={() => setShowRightPanel((v) => !v)}
            title={showRightPanel ? 'Hide right inspector sidebar' : 'Show right inspector sidebar'}
            aria-label={showRightPanel ? 'Hide sidebar' : 'Show sidebar'}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.06] px-2.5 text-xs font-semibold text-white/85 hover:bg-white/12 hover:text-white"
          >
            {showRightPanel ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{showRightPanel ? 'Hide Panel' : 'Panel'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C4B5FD]/30 bg-[#15151A] px-2.5 text-xs font-bold text-white hover:bg-[#15151A]"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullscreen ? 'Exit' : 'Stream Fullscreen'}</span>
          </button>
        </div>
      </div>

      {showNewBoard && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#C4B5FD]/30 bg-[#120926] px-3 py-2">
          <input
            type="text"
            value={newBoardName}
            onChange={(e) => setNewBoardName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateBoard()}
            placeholder="Board name (e.g. Grand Finals M1, Scrims Day 2)"
            className="h-8 flex-1 rounded-lg border border-white/[0.08] bg-[#0B0814] px-2.5 text-xs text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCreateBoard}
            className="h-8 rounded-lg bg-[#5B2FA3] px-3 text-xs font-bold text-white hover:bg-[#6E3BC2]"
          >
            Save New Board
          </button>
        </div>
      )}

      {/* Main 3-Zone Pro Studio Layout: Left Tool Rail | Giant 8K Canvas | Optional Right Analyst Panel */}
      <div
        className={`grid min-h-0 flex-1 grid-cols-1 gap-2.5 ${
          showRightPanel
            ? 'lg:grid-cols-[54px_minmax(0,1fr)_280px] xl:grid-cols-[58px_minmax(0,1fr)_300px]'
            : 'lg:grid-cols-[54px_minmax(0,1fr)] xl:grid-cols-[58px_minmax(0,1fr)]'
        }`}
      >
        {/* Left Vertical Telestrator Tool Rail */}
        <div className="flex flex-row flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1.5 lg:flex-col lg:justify-start">
          {[
            { id: 'pan' as ToolMode, icon: Move, label: 'Pan / Zoom (V)' },
            { id: 'pin' as ToolMode, icon: MapPin, label: 'Pin Team (P)' },
            { id: 'arrow' as ToolMode, icon: MoveRight, label: 'Rotation Route (R)' },
            { id: 'draw' as ToolMode, icon: Pencil, label: 'Freehand Draw (D)' },
            { id: 'circle' as ToolMode, icon: Circle, label: 'Safe Zone Circle (C)' },
            { id: 'ruler' as ToolMode, icon: Ruler, label: 'Measure Meters (M)' },
          ].map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                title={t.label}
                aria-label={t.label}
                onClick={() => {
                  setTool(t.id)
                  setPendingStart(null)
                }}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  tool === t.id
                    ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-md'
                    : 'border-transparent text-white/70 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            )
          })}

          <div className="mx-1 h-6 w-px bg-white/12 lg:mx-0 lg:my-1 lg:h-px lg:w-7" />

          <button
            type="button"
            title="Toggle 8×8 Grid (G)"
            onClick={() => setShowGrid((v) => !v)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              showGrid
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                : 'border-transparent text-white/60 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Undo (Ctrl+Z)"
            disabled={history.length === 0}
            onClick={handleUndo}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 hover:bg-white/[0.08] hover:text-white disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Clear Current Board"
            onClick={() => {
              commitBoard(() => EMPTY_BOARD)
              setPendingStart(null)
              setMeasurePts({ a: null, b: null })
              setZonePhase(1)
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-rose-300/80 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Center: Giant 8K Deep-Zoom Map Canvas */}
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={(e) => zoomAt(scale < 2 ? 2.5 : scale < 5 ? 5 : 1, e.clientX, e.clientY)}
          role="application"
          aria-label={`${activeMap.name} 8K analyst map`}
          className={`relative w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#06040D] select-none touch-none ${
            fullscreen || studioHeight ? 'h-full min-h-[300px]' : 'aspect-square'
          } ${
            tool === 'pan'
              ? 'cursor-grab active:cursor-grabbing'
              : tool === 'pin'
                ? 'cursor-pointer'
                : 'cursor-crosshair'
          }`}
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
              src={`${TILE_CDN_BASE}/${activeMapSlug}/0/0/0.webp`}
              alt={activeMap.name}
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            {/* Razor-Sharp 8K Active-Zoom Tiles */}
            {visibleTiles.map((t) => {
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

            {/* 8x8 Grid */}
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

            {/* SVG Tactical Overlay Layer: Zones, Routes, Freehand Drawings, Ruler */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                {COLOR_SWATCHES.map((c) => (
                  <marker
                    key={c}
                    id={`st-arrow-${c.slice(1)}`}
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

              {showZones &&
                board.circles.map((z) => (
                  <g key={z.id}>
                    <circle
                      cx={z.cx}
                      cy={z.cy}
                      r={z.r}
                      fill={z.color}
                      fillOpacity={0.07}
                      stroke={z.color}
                      strokeWidth={0.45 / Math.sqrt(scale)}
                      strokeDasharray={z.phase <= 3 ? `${1.5 / Math.sqrt(scale)} ${0.8 / Math.sqrt(scale)}` : undefined}
                    />
                    <text
                      x={z.cx}
                      y={z.cy - z.r + 1.4 / Math.sqrt(scale)}
                      fill={z.color}
                      fontSize={1.7 / Math.sqrt(scale)}
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      P{z.phase}
                    </text>
                  </g>
                ))}

              {showRoutes &&
                board.arrows.map((ar) => (
                  <line
                    key={ar.id}
                    x1={ar.x1}
                    y1={ar.y1}
                    x2={ar.x2}
                    y2={ar.y2}
                    stroke={ar.color}
                    strokeWidth={0.65 / Math.sqrt(scale)}
                    strokeDasharray={`${1.4 / Math.sqrt(scale)} ${0.9 / Math.sqrt(scale)}`}
                    markerEnd={`url(#st-arrow-${ar.color.slice(1)})`}
                  />
                ))}

              {showDrawings &&
                [...board.strokes, ...(activeStroke ? [activeStroke] : [])].map((st) => (
                  <polyline
                    key={st.id}
                    fill="none"
                    stroke={st.color}
                    strokeWidth={0.65 / Math.sqrt(scale)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={st.points.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                ))}

              {measurePts.a && measurePts.b && (
                <line
                  x1={measurePts.a.x}
                  y1={measurePts.a.y}
                  x2={measurePts.b.x}
                  y2={measurePts.b.y}
                  stroke="#FDE047"
                  strokeWidth={0.55 / Math.sqrt(scale)}
                  strokeDasharray={`${1 / Math.sqrt(scale)} ${0.8 / Math.sqrt(scale)}`}
                />
              )}
            </svg>

            {pendingStart && (
              <div
                className="pointer-events-none absolute h-3.5 w-3.5 rounded-full border-2 border-white bg-amber-400 shadow"
                style={{
                  left: `${pendingStart.x}%`,
                  top: `${pendingStart.y}%`,
                  transform: `translate(-50%, -50%) scale(${1 / scale})`,
                }}
              />
            )}

            {/* Pinned Teams (real logo badges!) */}
            {showPins &&
              board.pins.map((pin) => (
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
                        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 bg-[#111115] p-1 shadow-xl"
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

          {/* Floating Tool Hint Banner */}
          {pendingStart && (
            <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-amber-400/50 bg-[#111115] px-3.5 py-1 font-mono text-[11px] font-bold text-amber-200 shadow-xl">
              {tool === 'arrow' ? 'Click destination point for route…' : `Click edge to size Safe Zone P${zonePhase}…`}
            </div>
          )}

          {/* Measured Distance Pill */}
          {measuredMeters !== null && (
            <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-xl border border-yellow-300/45 bg-[#111115] px-3 py-1.5 font-mono text-xs font-extrabold text-yellow-200 shadow-xl">
              📏 {measuredMeters.toLocaleString()}m
              <span className="ml-2 text-[10px] font-semibold text-white/60">
                ~{Math.max(1, Math.round(measuredMeters / 25))}s car · ~{Math.max(1, Math.round(measuredMeters / 6.3))}s sprint
              </span>
            </div>
          )}

          {/* Floating Live Coordinates + Zoom Pill */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111115] px-2.5 py-1 font-mono text-[10px] font-bold text-white/85">
            <span className="text-emerald-300">8K · z{tileZoom}</span>
            <span>{scale.toFixed(1)}×</span>
            {cursorPct && (
              <span className="text-[#C4A8FF]">
                {coordToGrid(cursorPct.x, cursorPct.y)} · {((cursorPct.x / 100) * activeMap.sizeKm).toFixed(1)}km,{' '}
                {((cursorPct.y / 100) * activeMap.sizeKm).toFixed(1)}km
              </span>
            )}
          </div>

          {/* Floating Zoom Controls */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute right-3 bottom-3 z-20 flex flex-col gap-1 rounded-xl border border-white/[0.08] bg-[#111115] p-1 shadow-xl"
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
        </div>

        {/* Right Analyst Inspector Panel (collapsible for clean stream broadcasts!) */}
        {showRightPanel && (
        <aside className="flex min-h-0 flex-col gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
          {/* Team Search + Pin Controls */}
          <div className="space-y-2 border-b border-white/10 pb-3">
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
              Team Pin &amp; Style
            </p>
            <div ref={teamPickerRef} className="relative">
              <div className="relative flex items-center">
                {selectedTeam?.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selectedTeam.logoUrl}
                    alt=""
                    className="pointer-events-none absolute left-2 h-5 w-5 rounded bg-transparent object-contain p-0.5"
                  />
                ) : (
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-white/45" />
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
                  placeholder={`Search ${gameName} team or custom…`}
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-[#120926] pr-7 pl-8 text-xs text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                />
                {teamInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setTeamInput('')
                      setSelectedTeam(null)
                    }}
                    className="absolute right-2 text-white/45 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {teamMenuOpen && availableTeams.length > 0 && (
                <div className="absolute right-0 left-0 z-50 mt-1 max-h-52 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#100A1F]/98 p-1 shadow-2xl">
                  {filteredTeams.length === 0 ? (
                    <p className="px-2.5 py-2 text-[11px] text-white/55">
                      No match — will pin custom tag.
                    </p>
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
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-white/85 hover:bg-[#15151A] hover:text-white"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-transparent p-0.5">
                            {tm.logoUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={tm.logoUrl} alt="" className="h-full w-full object-contain" />
                            ) : (
                              <span className="font-mono text-[8px] font-extrabold text-[#C4B5FD]">
                                {tm.tag.slice(0, 2)}
                              </span>
                            )}
                          </span>
                          <span className="truncate font-semibold">{tm.name}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-[#C4A8FF]">{tm.tag}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={kind}
                onChange={(e) => {
                  const next = e.target.value as PinKind
                  setKind(next)
                  const matched = PIN_KINDS.find((k) => k.key === next)
                  if (matched) setColor(matched.color)
                }}
                className="h-8 rounded-lg border border-white/[0.08] bg-[#120926] px-2 text-[11px] text-white focus:outline-none"
              >
                {PIN_KINDS.map((k) => (
                  <option key={k.key} value={k.key}>
                    {k.label}
                  </option>
                ))}
              </select>
              <select
                value={zonePhase}
                onChange={(e) => setZonePhase(Number(e.target.value))}
                className="h-8 rounded-lg border border-white/[0.08] bg-[#120926] px-2 text-[11px] text-white focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                  <option key={p} value={p}>
                    Zone Phase {p}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Caster note (optional)"
              className="h-8 w-full rounded-lg border border-white/[0.08] bg-[#120926] px-2.5 text-[11px] text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
            />

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    color === c ? 'scale-110 border-white' : 'border-transparent opacity-70'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Layer Visibility Toggles */}
          <div className="space-y-1.5 border-b border-white/10 pb-2.5">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
              Layers
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                { label: `Pins (${board.pins.length})`, on: showPins, toggle: () => setShowPins((v) => !v) },
                { label: `Routes (${board.arrows.length})`, on: showRoutes, toggle: () => setShowRoutes((v) => !v) },
                { label: `Zones (${board.circles.length})`, on: showZones, toggle: () => setShowZones((v) => !v) },
                { label: `Chalk (${board.strokes.length})`, on: showDrawings, toggle: () => setShowDrawings((v) => !v) },
              ].map((l) => (
                <button
                  key={l.label}
                  type="button"
                  onClick={l.toggle}
                  className={`flex items-center justify-between rounded-lg border px-2 py-1 font-semibold transition ${
                    l.on
                      ? 'border-white/20 bg-white/[0.07] text-white'
                      : 'border-white/5 bg-transparent text-white/40'
                  }`}
                >
                  <span className="truncate">{l.label}</span>
                  {l.on ? <Eye className="h-3 w-3 shrink-0" /> : <EyeOff className="h-3 w-3 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Pinned Teams List */}
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
              Callouts ({board.pins.length})
            </p>
            <div className="min-h-[100px] flex-1 space-y-1.5 overflow-y-auto pr-1">
              {board.pins.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/[0.08] p-3 text-center text-[11px] text-white/50">
                  Press <strong className="text-white/80">P</strong> to pin a team, <strong className="text-white/80">R</strong> for routes, <strong className="text-white/80">D</strong> to draw, <strong className="text-white/80">C</strong> for safe zones, <strong className="text-white/80">M</strong> to measure meters.
                </p>
              ) : (
                board.pins.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111115] px-2.5 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {p.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={p.logoUrl}
                          alt=""
                          className="h-6 w-6 shrink-0 rounded-full border bg-transparent object-contain p-0.5"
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
                          <span className="font-mono text-[9px] text-[#C4A8FF]">{p.grid}</span>
                        </div>
                        {p.note && <p className="truncate text-[10px] text-white/55">{p.note}</p>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        commitBoard((prev) => ({
                          ...prev,
                          pins: prev.pins.filter((x) => x.id !== p.id),
                        }))
                      }
                      className="text-white/35 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={board.pins.length === 0 && board.arrows.length === 0}
              onClick={handleCopyCallouts}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5B2FA3] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#6E3BC2] disabled:opacity-40"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied!' : 'Copy List'}
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportSnapshot}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-2 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/35 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Saving…' : `Save ${exportFormat.toUpperCase()}`}
            </button>
          </div>
        </aside>
        )}
      </div>
    </div>
  )

  if (fullscreen && mounted) {
    return createPortal(studioContent, document.body)
  }
  return studioContent
}
