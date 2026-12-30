'use client'

import { useEffect, useState } from 'react'
import {
  Check,
  Copy,
  Grid3X3,
  MapPin,
  MoveRight,
  Trash2,
  Undo2,
} from 'lucide-react'

type PinKind = 'primary' | 'hot_drop' | 'rotation' | 'compound'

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

function coordToGrid(xPct: number, yPct: number) {
  const cols = 'ABCDEFGH'
  const colIdx = Math.min(7, Math.max(0, Math.floor((xPct / 100) * 8)))
  const rowIdx = Math.min(8, Math.max(1, Math.floor((yPct / 100) * 8) + 1))
  return `${cols[colIdx]}${rowIdx}`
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
  const [pins, setPins] = useState<MapPinItem[]>([])
  const [arrows, setArrows] = useState<RotationArrow[]>([])
  const [showGrid, setShowGrid] = useState(true)
  const [tool, setTool] = useState<'pin' | 'arrow'>('pin')
  const [pendingStart, setPendingStart] = useState<{ x: number; y: number } | null>(null)
  const [teamInput, setTeamInput] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [kind, setKind] = useState<PinKind>('primary')
  const [color, setColor] = useState('#8E5CF6')
  const [copied, setCopied] = useState(false)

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

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))

    if (tool === 'arrow') {
      if (!pendingStart) {
        setPendingStart({ x, y })
      } else {
        setArrows((prev) => [
          ...prev,
          {
            id: `ar-${Date.now()}`,
            x1: pendingStart.x,
            y1: pendingStart.y,
            x2: x,
            y2: y,
            color,
            label: teamInput.trim(),
          },
        ])
        setPendingStart(null)
      }
      return
    }

    const label = teamInput.trim() || `Team ${pins.length + 1}`
    setPins((prev) => [
      ...prev,
      {
        id: `pin-${Date.now()}`,
        x,
        y,
        team: label,
        kind,
        color,
        note: noteInput.trim(),
        grid: coordToGrid(x, y),
      },
    ])
    setNoteInput('')
  }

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
      className="mt-5 rounded-3xl border border-white/15 bg-[#0B0814]/85 p-4 text-white backdrop-blur-xl sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
            Caster Analysis Board · {gameName}
          </p>
          <h3 className="mt-0.5 font-heading text-lg font-extrabold text-white">
            {mapName} Interactive Drop &amp; Rotation Map
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
            {pendingStart ? 'Click End Point…' : 'Draw Route'}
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

      {/* Interactive Map Canvas + Pinned Teams Panel */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div
          onClick={handleMapClick}
          role="button"
          tabIndex={0}
          aria-label="Click on map to pin team drop or draw route"
          className={`relative aspect-square w-full overflow-hidden rounded-2xl border border-white/15 bg-[#090611] select-none ${
            tool === 'arrow' ? 'cursor-crosshair' : 'cursor-pointer'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={mapName}
            draggable={false}
            className="h-full w-full object-cover"
          />

          {/* 8x8 Callout Grid */}
          {showGrid && (
            <div className="pointer-events-none absolute inset-0 grid grid-cols-8 grid-rows-8">
              {Array.from({ length: 64 }).map((_, i) => {
                const col = 'ABCDEFGH'[i % 8]
                const row = Math.floor(i / 8) + 1
                return (
                  <div
                    key={i}
                    className="border border-white/15 p-0.5 font-mono text-[8px] font-bold text-white/40"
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
                strokeWidth="0.7"
                strokeDasharray="1.6 1"
                markerEnd={`url(#arrow-${ar.color.slice(1)})`}
              />
            ))}
          </svg>

          {pendingStart && (
            <div
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400 shadow"
              style={{ left: `${pendingStart.x}%`, top: `${pendingStart.y}%` }}
            />
          )}

          {/* Pinned Teams */}
          {pins.map((pin) => (
            <div
              key={pin.id}
              title={`${pin.team} (${pin.grid})${pin.note ? `: ${pin.note}` : ''}`}
              onClick={(e) => e.stopPropagation()}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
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
                  Click anywhere on {mapName} to pin a team drop spot. Saved automatically in your browser.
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
