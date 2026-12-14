'use client'

import { useMemo, useState } from 'react'
import {
  BookOpen,
  ExternalLink,
  LayoutGrid,
  Search,
  ShieldCheck,
  Table2,
  X,
} from 'lucide-react'
import type {
  CodexExtraSpec,
  CodexFieldDef,
  CodexRequirementItem,
  CodexVariantRow,
  GalleryImageItem,
} from '@esportstalks/backend'
import { Media } from '@/components/ui/media'
import { PhotoGallerySection } from '@/components/photo-gallery-section'

interface PublicCodexCategory {
  id: string
  slug: string
  name: string
  singularName: string
  description: string | null
  iconKey: string
  accentColor: string
  subCategories: string[]
  attributeSchema: CodexFieldDef[]
  variantColumns: string[]
  entryCount: number
}

interface PublicCodexEntry {
  id: string
  categoryId: string
  slug: string
  name: string
  subCategory: string | null
  rarityOrTier: string | null
  patchVersion: string | null
  summary: string | null
  descriptionMarkdown: string | null
  imageUrl: string | null
  galleryUrls?: GalleryImageItem[]
  tags: string[]
  attributes: Record<string, unknown>
  requirements: CodexRequirementItem[]
  variants: CodexVariantRow[]
  extraSpecs: CodexExtraSpec[]
  sourceUrl: string | null
  isVerified: boolean
}

function formatAttr(value: unknown, field?: CodexFieldDef): string {
  if (value === undefined || value === null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) {
    const clean = value.map((v) => String(v).trim()).filter(Boolean)
    return clean.length > 0 ? clean.join(', ') : '—'
  }
  const str = String(value).trim()
  if (!str) return '—'
  if (field?.unit && !str.toLowerCase().includes(field.unit.toLowerCase())) {
    return `${str} ${field.unit}`
  }
  return str
}

export function GameCodexClient({
  gameName,
  gameShortName,
  categories,
  entries,
  initialEntrySlug,
}: {
  gameName: string
  gameShortName: string
  categories: PublicCodexCategory[]
  entries: PublicCodexEntry[]
  initialEntrySlug?: string
}) {
  const initialEntry = initialEntrySlug
    ? entries.find((e) => e.slug === initialEntrySlug) ?? null
    : null
  const [selectedCatId, setSelectedCatId] = useState<string>(
    initialEntry?.categoryId ?? categories[0]?.id ?? 'all'
  )
  const [search, setSearch] = useState('')
  const [subCategory, setSubCategory] = useState('all')
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')
  const [activeEntry, setActiveEntryState] = useState<PublicCodexEntry | null>(
    initialEntry
  )

  function setActiveEntry(entry: PublicCodexEntry | null) {
    setActiveEntryState(entry)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (entry) {
        url.searchParams.set('entry', entry.slug)
      } else {
        url.searchParams.delete('entry')
      }
      window.history.replaceState(null, '', url.toString())
    }
  }

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  const activeCategory = useMemo(
    () =>
      selectedCatId === 'all'
        ? null
        : categories.find((c) => c.id === selectedCatId) ?? null,
    [categories, selectedCatId]
  )

  const subCategories = useMemo(() => {
    const set = new Set<string>()
    for (const e of entries) {
      if (selectedCatId === 'all' || e.categoryId === selectedCatId) {
        if (e.subCategory) set.add(e.subCategory)
      }
    }
    return Array.from(set).sort()
  }, [entries, selectedCatId])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((e) => {
      if (selectedCatId !== 'all' && e.categoryId !== selectedCatId) {
        return false
      }
      if (subCategory !== 'all' && (e.subCategory ?? '') !== subCategory) {
        return false
      }
      if (!q) return true
      const attrText = Object.values(e.attributes ?? {})
        .map((v) => (Array.isArray(v) ? v.join(' ') : String(v ?? '')))
        .join(' ')
      const reqText = (e.requirements ?? [])
        .map((r) => `${r.relation} ${r.item} ${r.detail ?? ''}`)
        .join(' ')
      return `${e.name} ${e.subCategory ?? ''} ${e.rarityOrTier ?? ''} ${e.summary ?? ''} ${(e.tags ?? []).join(' ')} ${attrText} ${reqText}`
        .toLowerCase()
        .includes(q)
    })
  }, [entries, selectedCatId, subCategory, search])

  const tableFields = useMemo(() => {
    if (!activeCategory) return []
    const marked = (activeCategory.attributeSchema ?? []).filter(
      (f) => f.showInTable
    )
    return (
      marked.length > 0
        ? marked
        : (activeCategory.attributeSchema ?? []).slice(0, 5)
    ).slice(0, 6)
  }, [activeCategory])

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-[#232B3D] bg-[#141925] p-10 text-center">
        <BookOpen className="mx-auto h-8 w-8 text-[var(--game-accent,#C6F135)]" />
        <h2 className="mt-3 font-display text-lg font-bold text-white">
          {gameShortName} Codex Coming Soon
        </h2>
        <p className="mt-1 text-sm text-[#9AA6BF]">
          Weapons, vehicles, utilities, and game encyclopedia data for {gameName} have not been published yet.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Category Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
        <button
          type="button"
          onClick={() => {
            setSelectedCatId('all')
            setSubCategory('all')
          }}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
            selectedCatId === 'all'
              ? 'border-[var(--game-accent,#C6F135)] bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
              : 'border-[#232B3D] bg-[#141925] text-[#E8ECF4] hover:border-[#3A4763]'
          }`}
        >
          <span>All</span>
          <span className="rounded-full bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
            {entries.length}
          </span>
        </button>

        {categories.map((cat) => {
          const active = selectedCatId === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCatId(cat.id)
                setSubCategory('all')
              }}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-[var(--game-accent,#C6F135)] bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
                  : 'border-[#232B3D] bg-[#141925] text-[#E8ECF4] hover:border-[#3A4763]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: cat.accentColor }}
              />
              <span>{cat.name}</span>
              <span className="rounded-full bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                {cat.entryCount}
              </span>
            </button>
          )
        })}
      </div>

      {/* Filter + View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA6BF]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${gameShortName} ${activeCategory?.name.toLowerCase() ?? 'codex'}...`}
              className="h-10 w-full rounded-xl border border-[#232B3D] bg-[#141925] pl-10 pr-3 text-xs text-white placeholder-[#9AA6BF]"
            />
          </div>

          {subCategories.length > 0 && (
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className="h-10 rounded-xl border border-[#232B3D] bg-[#141925] px-3 text-xs text-[#E8ECF4]"
            >
              <option value="all">All Classes</option>
              {subCategories.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="inline-flex rounded-xl border border-[#232B3D] bg-[#141925] p-1">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              viewMode === 'cards'
                ? 'bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
                : 'text-[#9AA6BF] hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
              viewMode === 'table'
                ? 'bg-[var(--game-accent,#C6F135)] text-[#0B0E14]'
                : 'text-[#9AA6BF] hover:text-white'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Entries */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#232B3D] bg-[#141925] p-8 text-center text-sm text-[#9AA6BF]">
          No matching entries found in {gameShortName} Codex.
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-hidden rounded-2xl border border-[#232B3D] bg-[#141925]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232B3D] bg-[#1C2333] text-[11px] font-bold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-3 py-3">Class</th>
                  {activeCategory ? (
                    tableFields.map((f) => (
                      <th key={f.key} className="px-3 py-3">
                        {f.label}
                      </th>
                    ))
                  ) : (
                    <th className="px-3 py-3">Category</th>
                  )}
                  <th className="px-3 py-3">Tier / Spawn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3D]">
                {filtered.map((entry) => {
                  const cat = categoryMap.get(entry.categoryId)
                  return (
                    <tr
                      key={entry.id}
                      onClick={() => setActiveEntry(entry)}
                      className="cursor-pointer transition hover:bg-[#1C2333]"
                    >
                      <td className="px-4 py-3 font-semibold text-white">
                        <div className="flex items-center gap-3">
                          <Media
                            src={entry.imageUrl}
                            alt={entry.name}
                            slug={entry.slug}
                            fallbackText={entry.name}
                            variant="logo"
                            className="h-9 w-9 shrink-0 rounded-lg border border-[#232B3D] bg-[#090414]"
                            sizes="36px"
                          />
                          <span>{entry.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#9AA6BF]">
                        {entry.subCategory || '—'}
                      </td>
                      {activeCategory ? (
                        tableFields.map((f) => (
                          <td
                            key={f.key}
                            className="px-3 py-3 font-mono text-[11px] text-[#E8ECF4]"
                          >
                            {formatAttr(entry.attributes?.[f.key], f)}
                          </td>
                        ))
                      ) : (
                        <td className="px-3 py-3 text-[var(--game-accent,#C6F135)]">
                          {cat?.name ?? '—'}
                        </td>
                      )}
                      <td className="px-3 py-3 text-[#9AA6BF]">
                        {entry.rarityOrTier || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => {
            const cat = categoryMap.get(entry.categoryId)
            const topFields = (cat?.attributeSchema ?? [])
              .filter((f) => {
                const v = entry.attributes?.[f.key]
                return v !== undefined && v !== null && v !== ''
              })
              .slice(0, 4)

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setActiveEntry(entry)}
                className="flex flex-col justify-between rounded-2xl border border-[#232B3D] bg-[#141925] p-5 text-left transition hover:border-[#3A4763] hover:bg-[#120826]"
              >
                <div className="w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Media
                        src={entry.imageUrl}
                        alt={entry.name}
                        slug={entry.slug}
                        fallbackText={entry.name}
                        variant="logo"
                        className="h-16 w-16 shrink-0 rounded-xl border border-[#2D3952] bg-[#0B0E14] shadow-inner"
                        sizes="64px"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-bold text-white">
                          {entry.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-bold uppercase">
                          {entry.subCategory && (
                            <span className="rounded bg-[#1C2333] px-2 py-0.5 text-[#E8ECF4]">
                              {entry.subCategory}
                            </span>
                          )}
                          {entry.rarityOrTier && (
                            <span className="rounded bg-white/5 px-2 py-0.5 text-[#9AA6BF]">
                              {entry.rarityOrTier}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {entry.isVerified && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                  </div>

                  {entry.summary && (
                    <p className="mt-2.5 line-clamp-2 text-xs text-[#E8ECF4]/75">
                      {entry.summary}
                    </p>
                  )}

                  {topFields.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#232B3D] bg-[#090414] p-3">
                      {topFields.map((f) => (
                        <div key={f.key}>
                          <p className="text-[10px] font-bold uppercase text-[#9AA6BF]">
                            {f.label}
                          </p>
                          <p className="truncate font-mono text-xs font-bold text-white">
                            {formatAttr(entry.attributes?.[f.key], f)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {entry.requirements.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {entry.requirements.slice(0, 3).map((r, i) => (
                      <span
                        key={i}
                        className="rounded border border-[#232B3D] bg-[#1C2333] px-2 py-0.5 text-[10px] text-[#E8ECF4]"
                      >
                        {r.relation}: <strong>{r.item}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveEntry(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-purple-500/35 bg-[#0E071D] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#232B3D] pb-4">
              <div className="flex items-center gap-4">
                <Media
                  src={activeEntry.imageUrl}
                  alt={activeEntry.name}
                  slug={activeEntry.slug}
                  fallbackText={activeEntry.name}
                  variant="logo"
                  className="h-24 w-24 shrink-0 rounded-2xl border border-[#2D3952] bg-[#0B0E14]"
                  sizes="96px"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase text-[var(--game-accent,#C6F135)]">
                    <span>
                      {categoryMap.get(activeEntry.categoryId)?.name ?? 'Item'}
                    </span>
                    {activeEntry.subCategory && (
                      <span>· {activeEntry.subCategory}</span>
                    )}
                    {activeEntry.patchVersion && (
                      <span className="rounded bg-[#1C2333] px-2 py-0.5 text-[10px] text-[#E8ECF4]">
                        {activeEntry.patchVersion}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-black text-white">
                    {activeEntry.name}
                  </h2>
                  {activeEntry.summary && (
                    <p className="mt-1 text-xs text-[#9AA6BF]">
                      {activeEntry.summary}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveEntry(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2A3142] bg-[#1C2333] text-[#E8ECF4] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* All Specs */}
              {(() => {
                const cat = categoryMap.get(activeEntry.categoryId)
                const schema = cat?.attributeSchema ?? []
                const populated = schema.filter((f) => {
                  const v = activeEntry.attributes?.[f.key]
                  return (
                    v !== undefined &&
                    v !== null &&
                    v !== '' &&
                    !(Array.isArray(v) && v.length === 0)
                  )
                })
                if (populated.length === 0 && activeEntry.extraSpecs.length === 0) {
                  return null
                }
                return (
                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                      Specifications
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {populated.map((f) => (
                        <div
                          key={f.key}
                          className="rounded-xl border border-[#232B3D] bg-[#090414] p-3"
                        >
                          <p className="text-[10px] font-bold uppercase text-[var(--game-accent,#C6F135)]/65">
                            {f.label}
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-white">
                            {formatAttr(activeEntry.attributes?.[f.key], f)}
                          </p>
                        </div>
                      ))}
                      {activeEntry.extraSpecs.map((spec, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[#232B3D] bg-[#090414] p-3"
                        >
                          <p className="text-[10px] font-bold uppercase text-[var(--game-accent,#C6F135)]/65">
                            {spec.label}
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-bold text-white">
                            {spec.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}

              {/* Requirements */}
              {activeEntry.requirements.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                    Requirements &amp; Compatibility
                  </h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeEntry.requirements.map((req, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#232B3D] bg-[#090414] px-3.5 py-2.5 text-xs"
                      >
                        <p className="text-[10px] font-bold uppercase text-[var(--game-accent,#C6F135)]/70">
                          {req.relation}
                        </p>
                        <p className="font-semibold text-white">{req.item}</p>
                        {req.detail && (
                          <p className="mt-0.5 text-[11px] text-[#9AA6BF]">
                            {req.detail}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Variants Table */}
              {activeEntry.variants.length > 0 && (() => {
                const cat = categoryMap.get(activeEntry.categoryId)
                const cols =
                  (cat?.variantColumns ?? []).length > 1
                    ? cat!.variantColumns.slice(1)
                    : Object.keys(activeEntry.variants[0]?.values ?? {})
                const firstHeader = cat?.variantColumns?.[0] || 'Variant'
                return (
                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                      Breakdown
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-[#232B3D]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#232B3D] bg-[#1C2333] text-[10px] font-bold uppercase text-[var(--game-accent,#C6F135)]">
                          <tr>
                            <th className="px-3 py-2">{firstHeader}</th>
                            {cols.map((col) => (
                              <th key={col} className="px-3 py-2">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#232B3D] bg-[#090414]">
                          {activeEntry.variants.map((row, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-2 font-semibold text-white">
                                {row.label}
                              </td>
                              {cols.map((col) => (
                                <td
                                  key={col}
                                  className="px-3 py-2 font-mono text-[#E8ECF4]"
                                >
                                  {row.values?.[col] || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              })()}

              {/* Notes */}
              {activeEntry.descriptionMarkdown && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--game-accent,#C6F135)]">
                    Mechanics &amp; Notes
                  </h3>
                  <div className="whitespace-pre-wrap rounded-xl border border-[#232B3D] bg-[#090414] p-4 text-xs leading-relaxed text-[#E8ECF4]/90">
                    {activeEntry.descriptionMarkdown}
                  </div>
                </div>
              )}

              <PhotoGallerySection
                title={`${activeEntry.name} Gallery`}
                images={activeEntry.galleryUrls}
              />

              {activeEntry.sourceUrl && (
                <div className="pt-1">
                  <a
                    href={activeEntry.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--game-accent,#C6F135)] hover:text-white"
                  >
                    <span>View Reference Source</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
