'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileJson2,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Table2,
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
  { value: 'org', label: 'Organizations', hint: 'Name, tag, HQ, founders, sponsors, logo/banner' },
  { value: 'player', label: 'Players', hint: 'IGN, realName, gameSlug, orgName, role, photoUrl' },
  { value: 'creator', label: 'Creators', hint: 'Name, realName, orgName, category, photoUrl' },
  { value: 'team', label: 'Teams / Divisions', hint: 'Name, tag, gameSlug, orgName, region' },
  { value: 'tournament', label: 'Tournaments', hint: 'Name, gameSlug, tier, prizePool, dates, venue' },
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

  // Quick R2 Image Uploader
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
      setTimeout(() => setCopiedPrompt(false), 1800)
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
      setAutoFilledStatus({ url, label: `Filled ${matchedField}!` })
    } else {
      try {
        await navigator.clipboard.writeText(url)
      } catch {
        /* ignore */
      }
      setAutoFilledStatus({ url, label: 'Copied (no empty slot)' })
    }
    setTimeout(() => setAutoFilledStatus(null), 2000)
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

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-2xl border border-purple-500/25 bg-gradient-to-br from-[#160D2B] via-[#110A21] to-[#0B0716] p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-emerald-200 uppercase">
          <Sparkles className="h-3 w-3" />
          Zero Setup · Works With Any Free AI
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold text-white">AI Prompt → JSON Importer</h1>
        <p className="mt-1.5 text-sm text-slate-300">
          Use your own <strong>ChatGPT, Gemini, Claude, or Perplexity</strong> web chat. Copy our
          prompt, paste the returned JSON here, drop any images, preview duplicates, and submit.
          {requiresReview
            ? ' Because you are a Contributor, every entry is automatically routed to the Review Queue.'
            : ' Entries save directly under your CMS role and log to Audit Logs.'}
        </p>
      </div>

      {/* Step 1: Entity & Prompt */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <h2 className="text-sm font-bold text-white">1. Choose Entity Type &amp; Copy AI Prompt</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {ENTITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setEntityType(opt.value)
                setPreviewRows(null)
                setApplyResults(null)
              }}
              className={`rounded-xl border p-3 text-left transition ${
                entityType === opt.value
                  ? 'border-purple-400 bg-purple-600/20 text-white'
                  : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-bold">{opt.label}</p>
              <p className="mt-0.5 text-[10px] text-slate-400">{opt.hint}</p>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 p-3.5">
          <p className="text-xs text-slate-300">
            Copy this prompt into ChatGPT/Gemini followed by raw notes, Liquipedia text, or a
            screenshot.
          </p>
          <button
            type="button"
            onClick={copyPrompt}
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500"
          >
            {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            {copiedPrompt ? 'Prompt Copied!' : 'Copy Ready Prompt'}
          </button>
        </div>
      </div>

      {/* Step 2: Optional Quick Image Upload to R2 */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <ImagePlus className="h-4 w-4 text-purple-300" />
              2. Optional: Upload Images to R2 CDN
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              JPEG, PNG, WebP, AVIF, or GIF (max 8 MB). Copy the URL into{' '}
              <code className="text-purple-300">logoUrl</code> /{' '}
              <code className="text-purple-300">photoUrl</code> /{' '}
              <code className="text-purple-300">bannerUrl</code>.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-purple-400/35 bg-purple-500/15 px-4 py-2 text-xs font-bold text-purple-100 transition hover:bg-purple-500/25">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {uploading ? 'Uploading...' : 'Upload Image(s)'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              multiple
              className="hidden"
              onChange={(e) => handleImageUpload(e.target.files)}
            />
          </label>
        </div>

        {uploadedAssets.length > 0 && (
          <div className="mt-3 space-y-2">
            {uploadedAssets.map((a) => (
              <div
                key={a.url}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.name} className="h-8 w-8 rounded object-cover" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{a.name}</p>
                    <p className="truncate font-mono text-[10px] text-slate-400">{a.url}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAutoFillUrl(a.url)}
                    className="inline-flex items-center gap-1 rounded-md border border-purple-400/35 bg-purple-500/15 px-2.5 py-1 text-[11px] font-semibold text-purple-100 transition hover:bg-purple-500/30"
                  >
                    <Wand2 className="h-3 w-3" />
                    {autoFilledStatus?.url === a.url
                      ? autoFilledStatus.label
                      : 'Auto-fill URL into JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(a.url)
                      setCopiedUrl(a.url)
                      setTimeout(() => setCopiedUrl(null), 1500)
                    }}
                    className="shrink-0 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/15"
                  >
                    {copiedUrl === a.url ? 'Copied!' : 'Copy URL'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Step 3: Paste JSON */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <FileJson2 className="h-4 w-4 text-purple-300" />
            3. Paste JSON Returned by Your AI (or Spreadsheet CSV/TSV)
          </h2>
          <button
            type="button"
            disabled={busy || !rawJson.trim()}
            onClick={handleConvertCsvTsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-white/15 disabled:opacity-50"
          >
            <Table2 className="h-3.5 w-3.5 text-purple-300" />
            Convert CSV/TSV
          </button>
        </div>
        <textarea
          value={rawJson}
          onChange={(e) => {
            setRawJson(e.target.value)
            setPreviewRows(null)
            setApplyResults(null)
          }}
          rows={9}
          placeholder='[ { "name": "Example Esports", "shortCode": "EXM", "region": "IN" } ]'
          className="mt-3 w-full rounded-xl border border-white/15 bg-[#07040F] p-3.5 font-mono text-xs text-slate-100 placeholder-slate-600 focus:border-purple-400 focus:outline-none"
        />

        {error && (
          <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy || !rawJson.trim()}
            onClick={handlePreview}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-600/20 px-4 py-2.5 text-xs font-bold text-purple-100 transition hover:bg-purple-600/35 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileJson2 className="h-3.5 w-3.5" />}
            Preview &amp; Check Duplicates
          </button>
          <button
            type="button"
            disabled={busy || !previewRows || previewRows.length === 0}
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {requiresReview ? 'Submit All to Review Queue' : 'Import All Now'}
          </button>
        </div>
      </div>

      {/* Preview Table */}
      {previewRows && (
        <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
          <h3 className="text-sm font-bold text-white">
            Preview ({previewRows.length} rows)
          </h3>
          <div className="mt-3 space-y-2">
            {previewRows.map((row) => (
              <div
                key={row.index}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-white/10 bg-black/35 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        row.action === 'create'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {row.action}
                    </span>
                    <span className="font-bold text-white">{row.label}</span>
                  </div>
                  {row.warnings.map((w, wi) => (
                    <p key={wi} className="mt-1 flex items-center gap-1 text-[11px] text-amber-300">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      {w}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {applyResults && (
        <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
          <h3 className="text-sm font-bold text-white">Import Results</h3>
          <div className="mt-3 space-y-2">
            {applyResults.map((r) => (
              <div
                key={r.index}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                  r.ok
                    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/25 bg-rose-500/10 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {r.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span className="font-bold">{r.label}</span>
                </div>
                <span className="font-mono text-[11px]">
                  {r.ok ? (r.queued ? 'Sent to Review Queue' : 'Saved') : r.error}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
