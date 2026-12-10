'use client'

import { useMemo, useState } from 'react'
import { FileSpreadsheet, Sparkles } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import type { CodexCategoryItem } from '@/lib/codex-types'

function splitCsvLine(line: string): string[] {
  const result: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  result.push(cur.trim())
  return result
}

export function CodexBulkImportModal({
  open,
  onClose,
  gameId,
  gameName,
  categories,
  initialCategoryId,
  onImported,
}: {
  open: boolean
  onClose: () => void
  gameId: string
  gameName: string
  categories: CodexCategoryItem[]
  initialCategoryId: string
  onImported: (msg: string) => void
}) {
  const [categoryId, setCategoryId] = useState(
    initialCategoryId || categories[0]?.id || ''
  )
  const [rawText, setRawText] = useState('')
  const [defaultSourceUrl, setDefaultSourceUrl] = useState('')
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [importing, setImporting] = useState(false)
  const [resultMsg, setResultMsg] = useState<{
    ok: boolean
    text: string
    errors?: string[]
  } | null>(null)

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? categories[0] ?? null,
    [categories, categoryId]
  )

  const sampleCsv = useMemo(() => {
    const schemaCols = (activeCategory?.attributeSchema ?? [])
      .slice(0, 5)
      .map((f) => f.key)
    const headers = [
      'name',
      'subCategory',
      'rarityOrTier',
      'patchVersion',
      'summary',
      'tags',
      ...schemaCols,
    ]
    const sampleRow = [
      activeCategory?.slug === 'vehicles'
        ? 'UAZ (Open Top)'
        : activeCategory?.slug === 'throwables'
          ? 'Smoke Grenade'
          : 'M416',
      activeCategory?.subCategories?.[0] ?? 'Standard',
      'World Spawn',
      '3.5',
      'Versatile competitive pick',
      'Meta|Classic',
      ...schemaCols.map(() => ''),
    ]
    return `${headers.join(',')}\n${sampleRow.join(',')}`
  }, [activeCategory])

  function parseInputRows() {
    const clean = rawText.trim()
    if (!clean) return []

    if (clean.startsWith('[')) {
      const parsed = JSON.parse(clean) as Record<string, unknown>[]
      if (!Array.isArray(parsed)) throw new Error('JSON must be an array of objects')
      return parsed.map((row) => ({
        name: String(row.name ?? '').trim(),
        subCategory: row.subCategory ? String(row.subCategory) : null,
        rarityOrTier: row.rarityOrTier ? String(row.rarityOrTier) : null,
        patchVersion: row.patchVersion ? String(row.patchVersion) : null,
        summary: row.summary ? String(row.summary) : null,
        tags: Array.isArray(row.tags)
          ? row.tags.map((t) => String(t))
          : typeof row.tags === 'string'
            ? row.tags
                .split('|')
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        attributes:
          typeof row.attributes === 'object' && row.attributes !== null
            ? (row.attributes as Record<string, unknown>)
            : {},
        requirements: Array.isArray(row.requirements) ? row.requirements : [],
        sourceUrl: row.sourceUrl ? String(row.sourceUrl) : null,
      }))
    }

    const lines = clean
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length < 2) {
      throw new Error('CSV needs a header row and at least 1 data row.')
    }

    const headers = splitCsvLine(lines[0])
    const schemaByLower = new Map(
      (activeCategory?.attributeSchema ?? []).flatMap((f) => [
        [f.key.toLowerCase(), f],
        [f.label.toLowerCase(), f],
      ])
    )

    return lines.slice(1).map((line) => {
      const cols = splitCsvLine(line)
      const rowMap: Record<string, string> = {}
      headers.forEach((h, i) => {
        rowMap[h.trim()] = cols[i] ?? ''
      })

      const attributes: Record<string, unknown> = {}
      for (const [hdr, val] of Object.entries(rowMap)) {
        if (!val) continue
        const lower = hdr.toLowerCase()
        if (
          [
            'name',
            'subcategory',
            'rarityortier',
            'patchversion',
            'summary',
            'tags',
            'sourceurl',
          ].includes(lower)
        ) {
          continue
        }
        const fieldDef = schemaByLower.get(lower)
        const targetKey = fieldDef ? fieldDef.key : hdr
        if (fieldDef?.type === 'number') {
          const n = Number(val)
          attributes[targetKey] = Number.isNaN(n) ? val : n
        } else if (fieldDef?.type === 'boolean') {
          attributes[targetKey] = ['true', 'yes', '1'].includes(
            val.toLowerCase()
          )
        } else if (fieldDef?.type === 'tags') {
          attributes[targetKey] = val
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        } else {
          attributes[targetKey] = val
        }
      }

      return {
        name: rowMap.name ?? rowMap.Name ?? '',
        subCategory:
          rowMap.subCategory || rowMap.sub_category || rowMap.Class || null,
        rarityOrTier:
          rowMap.rarityOrTier || rowMap.rarity || rowMap.Tier || null,
        patchVersion: rowMap.patchVersion || rowMap.patch || null,
        summary: rowMap.summary || null,
        tags: (rowMap.tags || '')
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean),
        attributes,
        requirements: [],
        sourceUrl: rowMap.sourceUrl || null,
      }
    })
  }

  async function handleImport() {
    setResultMsg(null)
    let rows
    try {
      rows = parseInputRows().filter((r) => r.name.length > 0)
      if (rows.length === 0) {
        setResultMsg({ ok: false, text: 'No valid rows with a "name" column found.' })
        return
      }
    } catch (err) {
      setResultMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to parse CSV/JSON',
      })
      return
    }

    setImporting(true)
    try {
      const res = await fetch('/api/codex/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId,
          categoryId,
          skipDuplicates,
          sourceUrl: defaultSourceUrl.trim() || null,
          rows,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        created?: number
        skipped?: number
        queued?: number
        errors?: string[]
      }
      if (!res.ok) {
        setResultMsg({ ok: false, text: data.error ?? 'Bulk import failed' })
        return
      }
      const summary = `Imported ${data.created ?? 0} created, ${data.skipped ?? 0} skipped${
        data.queued ? `, ${data.queued} queued for review` : ''
      }.`
      setResultMsg({
        ok: true,
        text: summary,
        errors: data.errors,
      })
      onImported(summary)
    } finally {
      setImporting(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Bulk Import Codex Items (${gameName})`}
      subtitle="Paste CSV rows (pipe `|` inside tag cells) or a JSON array matching the category's field keys."
      maxWidth="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 text-xs font-semibold text-[#F4F1FA]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={importing || !categoryId}
            className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {importing ? 'Importing...' : 'Run Bulk Import'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Target Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Default Source URL (optional)
            </label>
            <input
              type="url"
              placeholder="https://liquipedia.net/..."
              value={defaultSourceUrl}
              onChange={(e) => setDefaultSourceUrl(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-[#A79EC2]">
            <FileSpreadsheet className="h-4 w-4 text-[#C4B5FD]" />
            <span>
              Available spec keys:{' '}
              <code className="text-[#C4B5FD]">
                {(activeCategory?.attributeSchema ?? [])
                  .map((f) => f.key)
                  .join(', ') || 'none'}
              </code>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRawText(sampleCsv)}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#4C4075] bg-[#1A142D] px-2.5 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
          >
            <Sparkles className="h-3 w-3" />
            <span>Insert Sample CSV</span>
          </button>
        </div>

        <textarea
          rows={10}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Paste CSV or JSON array here..."
          className="w-full rounded-xl border border-[#4C4075] bg-[#0B0816] p-3 font-mono text-xs text-[#F4F1FA]"
        />

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C4B5FD]">
          <input
            type="checkbox"
            checked={skipDuplicates}
            onChange={(e) => setSkipDuplicates(e.target.checked)}
            className="accent-[#6B2CD9]"
          />
          <span>Skip items whose slug already exists in this category</span>
        </label>

        {resultMsg && (
          <div
            className={`rounded-lg border px-3 py-2.5 text-xs ${
              resultMsg.ok
                ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                : 'border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]'
            }`}
          >
            <p className="font-semibold">{resultMsg.text}</p>
            {resultMsg.errors && resultMsg.errors.length > 0 && (
              <ul className="mt-1 list-disc pl-4 text-[11px]">
                {resultMsg.errors.slice(0, 5).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  )
}
