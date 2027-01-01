'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Braces,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  FileJson2,
  ImagePlus,
  Loader2,
  Send,
  Table2,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react'

type EntityType = 'org' | 'player' | 'creator' | 'team' | 'tournament'

interface PreviewRow {
  index: number
  label: string
  action: 'create' | 'update'
  existingMatch: { id: string; label: string; slug: string } | null
  warnings: string[]
  payload: Record<string, unknown>
}

interface ApplyResult {
  index: number
  label: string
  ok: boolean
  queued?: boolean
  id?: string
  error?: string
}

const ENTITY_OPTIONS: { value: EntityType; label: string; hint: string }[] = [
  { value: 'org', label: 'Organizations', hint: 'name, shortCode, HQ, founders, sponsors' },
  { value: 'player', label: 'Players', hint: 'ign, realName, gameSlug, orgName, role' },
  { value: 'creator', label: 'Creators', hint: 'name, realName, orgName, category' },
  { value: 'team', label: 'Teams', hint: 'name, tag, gameSlug, orgName, region' },
  { value: 'tournament', label: 'Tournaments', hint: 'name, gameSlug, tier, prizePool, dates' },
]

function parseDelimitedLine(line: string, delimiter: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

function convertDelimitedToJsonArray(input: string): Record<string, unknown>[] {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)
  if (lines.length < 2) {
    throw new Error('Paste a header row plus at least 1 data row (CSV or spreadsheet TSV).')
  }
  const delimiter = lines[0].includes('\t') ? '\t' : ','
  const headers = parseDelimitedLine(lines[0], delimiter).map((h) => h.trim())
  if (headers.length === 0 || headers.every((h) => !h)) {
    throw new Error('Header row is empty.')
  }
  return lines.slice(1).map((line) => {
    const values = parseDelimitedLine(line, delimiter)
    const obj: Record<string, unknown> = {}
    headers.forEach((key, idx) => {
      if (!key) return
      const val = values[idx] ?? ''
      if (val === 'true') obj[key] = true
      else if (val === 'false') obj[key] = false
      else if (val !== '' && /^-?\d+(\.\d+)?$/.test(val) && !/^0\d+/.test(val)) {
        obj[key] = Number(val)
      } else {
        obj[key] = val
      }
    })
    return obj
  })
}

export function AiImportManager({
  games,
  requiresReview,
}: {
  games: { slug: string; name: string }[]
  requiresReview: boolean
}) {
  const [entityType, setEntityType] = useState<EntityType>('org')
  const [rawJson, setRawJson] = useState('')
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [previewRows, setPreviewRows] = useState<PreviewRow[] | null>(null)
  const [applyResults, setApplyResults] = useState<ApplyResult[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedAssets, setUploadedAssets] = useState<{ name: string; url: string }[]>([])
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)
  const [autoFilledStatus, setAutoFilledStatus] = useState<{ url: string; label: string } | null>(
    null
  )

  const gameSlugsList = useMemo(
    () => games.map((g) => g.slug).join(', ') || 'bgmi, valorant, cs2, lol, dota2, free-fire',
    [games]
  )

  const displayGames = useMemo(
    () =>
      games.length > 0
        ? games
        : [
            { slug: 'bgmi', name: 'BGMI' },
            { slug: 'valorant', name: 'Valorant' },
            { slug: 'cs2', name: 'CS2' },
            { slug: 'free-fire', name: 'Free Fire' },
          ],
    [games]
  )

  const liveItemCount = useMemo(() => {
    const trimmed = rawJson
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
    if (!trimmed) return null
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) return { valid: true, count: parsed.length }
      if (parsed && typeof parsed === 'object') return { valid: true, count: 1 }
      return { valid: false, count: 0 }
    } catch {
      return { valid: false, count: 0 }
    }
  }, [rawJson])

  const promptText = useMemo(() => {
    const schemaByType: Record<EntityType, string> = {
      org: `[
  {
    "name": "Example Esports",
    "shortCode": "EXM",
    "region": "IN",
    "status": "active",
    "headquarters": "Mumbai",
    "foundedYear": 2020,
    "ceo": "Founder Name",
    "founders": ["Founder Name"],
    "sponsors": ["Sponsor A"],
    "description": "Short factual bio",
    "logoUrl": "",
    "bannerUrl": "",
    "sourceUrl": "https://liquipedia.net/..."
  }
]`,
      player: `[
  {
    "ign": "PlayerIGN",
    "realName": "Full Name",
    "gameSlug": "bgmi",
    "orgName": "GodLike Esports",
    "nationality": "IN",
    "role": "Assaulter",
    "status": "active",
    "photoUrl": "",
    "bio": "Short factual bio",
    "sourceUrl": "https://liquipedia.net/..."
  }
]`,
      creator: `[
  {
    "name": "Creator Name",
    "realName": "Full Name",
    "orgName": "S8UL Esports",
    "primaryGameSlug": "bgmi",
    "category": "Content Creator",
    "status": "active",
    "photoUrl": "",
    "bio": "Short factual bio",
    "sourceUrl": ""
  }
]`,
      team: `[
  {
    "name": "Example Esports BGMI",
    "tag": "EXM",
    "gameSlug": "bgmi",
    "orgName": "Example Esports",
    "region": "IN",
    "status": "active",
    "logoUrl": ""
  }
]`,
      tournament: `[
  {
    "name": "BGMI Pro Series 2026",
    "shortName": "BPS 2026",
    "gameSlug": "bgmi",
    "tier": "A",
    "status": "upcoming",
    "region": "IN",
    "organizer": "Example Organizer",
    "venue": "Online",
    "isLan": false,
    "isOfficialCircuit": false,
    "prizePoolInr": 1000000,
    "prizePoolUsd": 12000,
    "startsAt": "2026-06-01",
    "endsAt": "2026-06-15",
    "logoUrl": "",
    "bannerUrl": "",
    "formatSummary": "Brief factual format summary",
    "sourceUrl": "https://liquipedia.net/..."
  }
]`,
    }

    return `Convert the esports information I paste next into a STRICT JSON array (no markdown fences, no commentary) matching this exact EsportsTalks CMS schema for "${entityType}":

${schemaByType[entityType]}

Rules:
- Allowed gameSlug values: ${gameSlugsList}
- Leave unknown optional fields as empty string "" or omit them — never invent fake facts.
- Always return a valid JSON array [...] so I can paste it directly into EsportsTalks AI Import.`
  }, [entityType, gameSlugsList])

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 1600)
    } catch {
      /* ignore */
    }
  }

  const parseItems = (): Record<string, unknown>[] => {
    const trimmed = rawJson
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
    const parsed = JSON.parse(trimmed)
    const arr = Array.isArray(parsed) ? parsed : [parsed]
    if (arr.length === 0) throw new Error('JSON array is empty')
    return arr as Record<string, unknown>[]
  }

  const handleFormatJson = () => {
    setError(null)
    try {
      const items = parseItems()
      setRawJson(JSON.stringify(items, null, 2))
    } catch (err) {
      setError(`Invalid JSON: ${err instanceof Error ? err.message : 'Unable to format.'}`)
    }
  }

  const handleConvertCsvTsv = () => {
    setError(null)
    try {
      const converted = convertDelimitedToJsonArray(rawJson)
      setRawJson(JSON.stringify(converted, null, 2))
      setPreviewRows(null)
      setApplyResults(null)
    } catch (err) {
      setError(
        `CSV/TSV conversion failed: ${err instanceof Error ? err.message : 'Check your input.'}`
      )
    }
  }

  const handleClear = () => {
    setRawJson('')
    setPreviewRows(null)
    setApplyResults(null)
    setError(null)
  }

  const handlePreview = async () => {
    setError(null)
    setApplyResults(null)
    let items: Record<string, unknown>[]
    try {
      items = parseItems()
    } catch (err) {
      setError(
        `Invalid JSON: ${err instanceof Error ? err.message : 'Please paste a valid JSON array.'}`
      )
      return
    }

    setBusy(true)
    try {
      const res = await fetch('/api/ai/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'preview', entityType, items }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Preview failed')
      setPreviewRows(data.rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed')
    } finally {
      setBusy(false)
    }
  }

  const handleApply = async () => {
    setError(null)
    let items: Record<string, unknown>[]
    try {
      items = parseItems()
    } catch {
      setError('Invalid JSON payload')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/ai/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'apply', entityType, items }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      setApplyResults(data.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    setError(null)
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('folder', entityType === 'org' ? 'orgs' : `${entityType}s`)
        const res = await fetch('/api/ai/upload-image', { method: 'POST', body: fd })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || `Failed to upload ${file.name}`)
        setUploadedAssets((prev) => [{ name: file.name, url: data.asset.url }, ...prev])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleAutoFillUrl = async (url: string) => {
    const emptyFieldRegex = /"(logoUrl|photoUrl|bannerUrl)"(\s*:\s*)""/i
    if (emptyFieldRegex.test(rawJson)) {
      let matchedField = 'field'
      const updated = rawJson.replace(emptyFieldRegex, (_full, field: string, sep: string) => {
        matchedField = field
        return `"${field}"${sep}${JSON.stringify(url)}`
      })
      setRawJson(updated)
      setPreviewRows(null)
      setApplyResults(null)
      setAutoFilledStatus({ url, label: `Filled ${matchedField}` })
    } else {
      try {
        await navigator.clipboard.writeText(url)
      } catch {
        /* ignore */
      }
      setAutoFilledStatus({ url, label: 'Copied' })
    }
    setTimeout(() => setAutoFilledStatus(null), 1800)
  }

  const resultSummary = useMemo(() => {
    if (!applyResults) return null
    const okCount = applyResults.filter((r) => r.ok).length
    const errCount = applyResults.length - okCount
    return { okCount, errCount }
  }, [applyResults])

  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Bulk JSON / CSV Importer
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Paste structured JSON arrays or spreadsheet CSV/TSV rows, inspect duplicates, and commit
            under your CMS session.
          </p>
        </div>
        <span className="inline-flex items-center rounded border border-white/10 bg-[#0E0E14] px-2.5 py-1 font-mono text-[11px] text-slate-300">
          {requiresReview ? 'Mode: Review Queue' : 'Mode: Direct Publish'}
        </span>
      </div>

      {/* 2-Column Desktop Workbench */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)]">
        {/* Left Rail */}
        <aside className="space-y-4">
          {/* Entity Selector */}
          <section className="rounded-xl border border-white/10 bg-[#0D0917]">
            <div className="border-b border-white/10 px-4 py-2.5">
              <h2 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
                Entity Schema
              </h2>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {ENTITY_OPTIONS.map((opt) => {
                const selected = entityType === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setEntityType(opt.value)
                      setPreviewRows(null)
                      setApplyResults(null)
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition ${
                      selected
                        ? 'bg-purple-500/15 text-white'
                        : 'text-slate-300 hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium">{opt.label}</p>
                      <p className="truncate font-mono text-[10px] text-slate-500">{opt.hint}</p>
                    </div>
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        selected ? 'bg-purple-400' : 'bg-white/15'
                      }`}
                    />
                  </button>
                )
              })}
            </div>
            <div className="border-t border-white/10 bg-[#0E0E14] p-3.5">
              <button
                type="button"
                onClick={copyPrompt}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-purple-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-purple-500"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Prompt Copied
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    Copy AI Prompt ({entityType})
                  </>
                )}
              </button>
              <div className="mt-3">
                <p className="font-mono text-[10px] text-slate-500 uppercase">Valid gameSlug</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {displayGames.map((g) => (
                    <span
                      key={g.slug}
                      className="rounded border border-white/10 bg-[#090611] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                      title={g.name}
                    >
                      {g.slug}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* R2 Asset Uploader */}
          <section className="rounded-xl border border-white/10 bg-[#0D0917]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-200 uppercase">
                <ImagePlus className="h-3.5 w-3.5 text-slate-400" />
                R2 Asset Uploader
              </h2>
              <span className="font-mono text-[10px] text-slate-500">max 8 MB</span>
            </div>

            <div className="p-3.5">
              <label
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  handleImageUpload(e.dataTransfer.files)
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-3 py-5 text-center transition ${
                  isDragging
                    ? 'border-purple-400 bg-purple-500/10'
                    : 'border-white/15 bg-[#0E0E14] hover:border-white/30'
                }`}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-purple-300" />
                ) : (
                  <Upload className="h-4 w-4 text-slate-400" />
                )}
                <span className="mt-1.5 text-xs font-medium text-slate-200">
                  {uploading ? 'Uploading to R2…' : 'Drop images or click to browse'}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-slate-500">
                  JPEG · PNG · WebP · AVIF · GIF
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  multiple
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files)}
                />
              </label>

              {uploadedAssets.length > 0 && (
                <div className="mt-3 space-y-2">
                  {uploadedAssets.map((a) => (
                    <div
                      key={a.url}
                      className="rounded-md border border-white/10 bg-[#0E0E14] p-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={a.url}
                          alt={a.name}
                          className="h-9 w-9 shrink-0 rounded border border-white/10 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-white">{a.name}</p>
                          <p className="truncate font-mono text-[10px] text-slate-500">{a.url}</p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAutoFillUrl(a.url)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-purple-400/30 bg-purple-500/15 px-2 py-1 text-[11px] font-medium text-purple-100 transition hover:bg-purple-500/25"
                        >
                          <Wand2 className="h-3 w-3" />
                          {autoFilledStatus?.url === a.url
                            ? autoFilledStatus.label
                            : 'Auto-fill URL'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(a.url)
                            } catch {
                              /* ignore */
                            }
                            setCopiedUrl(a.url)
                            setTimeout(() => setCopiedUrl(null), 1500)
                          }}
                          className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-white/10"
                        >
                          {copiedUrl === a.url ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          Copy
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </aside>

        {/* Right Workspace */}
        <div className="min-w-0 space-y-4">
          {/* Editor Card */}
          <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0D0917]">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0E0E14] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <FileJson2 className="h-4 w-4 text-slate-400" />
                <h2 className="text-xs font-semibold text-white">Payload Editor</h2>
                {liveItemCount && (
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      liveItemCount.valid
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/25 bg-rose-500/10 text-rose-300'
                    }`}
                  >
                    {liveItemCount.valid
                      ? `${liveItemCount.count} item${liveItemCount.count === 1 ? '' : 's'}`
                      : 'invalid JSON'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy || !rawJson.trim()}
                  onClick={handleFormatJson}
                  className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Braces className="h-3 w-3 text-slate-400" />
                  Format JSON
                </button>
                <button
                  type="button"
                  disabled={busy || !rawJson.trim()}
                  onClick={handleConvertCsvTsv}
                  className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Table2 className="h-3 w-3 text-slate-400" />
                  Convert CSV/TSV
                </button>
                <button
                  type="button"
                  disabled={busy || !rawJson}
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-white/10 hover:text-rose-200 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>

            {/* Textarea */}
            <textarea
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value)
                setPreviewRows(null)
                setApplyResults(null)
              }}
              rows={15}
              spellCheck={false}
              placeholder='[ { "name": "Example Esports", "shortCode": "EXM", "region": "IN" } ]'
              className="block w-full resize-y bg-[#090611] px-4 py-3 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-600 focus:outline-none"
            />

            {error && (
              <div className="border-t border-rose-500/25 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0E0E14] px-4 py-2.5">
              <p className="font-mono text-[10px] text-slate-500">
                Target entity: <span className="text-slate-300">{entityType}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy || !rawJson.trim()}
                  onClick={handlePreview}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10 disabled:opacity-40"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileJson2 className="h-3.5 w-3.5" />
                  )}
                  Preview &amp; Check Duplicates
                </button>
                <button
                  type="button"
                  disabled={busy || !previewRows || previewRows.length === 0}
                  onClick={handleApply}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  {requiresReview ? 'Submit to Review Queue' : 'Submit Import'}
                </button>
              </div>
            </div>
          </section>

          {/* Preview Table */}
          {previewRows && (
            <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0D0917]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <h3 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
                  Preview &amp; Duplicate Check
                </h3>
                <span className="font-mono text-[10px] tabular-nums text-slate-400">
                  {previewRows.length} row{previewRows.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                      <th className="w-12 px-4 py-2 font-medium">#</th>
                      <th className="w-24 px-3 py-2 font-medium">Action</th>
                      <th className="px-3 py-2 font-medium">Record</th>
                      <th className="w-56 px-3 py-2 font-medium">Existing Match</th>
                      <th className="px-4 py-2 font-medium">Warnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {previewRows.map((row) => (
                      <tr key={row.index} className="align-top transition hover:bg-white/[0.02]">
                        <td className="px-4 py-2 font-mono text-[11px] tabular-nums text-slate-500">
                          {row.index + 1}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${
                              row.action === 'create'
                                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                                : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                            }`}
                          >
                            {row.action}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-medium text-white">{row.label}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                          {row.existingMatch ? (
                            <span title={row.existingMatch.id}>
                              {row.existingMatch.slug || row.existingMatch.label}
                            </span>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2">
                          {row.warnings.length === 0 ? (
                            <span className="font-mono text-[10px] text-slate-600">none</span>
                          ) : (
                            <div className="space-y-1">
                              {row.warnings.map((w, wi) => (
                                <p
                                  key={wi}
                                  className="flex items-start gap-1 text-[11px] text-amber-300"
                                >
                                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                                  <span>{w}</span>
                                </p>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Import Results Table */}
          {applyResults && (
            <section className="overflow-hidden rounded-xl border border-white/10 bg-[#0D0917]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <h3 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
                  Import Results
                </h3>
                {resultSummary && (
                  <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                    <span className="text-emerald-300">{resultSummary.okCount} ok</span>
                    {resultSummary.errCount > 0 && (
                      <span className="text-rose-300">{resultSummary.errCount} err</span>
                    )}
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                      <th className="w-12 px-4 py-2 font-medium">#</th>
                      <th className="w-24 px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Record</th>
                      <th className="w-56 px-4 py-2 font-medium">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {applyResults.map((r) => (
                      <tr key={r.index} className="transition hover:bg-white/[0.02]">
                        <td className="px-4 py-2 font-mono text-[11px] tabular-nums text-slate-500">
                          {r.index + 1}
                        </td>
                        <td className="px-3 py-2">
                          {r.ok ? (
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              OK
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded border border-rose-500/25 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-300">
                              <AlertTriangle className="h-3 w-3" />
                              ERR
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-medium text-white">{r.label}</td>
                        <td className="px-4 py-2 font-mono text-[11px] text-slate-400">
                          {r.ok
                            ? r.queued
                              ? 'Queued for review'
                              : r.id
                                ? `Saved (${r.id})`
                                : 'Saved'
                            : r.error || 'Failed'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
