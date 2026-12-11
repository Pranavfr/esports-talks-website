'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Archive,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FolderPlus,
  LayoutGrid,
  Lock,
  Pencil,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Table2,
  Trash2,
  Unlock,
} from 'lucide-react'
import { CODEX_TEMPLATE_PACKS } from '@esportstalks/backend/codex-presets'
import { ArchivedEntitiesButton } from '@/components/archived-entities-button'
import { CodexBulkImportModal } from '@/components/codex-bulk-import-modal'
import { CodexCategoryModal } from '@/components/codex-category-modal'
import { CodexEntryModal } from '@/components/codex-entry-modal'
import { ModalDialog } from '@/components/ui/modal-dialog'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import {
  formatCodexAttrValue,
  getCodexIconComponent,
  type CodexCategoryItem,
  type CodexEntryItem,
  type CodexGameItem,
} from '@/lib/codex-types'

export function CodexManager({
  initialGames,
  initialGameId,
  initialCategories,
  initialEntries,
  initialEntryId,
  canEdit = true,
  canVerify = false,
  canArchive = false,
  canDelete = false,
}: {
  initialGames: CodexGameItem[]
  initialGameId: string | null
  initialCategories: CodexCategoryItem[]
  initialEntries: CodexEntryItem[]
  initialEntryId?: string | null
  canEdit?: boolean
  canVerify?: boolean
  canArchive?: boolean
  canDelete?: boolean
}) {
  const router = useRouter()
  const [games, setGames] = useState<CodexGameItem[]>(initialGames)
  const [selectedGameId, setSelectedGameId] = useState<string>(
    initialGameId ?? initialGames[0]?.id ?? ''
  )
  const initialTargetEntry = initialEntryId
    ? initialEntries.find((e) => e.id === initialEntryId) ?? null
    : null

  const [categories, setCategories] =
    useState<CodexCategoryItem[]>(initialCategories)
  const [entries, setEntries] = useState<CodexEntryItem[]>(initialEntries)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    initialTargetEntry?.categoryId ?? 'all'
  )
  const [loadingGame, setLoadingGame] = useState(false)

  const [search, setSearch] = useState('')
  const [subCategoryFilter, setSubCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'verified' | 'inactive'
  >('all')
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')
  const [bannerMsg, setBannerMsg] = useState<string | null>(null)

  // Modals
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] =
    useState<CodexCategoryItem | null>(null)

  const [entryModalOpen, setEntryModalOpen] = useState(
    Boolean(initialTargetEntry)
  )
  const [editingEntry, setEditingEntry] = useState<CodexEntryItem | null>(
    initialTargetEntry
  )
  const [duplicateEntry, setDuplicateEntry] = useState<CodexEntryItem | null>(
    null
  )

  const [templateModalOpen, setTemplateModalOpen] = useState(false)
  const [selectedPackId, setSelectedPackId] = useState(
    CODEX_TEMPLATE_PACKS[0].id
  )
  const [overwriteSchemas, setOverwriteSchemas] = useState(false)
  const [applyingPack, setApplyingPack] = useState(false)

  const [bulkImportOpen, setBulkImportOpen] = useState(false)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['codex_category', 'codex_entry'])
      if (!active || !task) return
      const p = task.payload ?? {}
      const targetGameId = typeof p.gameId === 'string' ? p.gameId : ''
      if (targetGameId && targetGameId !== selectedGameId) {
        setSelectedGameId(targetGameId)
        await refreshGameCodex(targetGameId)
      }
      if (!active) return
      setReturnedTask(task)
      if (task.entityType === 'codex_category') {
        const catId = (typeof p.id === 'string' && p.id) || task.entityId || ''
        setEditingCategory({
          id: catId,
          gameId: targetGameId || selectedGameId,
          slug: typeof p.slug === 'string' ? p.slug : '',
          name: typeof p.name === 'string' ? p.name : '',
          singularName:
            typeof p.singularName === 'string' ? p.singularName : 'Item',
          description: typeof p.description === 'string' ? p.description : null,
          iconKey: typeof p.iconKey === 'string' ? p.iconKey : 'box',
          accentColor:
            typeof p.accentColor === 'string' ? p.accentColor : '#8B5CF6',
          subCategories: Array.isArray(p.subCategories)
            ? (p.subCategories as string[])
            : [],
          variantColumns: Array.isArray(p.variantColumns)
            ? (p.variantColumns as string[])
            : [],
          attributeSchema: Array.isArray(p.attributeSchema)
            ? (p.attributeSchema as CodexCategoryItem['attributeSchema'])
            : [],
          sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : 0,
          isActive: p.isActive !== false,
        })
        setCategoryModalOpen(true)
      } else {
        const entryId = (typeof p.id === 'string' && p.id) || task.entityId || ''
        const catId = typeof p.categoryId === 'string' ? p.categoryId : ''
        setEditingEntry({
          id: entryId,
          gameId: targetGameId || selectedGameId,
          categoryId: catId,
          slug: typeof p.slug === 'string' ? p.slug : '',
          name: typeof p.name === 'string' ? p.name : '',
          subCategory: typeof p.subCategory === 'string' ? p.subCategory : null,
          rarityOrTier:
            typeof p.rarityOrTier === 'string' ? p.rarityOrTier : null,
          patchVersion:
            typeof p.patchVersion === 'string' ? p.patchVersion : null,
          summary: typeof p.summary === 'string' ? p.summary : null,
          descriptionMarkdown:
            typeof p.descriptionMarkdown === 'string'
              ? p.descriptionMarkdown
              : null,
          imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : null,
          galleryUrls: Array.isArray(p.galleryUrls)
            ? (p.galleryUrls as CodexEntryItem['galleryUrls'])
            : [],
          tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
          attributes:
            p.attributes && typeof p.attributes === 'object'
              ? (p.attributes as Record<string, unknown>)
              : {},
          requirements: Array.isArray(p.requirements)
            ? (p.requirements as CodexEntryItem['requirements'])
            : [],
          variants: Array.isArray(p.variants)
            ? (p.variants as CodexEntryItem['variants'])
            : [],
          extraSpecs: Array.isArray(p.extraSpecs)
            ? (p.extraSpecs as CodexEntryItem['extraSpecs'])
            : [],
          sourceUrl:
            typeof p.sourceUrl === 'string'
              ? p.sourceUrl
              : (task.sourceUrl ?? null),
          sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : 0,
          isActive: p.isActive !== false,
          isVerified: false,
        })
        setDuplicateEntry(null)
        setEntryModalOpen(true)
      }
    })()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) ?? games[0] ?? null,
    [games, selectedGameId]
  )

  const activeCategory = useMemo(
    () =>
      selectedCategoryId === 'all'
        ? null
        : categories.find((c) => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  )

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  async function refreshGameCodex(gameId: string, preserveCatId?: string) {
    if (!gameId) return
    setLoadingGame(true)
    try {
      const res = await fetch(
        `/api/codex?gameId=${encodeURIComponent(gameId)}`
      )
      if (!res.ok) return
      const data = (await res.json()) as {
        categories?: CodexCategoryItem[]
        entries?: CodexEntryItem[]
      }
      const nextCats = data.categories ?? []
      const nextEntries = data.entries ?? []
      setCategories(nextCats)
      setEntries(nextEntries)
      setGames((prev) =>
        prev.map((g) =>
          g.id === gameId
            ? {
                ...g,
                categoryCount: nextCats.length,
                entryCount: nextEntries.length,
              }
            : g
        )
      )
      if (
        preserveCatId &&
        preserveCatId !== 'all' &&
        nextCats.some((c) => c.id === preserveCatId)
      ) {
        setSelectedCategoryId(preserveCatId)
      } else {
        setSelectedCategoryId('all')
      }
      setSubCategoryFilter('all')
    } finally {
      setLoadingGame(false)
    }
  }

  function handleSelectGame(gameId: string) {
    setSelectedGameId(gameId)
    router.replace(`/codex?gameId=${encodeURIComponent(gameId)}`, {
      scroll: false,
    })
    void refreshGameCodex(gameId)
  }

  const subCategoryOptions = useMemo(() => {
    const set = new Set<string>()
    const sourceCats = activeCategory ? [activeCategory] : categories
    for (const c of sourceCats) {
      for (const sc of c.subCategories ?? []) set.add(sc)
    }
    for (const e of entries) {
      if (
        selectedCategoryId === 'all' ||
        e.categoryId === selectedCategoryId
      ) {
        if (e.subCategory) set.add(e.subCategory)
      }
    }
    return Array.from(set).sort()
  }, [activeCategory, categories, entries, selectedCategoryId])

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((e) => {
      if (
        selectedCategoryId !== 'all' &&
        e.categoryId !== selectedCategoryId
      ) {
        return false
      }
      if (
        subCategoryFilter !== 'all' &&
        (e.subCategory ?? '') !== subCategoryFilter
      ) {
        return false
      }
      if (statusFilter === 'active' && !e.isActive) return false
      if (statusFilter === 'inactive' && e.isActive) return false
      if (statusFilter === 'verified' && !e.isVerified) return false
      if (!q) return true
      const attrStr = Object.values(e.attributes ?? {})
        .map((v) => (Array.isArray(v) ? v.join(' ') : String(v ?? '')))
        .join(' ')
      const reqStr = (e.requirements ?? [])
        .map((r) => `${r.relation} ${r.item} ${r.detail ?? ''}`)
        .join(' ')
      const hay = `${e.name} ${e.subCategory ?? ''} ${e.rarityOrTier ?? ''} ${e.patchVersion ?? ''} ${e.summary ?? ''} ${(e.tags ?? []).join(' ')} ${attrStr} ${reqStr}`.toLowerCase()
      return hay.includes(q)
    })
  }, [entries, selectedCategoryId, subCategoryFilter, statusFilter, search])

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

  function openTemplateModalForGame() {
    if (selectedGame) {
      const rec = CODEX_TEMPLATE_PACKS.find((p) =>
        p.recommendedEngines.includes(selectedGame.engineType as never)
      )
      if (rec) setSelectedPackId(rec.id)
    }
    setOverwriteSchemas(false)
    setTemplateModalOpen(true)
  }

  async function applyTemplatePack(packIdOverride?: string) {
    if (!selectedGameId) return
    setApplyingPack(true)
    try {
      const res = await fetch('/api/codex/apply-preset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: selectedGameId,
          packId: packIdOverride || selectedPackId,
          overwriteExisting: overwriteSchemas,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        packName?: string
        created?: number
        updated?: number
        skipped?: number
      }
      if (!res.ok) {
        setBannerMsg(data.error ?? 'Failed to apply template pack')
        return
      }
      setBannerMsg(
        `Applied "${data.packName}": ${data.created ?? 0} categories created, ${data.updated ?? 0} updated, ${data.skipped ?? 0} kept.`
      )
      setTemplateModalOpen(false)
      await refreshGameCodex(selectedGameId)
    } finally {
      setApplyingPack(false)
    }
  }

  async function handleToggleVerify(entry: CodexEntryItem) {
    const next = !entry.isVerified
    const res = await fetch('/api/verify-entity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityType: 'codex_entry',
        id: entry.id,
        verified: next,
      }),
    })
    if (res.ok) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entry.id ? { ...item, isVerified: next } : item
        )
      )
      setBannerMsg(
        next ? `Verified & locked "${entry.name}".` : `Unlocked "${entry.name}".`
      )
    }
  }

  async function handleArchiveEntry(entry: CodexEntryItem) {
    if (!confirm(`Archive "${entry.name}" from the active codex?`)) return
    const res = await fetch('/api/archive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityType: 'codex_entry',
        id: entry.id,
        restore: false,
      }),
    })
    if (res.ok) {
      setEntries((prev) => prev.filter((item) => item.id !== entry.id))
      setBannerMsg(`Archived "${entry.name}". Restore anytime via Archived bin.`)
    }
  }

  async function handleDeleteEntry(entry: CodexEntryItem) {
    if (!confirm(`Permanently delete "${entry.name}"? This cannot be undone.`)) {
      return
    }
    const res = await fetch(
      `/api/codex/entries?id=${encodeURIComponent(entry.id)}`,
      { method: 'DELETE' }
    )
    if (res.ok) {
      setEntries((prev) => prev.filter((item) => item.id !== entry.id))
      setBannerMsg(`Permanently deleted "${entry.name}".`)
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      alert(data.error ?? 'Failed to delete item')
    }
  }

  async function handleDeleteCategory(cat: CodexCategoryItem) {
    if (
      !confirm(
        `Permanently delete category "${cat.name}" and ALL ${cat.entryCount ?? 0} items inside it?`
      )
    ) {
      return
    }
    const res = await fetch(
      `/api/codex/categories?id=${encodeURIComponent(cat.id)}`,
      { method: 'DELETE' }
    )
    if (res.ok) {
      setBannerMsg(`Deleted category "${cat.name}".`)
      await refreshGameCodex(selectedGameId)
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      alert(data.error ?? 'Failed to delete category')
    }
  }

  if (games.length === 0) {
    return (
      <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-8 text-center">
        <p className="font-display text-lg font-bold text-[#F4F1FA]">
          No Games Registered Yet
        </p>
        <p className="mt-1 text-xs text-[#A79EC2]">
          Create at least one game in Games &amp; Tiers first (e.g., BGMI, VALORANT, CODM), then return here to manage its Codex.
        </p>
        <Link
          href="/games"
          className="mt-4 inline-flex h-10 items-center rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white hover:bg-[#5A22BD]"
        >
          Go to Games Registry
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {bannerMsg && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#6B2CD9] bg-[#1A142D] px-4 py-3 text-xs font-semibold text-[#C4B5FD]">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-[#A79EC2] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Centralized Game Switcher + Action Header */}
      <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#A79EC2]">
              Select Game Title ({games.length} Games)
            </p>
            <p className="text-xs text-[#8B82A8]">
              Switch between any game to manage its custom categories, weapons, vehicles, utilities, agents, items, or maps.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canArchive && (
              <ArchivedEntitiesButton
                entityType="codex_entry"
                label="Archived Items"
              />
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={openTemplateModalForGame}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3.5 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Apply Template Pack</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null)
                    setCategoryModalOpen(true)
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3.5 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-[#C4B5FD]" />
                  <span>New Category</span>
                </button>
                {categories.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setBulkImportOpen(true)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3.5 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-[#C4B5FD]" />
                      <span>Bulk Import</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEntry(null)
                        setDuplicateEntry(null)
                        setEntryModalOpen(true)
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>
                        Add {activeCategory?.singularName ?? 'Codex Item'}
                      </span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Game Switcher Pills */}
        <div className="flex flex-wrap gap-2">
          {games.map((g) => {
            const active = g.id === selectedGameId
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectGame(g.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#6B2CD9] bg-[#231048] text-white shadow-sm'
                    : 'border-[#3B315E] bg-[#0B0816] text-[#A79EC2] hover:border-[#6B2CD9]/60 hover:text-white'
                }`}
              >
                {g.logoUrl ? (
                  <img
                    src={g.logoUrl}
                    alt={g.shortName}
                    className="h-5 w-5 rounded object-cover"
                  />
                ) : (
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: g.accentColor }}
                  />
                )}
                <span>{g.shortName}</span>
                <span className="hidden text-[11px] opacity-75 sm:inline">
                  · {g.name}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? 'bg-[#6B2CD9] text-white'
                      : 'bg-[#1A142D] text-[#A79EC2]'
                  }`}
                >
                  {g.entryCount}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Category Bar or Onboarding Empty State */}
      {loadingGame ? (
        <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-10 text-center text-xs text-[#A79EC2]">
          Loading {selectedGame?.name ?? 'game'} codex...
        </div>
      ) : categories.length === 0 ? (
        <div className="space-y-4 rounded-xl border border-dashed border-[#4C4075] bg-[#130F21] p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#6B2CD9]/25 text-[#C4B5FD]">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="mx-auto max-w-xl space-y-1.5">
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              Set up the Codex for {selectedGame?.name}
            </h2>
            <p className="text-xs leading-relaxed text-[#A79EC2]">
              No categories exist for {selectedGame?.shortName} yet. Apply a 1-click Liquipedia-grade template pack below (fully customizable afterward) or create a custom category from scratch.
            </p>
          </div>
          {canEdit && (
            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-3 pt-2 text-left md:grid-cols-2">
              {CODEX_TEMPLATE_PACKS.map((pack) => {
                const isRecommended =
                  selectedGame &&
                  pack.recommendedEngines.includes(
                    selectedGame.engineType as never
                  )
                return (
                  <div
                    key={pack.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      isRecommended
                        ? 'border-[#6B2CD9] bg-[#1A142D]'
                        : 'border-[#3B315E] bg-[#0B0816]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
                          {pack.name}
                        </h3>
                        {isRecommended && (
                          <span className="shrink-0 rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#A79EC2]">
                        {pack.subtitle}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {pack.categories.map((c) => (
                          <span
                            key={c.slug}
                            className="rounded border border-[#3B315E] bg-[#130F21] px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]"
                          >
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={applyingPack}
                      onClick={() => void applyTemplatePack(pack.id)}
                      className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white transition hover:bg-[#5A22BD] disabled:opacity-60"
                    >
                      {applyingPack ? 'Applying...' : 'Apply This Pack'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Category Pills Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all')
                  setSubCategoryFilter('all')
                }}
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition ${
                  selectedCategoryId === 'all'
                    ? 'bg-[#6B2CD9] text-white'
                    : 'border border-[#3B315E] bg-[#0B0816] text-[#A79EC2] hover:text-white'
                }`}
              >
                <span>All Categories</span>
                <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                  {entries.length}
                </span>
              </button>

              {categories.map((cat) => {
                const Icon = getCodexIconComponent(cat.iconKey)
                const active = selectedCategoryId === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id)
                      setSubCategoryFilter('all')
                    }}
                    className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${
                      active
                        ? 'border-[#6B2CD9] bg-[#231048] text-white'
                        : 'border-[#3B315E] bg-[#0B0816] text-[#A79EC2] hover:border-[#6B2CD9]/50 hover:text-white'
                    }`}
                  >
                    <Icon
                      className="h-3.5 w-3.5"
                      style={{ color: cat.accentColor }}
                    />
                    <span>{cat.name}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        active
                          ? 'bg-[#6B2CD9] text-white'
                          : 'bg-[#1A142D] text-[#A79EC2]'
                      }`}
                    >
                      {
                        entries.filter((e) => e.categoryId === cat.id).length
                      }
                    </span>
                  </button>
                )
              })}
            </div>

            {activeCategory && canEdit && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(activeCategory)
                    setCategoryModalOpen(true)
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  <span>Edit Schema ({activeCategory.attributeSchema.length} fields)</span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteCategory(activeCategory)}
                    title="Delete category"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5] hover:bg-[#5B1A29]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Search, Sub-category & View Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${selectedGame?.shortName ?? ''} ${activeCategory?.name.toLowerCase() ?? 'items'} by name, ammo, attachment, tag...`}
                  className="h-10 w-full rounded-lg border border-[#3B315E] bg-[#130F21] pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
                />
              </div>

              <select
                value={subCategoryFilter}
                onChange={(e) => setSubCategoryFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Sub-Categories</option>
                {subCategoryOptions.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as 'all' | 'active' | 'verified' | 'inactive'
                  )
                }
                className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="verified">Verified Locked</option>
                <option value="inactive">Hidden / Inactive</option>
              </select>
            </div>

            <div className="inline-flex rounded-lg border border-[#3B315E] bg-[#130F21] p-1">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition ${
                  viewMode === 'cards'
                    ? 'bg-[#6B2CD9] text-white'
                    : 'text-[#A79EC2] hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition ${
                  viewMode === 'table'
                    ? 'bg-[#6B2CD9] text-white'
                    : 'text-[#A79EC2] hover:text-white'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Spec Table</span>
              </button>
            </div>
          </div>

          {/* Entries List: Cards or Spec Table */}
          {filteredEntries.length === 0 ? (
            <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-10 text-center">
              <p className="font-display text-base font-bold text-[#F4F1FA]">
                No items match your filter
              </p>
              <p className="mt-1 text-xs text-[#A79EC2]">
                {entries.length === 0
                  ? `Start adding ${activeCategory?.name.toLowerCase() ?? 'items'} for ${selectedGame?.name}.`
                  : 'Try clearing your search or category filter.'}
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntry(null)
                    setDuplicateEntry(null)
                    setEntryModalOpen(true)
                  }}
                  className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white hover:bg-[#5A22BD]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add {activeCategory?.singularName ?? 'Item'}</span>
                </button>
              )}
            </div>
          ) : viewMode === 'table' ? (
            <div className="overflow-hidden rounded-xl border border-[#3B315E] bg-[#130F21]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#3B315E] bg-[#1A142D] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      {!activeCategory && <th className="px-3 py-3">Category</th>}
                      <th className="px-3 py-3">Class</th>
                      {activeCategory ? (
                        tableFields.map((f) => (
                          <th key={f.key} className="px-3 py-3">
                            {f.label}
                          </th>
                        ))
                      ) : (
                        <th className="px-3 py-3">Key Specs</th>
                      )}
                      <th className="px-3 py-3">Reqs</th>
                      <th className="px-3 py-3">Patch</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3B315E]">
                    {filteredEntries.map((entry) => {
                      const cat = categoryMap.get(entry.categoryId)
                      const Icon = getCodexIconComponent(cat?.iconKey)
                      return (
                        <tr
                          key={entry.id}
                          className="transition hover:bg-[#1A142D]/70"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              {entry.imageUrl ? (
                                <img
                                  src={entry.imageUrl}
                                  alt={entry.name}
                                  className="h-9 w-9 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                                />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#0B0816]">
                                  <Icon
                                    className="h-4 w-4"
                                    style={{
                                      color: cat?.accentColor ?? '#C4B5FD',
                                    }}
                                  />
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-[#F4F1FA]">
                                    {entry.name}
                                  </span>
                                  {entry.isVerified && (
                                    <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
                                  )}
                                  {!entry.isActive && (
                                    <span className="rounded bg-[#3A121B] px-1.5 py-0.5 text-[10px] text-[#FCA5A5]">
                                      Hidden
                                    </span>
                                  )}
                                </div>
                                {entry.rarityOrTier && (
                                  <p className="text-[10px] text-[#A79EC2]">
                                    {entry.rarityOrTier}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          {!activeCategory && (
                            <td className="px-3 py-3 text-[#C4B5FD]">
                              {cat?.name ?? '—'}
                            </td>
                          )}
                          <td className="px-3 py-3 text-[#A79EC2]">
                            {entry.subCategory || '—'}
                          </td>
                          {activeCategory ? (
                            tableFields.map((f) => (
                              <td
                                key={f.key}
                                className="px-3 py-3 font-mono text-[11px] text-[#F4F1FA]"
                              >
                                {formatCodexAttrValue(
                                  entry.attributes?.[f.key],
                                  f
                                )}
                              </td>
                            ))
                          ) : (
                            <td className="px-3 py-3 text-[11px] text-[#A79EC2]">
                              {(cat?.attributeSchema ?? [])
                                .slice(0, 3)
                                .map((f) => {
                                  const v = formatCodexAttrValue(
                                    entry.attributes?.[f.key],
                                    f
                                  )
                                  return v === '—' ? null : `${f.label}: ${v}`
                                })
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </td>
                          )}
                          <td className="px-3 py-3 font-mono text-[11px] text-[#C4B5FD]">
                            {entry.requirements?.length ?? 0}
                          </td>
                          <td className="px-3 py-3 text-[11px] text-[#A79EC2]">
                            {entry.patchVersion || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingEntry(entry)
                                      setDuplicateEntry(null)
                                      setEntryModalOpen(true)
                                    }}
                                    title="Edit"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#3B315E] bg-[#0B0816] text-[#C4B5FD] hover:border-[#6B2CD9]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingEntry(null)
                                      setDuplicateEntry(entry)
                                      setEntryModalOpen(true)
                                    }}
                                    title="Duplicate"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#3B315E] bg-[#0B0816] text-[#A79EC2] hover:border-[#6B2CD9] hover:text-white"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteEntry(entry)}
                                  title="Delete"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredEntries.map((entry) => {
                const cat = categoryMap.get(entry.categoryId)
                const Icon = getCodexIconComponent(cat?.iconKey)
                const previewFields = (cat?.attributeSchema ?? [])
                  .filter((f) => {
                    const v = entry.attributes?.[f.key]
                    return (
                      v !== undefined &&
                      v !== null &&
                      v !== '' &&
                      !(Array.isArray(v) && v.length === 0)
                    )
                  })
                  .slice(0, 6)

                return (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between rounded-xl border border-[#3B315E] bg-[#130F21] p-5 transition hover:border-[#6B2CD9]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {entry.imageUrl ? (
                            <img
                              src={entry.imageUrl}
                              alt={entry.name}
                              className="h-12 w-12 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D]">
                              <Icon
                                className="h-5 w-5"
                                style={{
                                  color: cat?.accentColor ?? '#C4B5FD',
                                }}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="truncate font-display text-base font-bold text-[#F4F1FA]">
                              {entry.name}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {cat && (
                                <span className="rounded bg-[#1A142D] px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
                                  {cat.singularName}
                                </span>
                              )}
                              {entry.subCategory && (
                                <span className="rounded border border-[#3B315E] bg-[#0B0816] px-2 py-0.5 text-[10px] font-semibold text-[#A79EC2]">
                                  {entry.subCategory}
                                </span>
                              )}
                              {entry.rarityOrTier && (
                                <span className="rounded bg-[#6B2CD9]/25 px-2 py-0.5 text-[10px] font-semibold text-[#DDD6FE]">
                                  {entry.rarityOrTier}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          {entry.isVerified && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#123828] px-1.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                              <ShieldCheck className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                          {!entry.isActive && (
                            <span className="rounded bg-[#3A121B] px-1.5 py-0.5 text-[10px] font-bold text-[#FCA5A5]">
                              Hidden
                            </span>
                          )}
                          {entry.patchVersion && (
                            <span className="font-mono text-[10px] text-[#8B82A8]">
                              {entry.patchVersion}
                            </span>
                          )}
                        </div>
                      </div>

                      {entry.summary && (
                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#A79EC2]">
                          {entry.summary}
                        </p>
                      )}

                      {previewFields.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[#3B315E] bg-[#0B0816] p-3">
                          {previewFields.map((f) => (
                            <div key={f.key} className="min-w-0">
                              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#8B82A8]">
                                {f.label}
                              </p>
                              <p className="truncate font-mono text-xs font-bold text-[#F4F1FA]">
                                {formatCodexAttrValue(
                                  entry.attributes?.[f.key],
                                  f
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {(entry.requirements ?? []).length > 0 && (
                        <div className="mt-3 space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
                            Requirements &amp; Compatibility
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {entry.requirements.slice(0, 4).map((r, i) => (
                              <span
                                key={i}
                                className="rounded-md border border-[#3B315E] bg-[#1A142D] px-2 py-0.5 text-[10px] text-[#C4B5FD]"
                              >
                                <span className="text-[#8B82A8]">
                                  {r.relation}:
                                </span>{' '}
                                <strong>{r.item}</strong>
                              </span>
                            ))}
                            {entry.requirements.length > 4 && (
                              <span className="rounded-md bg-[#0B0816] px-2 py-0.5 text-[10px] text-[#8B82A8]">
                                +{entry.requirements.length - 4} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#3B315E] pt-3">
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntry(entry)
                              setDuplicateEntry(null)
                              setEntryModalOpen(true)
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#C4B5FD]" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntry(null)
                              setDuplicateEntry(entry)
                              setEntryModalOpen(true)
                            }}
                            title="Clone this item to quickly create a similar one"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:border-[#6B2CD9] hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {canVerify && (
                        <button
                          type="button"
                          onClick={() => void handleToggleVerify(entry)}
                          title={
                            entry.isVerified
                              ? 'Unlock verified item'
                              : 'Verify & lock item'
                          }
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                            entry.isVerified
                              ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                              : 'border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:text-white'
                          }`}
                        >
                          {entry.isVerified ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                      {entry.sourceUrl && (
                        <a
                          href={entry.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open reference source"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {canArchive && (
                        <button
                          type="button"
                          onClick={() => void handleArchiveEntry(entry)}
                          title="Archive item"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:border-[#F59E0B] hover:text-[#FDE68A]"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteEntry(entry)}
                          title="Permanently delete"
                          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5] hover:bg-[#5B1A29]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {selectedGame && (
        <>
          {categoryModalOpen && (
            <CodexCategoryModal
              key={`${editingCategory?.id ?? 'new-cat'}-${returnedTask?.id ?? ''}`}
              open={categoryModalOpen}
              onClose={() => {
                setCategoryModalOpen(false)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              gameId={selectedGame.id}
              gameName={selectedGame.name}
              category={editingCategory}
              defaultSortOrder={categories.length + 1}
              returnedTask={
                returnedTask?.entityType === 'codex_category'
                  ? returnedTask
                  : null
              }
              onResubmitDone={() => {
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
                setBannerMsg(
                  'Codex category revised & resubmitted to Review Queue!'
                )
              }}
              onSaved={(res) => {
                if (res.queued) {
                  setBannerMsg(
                    res.message ??
                      'Category change submitted to Review Queue for Lead approval.'
                  )
                } else {
                  setBannerMsg(
                    `Saved category "${res.category?.name ?? 'Category'}".`
                  )
                  void refreshGameCodex(selectedGame.id, res.category?.id)
                }
              }}
            />
          )}

          {entryModalOpen && (
            <CodexEntryModal
              key={`${editingEntry?.id ?? duplicateEntry?.id ?? 'new-entry'}-${returnedTask?.id ?? ''}`}
              open={entryModalOpen}
              onClose={() => {
                setEntryModalOpen(false)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              gameId={selectedGame.id}
              gameName={selectedGame.name}
              categories={categories}
              initialCategoryId={
                selectedCategoryId === 'all'
                  ? categories[0]?.id ?? ''
                  : selectedCategoryId
              }
              entry={editingEntry}
              duplicateFrom={duplicateEntry}
              returnedTask={
                returnedTask?.entityType === 'codex_entry' ? returnedTask : null
              }
              onResubmitDone={() => {
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
                setBannerMsg(
                  'Codex item revised & resubmitted to Review Queue!'
                )
              }}
              onSaved={(res) => {
                if (res.queued) {
                  setBannerMsg(
                    res.message ??
                      'Codex item submitted to Review Queue for Lead approval.'
                  )
                } else {
                  setBannerMsg(`Saved "${res.entry?.name ?? 'Codex item'}".`)
                  void refreshGameCodex(selectedGame.id, selectedCategoryId)
                }
              }}
            />
          )}

          {bulkImportOpen && (
            <CodexBulkImportModal
              key={`${selectedGame.id}-${selectedCategoryId}`}
              open={bulkImportOpen}
              onClose={() => setBulkImportOpen(false)}
              gameId={selectedGame.id}
              gameName={selectedGame.name}
              categories={categories}
              initialCategoryId={
                selectedCategoryId === 'all'
                  ? categories[0]?.id ?? ''
                  : selectedCategoryId
              }
              onImported={(msg) => {
                setBannerMsg(msg)
                void refreshGameCodex(selectedGame.id, selectedCategoryId)
              }}
            />
          )}

          <ModalDialog
            open={templateModalOpen}
            onClose={() => setTemplateModalOpen(false)}
            title={`Apply Codex Template Pack (${selectedGame.name})`}
            subtitle="Instantly generate Liquipedia-grade categories & spec fields for this game, then customize freely."
            maxWidth="max-w-2xl"
            footer={
              <>
                <button
                  type="button"
                  onClick={() => setTemplateModalOpen(false)}
                  className="h-10 rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 text-xs font-semibold text-[#F4F1FA]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={applyingPack}
                  onClick={() => void applyTemplatePack()}
                  className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
                >
                  {applyingPack ? 'Applying...' : 'Apply Selected Pack'}
                </button>
              </>
            }
          >
            <div className="space-y-3">
              {CODEX_TEMPLATE_PACKS.map((pack) => {
                const isSelected = selectedPackId === pack.id
                const isRec = pack.recommendedEngines.includes(
                  selectedGame.engineType as never
                )
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelectedPackId(pack.id)}
                    className={`block w-full rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#6B2CD9] bg-[#1A142D]'
                        : 'border-[#3B315E] bg-[#0B0816] hover:border-[#6B2CD9]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#F4F1FA]">
                        {pack.name}
                      </span>
                      {isRec && (
                        <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          Recommended for {selectedGame.shortName}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#A79EC2]">
                      {pack.subtitle}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {pack.categories.map((c) => (
                        <span
                          key={c.slug}
                          className="rounded border border-[#3B315E] bg-[#130F21] px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]"
                        >
                          {c.name} ({c.attributeSchema.length} specs)
                        </span>
                      ))}
                    </div>
                  </button>
                )
              })}

              <label className="inline-flex cursor-pointer items-center gap-2 pt-2 text-xs text-[#C4B5FD]">
                <input
                  type="checkbox"
                  checked={overwriteSchemas}
                  onChange={(e) => setOverwriteSchemas(e.target.checked)}
                  className="accent-[#6B2CD9]"
                />
                <span>
                  Overwrite existing category schemas with the template defaults (your existing items are preserved)
                </span>
              </label>
            </div>
          </ModalDialog>
        </>
      )}
    </div>
  )
}
