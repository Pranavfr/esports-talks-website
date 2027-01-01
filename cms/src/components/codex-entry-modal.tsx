'use client'

import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type {
  CodexExtraSpec,
  CodexFieldDef,
  CodexRequirementItem,
  CodexVariantRow,
  GalleryImageItem,
} from '@esportstalks/backend'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import type { CodexCategoryItem, CodexEntryItem } from '@/lib/codex-types'

const RELATION_PRESETS = [
  'Ammo Required',
  'Attachment Slot',
  'Compatible Attachment',
  'Unlock / Buy Cost',
  'Recipe / Component',
  'Compatible With',
  'Prerequisite',
  'Countered By',
]

export function CodexEntryModal({
  open,
  onClose,
  gameId,
  gameName,
  categories,
  initialCategoryId,
  entry,
  duplicateFrom,
  returnedTask,
  onResubmitDone,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  gameId: string
  gameName: string
  categories: CodexCategoryItem[]
  initialCategoryId: string
  entry: CodexEntryItem | null
  duplicateFrom?: CodexEntryItem | null
  returnedTask?: ReturnedReviewTask | null
  onResubmitDone?: () => void
  onSaved: (result: {
    queued?: boolean
    message?: string
    entry?: CodexEntryItem
  }) => void
}) {
  const src = entry ?? duplicateFrom ?? null
  const fallbackCatId =
    categories.find((c) => c.id === initialCategoryId)?.id ??
    categories[0]?.id ??
    ''

  const [categoryId, setCategoryId] = useState(src?.categoryId ?? fallbackCatId)
  const [name, setName] = useState(
    src ? (entry ? src.name : `${src.name} (Copy)`) : ''
  )
  const [slug, setSlug] = useState(src && entry ? src.slug : '')
  const [subCategory, setSubCategory] = useState(src?.subCategory ?? '')
  const [rarityOrTier, setRarityOrTier] = useState(src?.rarityOrTier ?? '')
  const [patchVersion, setPatchVersion] = useState(src?.patchVersion ?? '')
  const [summary, setSummary] = useState(src?.summary ?? '')
  const [imageUrl, setImageUrl] = useState(src?.imageUrl ?? '')
  const [galleryUrls, setGalleryUrls] = useState<GalleryImageItem[]>(() =>
    Array.isArray(src?.galleryUrls)
      ? src.galleryUrls.map((g) => ({ ...g }))
      : []
  )
  const [tagsText, setTagsText] = useState(() =>
    Array.isArray(src?.tags) ? src.tags.join(', ') : ''
  )
  const [attributes, setAttributes] = useState<Record<string, unknown>>(() =>
    src?.attributes &&
    typeof src.attributes === 'object' &&
    !Array.isArray(src.attributes)
      ? { ...src.attributes }
      : {}
  )
  const [requirements, setRequirements] = useState<CodexRequirementItem[]>(() =>
    Array.isArray(src?.requirements)
      ? src.requirements
          .filter((r) => r && typeof r === 'object')
          .map((r) => ({ ...r }))
      : []
  )
  const [variants, setVariants] = useState<CodexVariantRow[]>(() =>
    Array.isArray(src?.variants)
      ? src.variants
          .filter((v) => v && typeof v === 'object')
          .map((v) => ({
            label: v.label,
            values:
              v.values && typeof v.values === 'object' && !Array.isArray(v.values)
                ? { ...v.values }
                : {},
          }))
      : []
  )
  const [extraSpecs, setExtraSpecs] = useState<CodexExtraSpec[]>(() =>
    Array.isArray(src?.extraSpecs)
      ? src.extraSpecs
          .filter((s) => s && typeof s === 'object')
          .map((s) => ({ ...s }))
      : src?.extraSpecs &&
          typeof src.extraSpecs === 'object' &&
          Array.isArray((src.extraSpecs as Record<string, unknown>).customSpecs)
        ? ((src.extraSpecs as Record<string, unknown>).customSpecs as CodexExtraSpec[])
            .filter((s) => s && typeof s === 'object')
            .map((s) => ({ ...s }))
        : []
  )
  const [heroSkills, setHeroSkills] = useState<
    Array<{
      slot: string
      name: string
      iconUrl: string
      cooldownLabel: string
      costLabel: string
      baseDamage: string
      description: string
      cooldown?: unknown
      cost?: unknown
    }>
  >(() => {
    const es =
      src?.extraSpecs &&
      typeof src.extraSpecs === 'object' &&
      !Array.isArray(src.extraSpecs)
        ? (src.extraSpecs as Record<string, unknown>)
        : null
    const raw = es?.skills ?? es?.abilities
    if (!Array.isArray(raw)) return []
    return raw
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .map((s, idx) => ({
        slot:
          typeof s.slot === 'string' && s.slot.trim()
            ? s.slot
            : idx === 0
              ? 'Passive'
              : `Spell ${idx}`,
        name: typeof s.name === 'string' ? s.name : '',
        iconUrl: typeof s.iconUrl === 'string' ? s.iconUrl : '',
        cooldownLabel:
          typeof s.cooldownLabel === 'string'
            ? s.cooldownLabel
            : Array.isArray(s.cooldown) && s.cooldown.length
              ? `${s.cooldown.join(' / ')}s`
              : s.cooldown != null
                ? String(s.cooldown)
                : '',
        costLabel:
          typeof s.costLabel === 'string'
            ? s.costLabel
            : Array.isArray(s.cost) && s.cost.length
              ? s.cost.join(' / ')
              : s.cost != null
                ? String(s.cost)
                : '',
        baseDamage: typeof s.baseDamage === 'string' ? s.baseDamage : '',
        description: typeof s.description === 'string' ? s.description : '',
        cooldown: s.cooldown,
        cost: s.cost,
      }))
  })
  const [descriptionMarkdown, setDescriptionMarkdown] = useState(
    src?.descriptionMarkdown ?? ''
  )
  const [sourceUrl, setSourceUrl] = useState(src?.sourceUrl ?? '')
  const [sortOrder, setSortOrder] = useState(src?.sortOrder ?? 0)
  const [isActive, setIsActive] = useState(src?.isActive ?? true)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? categories[0] ?? null,
    [categories, categoryId]
  )

  const groupedFields = useMemo(() => {
    const schema = activeCategory?.attributeSchema ?? []
    const groups = new Map<string, CodexFieldDef[]>()
    for (const f of schema) {
      const groupName = f.group?.trim() || 'Specifications'
      const list = groups.get(groupName) ?? []
      list.push(f)
      groups.set(groupName, list)
    }
    return Array.from(groups.entries())
  }, [activeCategory])

  const variantCols = useMemo(() => {
    const cols = activeCategory?.variantColumns ?? []
    return cols.length > 1 ? cols.slice(1) : ['Value', 'Notes']
  }, [activeCategory])

  const variantRowLabelHeader = useMemo(() => {
    const cols = activeCategory?.variantColumns ?? []
    return cols[0] || 'Variant / Level'
  }, [activeCategory])

  function setAttr(key: string, val: unknown) {
    setAttributes((prev) => ({ ...prev, [key]: val }))
  }

  function addRequirement(presetRelation?: string) {
    setRequirements((prev) => [
      ...prev,
      {
        relation: presetRelation || 'Requires',
        item: '',
        detail: '',
      },
    ])
  }

  function addVariantRow() {
    const emptyVals: Record<string, string> = {}
    for (const col of variantCols) emptyVals[col] = ''
    setVariants((prev) => [...prev, { label: '', values: emptyVals }])
  }

  function addExtraSpec() {
    setExtraSpecs((prev) => [...prev, { label: '', value: '' }])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!categoryId) {
      setErrorMsg('Please select a category first.')
      return
    }
    setSaving(true)
    setErrorMsg(null)
    try {
      const cleanedAttributes: Record<string, unknown> = { ...attributes }
      for (const f of activeCategory?.attributeSchema ?? []) {
        const raw = cleanedAttributes[f.key]
        if (f.type === 'number') {
          if (raw === '' || raw === null || raw === undefined) {
            delete cleanedAttributes[f.key]
          } else {
            const num = Number(raw)
            cleanedAttributes[f.key] = Number.isNaN(num) ? raw : num
          }
        } else if (f.type === 'tags') {
          if (typeof raw === 'string') {
            cleanedAttributes[f.key] = raw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          }
        } else if (f.type === 'boolean') {
          cleanedAttributes[f.key] = Boolean(raw)
        }
      }

      const payloadBody = {
        id: entry?.id,
        gameId,
        categoryId,
        slug: slug.trim() || undefined,
        name: name.trim(),
        subCategory: subCategory.trim() || null,
        rarityOrTier: rarityOrTier.trim() || null,
        patchVersion: patchVersion.trim() || null,
        summary: summary.trim() || null,
        descriptionMarkdown: descriptionMarkdown.trim() || null,
        imageUrl: imageUrl.trim() || null,
        galleryUrls,
        tags: tagsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        attributes: cleanedAttributes,
        requirements: requirements
          .map((r) => ({
            relation: r.relation.trim(),
            item: r.item.trim(),
            detail: r.detail?.trim() || undefined,
          }))
          .filter((r) => r.relation && r.item),
        variants: variants
          .map((v) => ({
            label: v.label.trim(),
            values: v.values ?? {},
          }))
          .filter((v) => v.label),
        extraSpecs: (() => {
          const cleanedCustom = extraSpecs
            .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
            .filter((s) => s.label && s.value)
          const cleanedSkills = heroSkills
            .map((s) => ({
              slot: s.slot.trim() || undefined,
              name: s.name.trim(),
              iconUrl: s.iconUrl.trim() || null,
              cooldownLabel: s.cooldownLabel.trim() || null,
              costLabel: s.costLabel.trim() || null,
              baseDamage: s.baseDamage.trim() || null,
              description: s.description.trim() || '',
              ...(s.cooldown !== undefined ? { cooldown: s.cooldown } : {}),
              ...(s.cost !== undefined ? { cost: s.cost } : {}),
            }))
            .filter((s) => s.name || s.iconUrl || s.description)
          const origObj =
            src?.extraSpecs &&
            typeof src.extraSpecs === 'object' &&
            !Array.isArray(src.extraSpecs)
              ? (src.extraSpecs as Record<string, unknown>)
              : null
          if (origObj) {
            return {
              ...origObj,
              skills: cleanedSkills,
              ...(cleanedCustom.length ? { customSpecs: cleanedCustom } : {}),
            }
          }
          if (cleanedSkills.length > 0) {
            return {
              skills: cleanedSkills,
              ...(cleanedCustom.length ? { customSpecs: cleanedCustom } : {}),
            }
          }
          return cleanedCustom
        })(),
        sourceUrl: sourceUrl.trim() || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: sourceUrl.trim() || returnedTask.sourceUrl || null,
          resubmitNote,
        })
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Failed to resubmit codex item')
          return
        }
        onResubmitDone?.()
        onClose()
        return
      }

      const res = await fetch('/api/codex/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
        entry?: CodexEntryItem
      }
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to save codex item')
        return
      }
      onSaved(data)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        entry
          ? `Edit ${activeCategory?.singularName ?? 'Item'}: ${entry.name}`
          : `Add ${activeCategory?.singularName ?? 'Item'} (${gameName})`
      }
      subtitle="Enter complete Liquipedia-grade details: specs, ammo/attachment requirements, multi-level tables, notes, and source URL."
      maxWidth="max-w-4xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-4 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="codex-entry-form"
            disabled={saving}
            className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : returnedTask
                ? 'Save & Resubmit'
                : entry
                  ? 'Save Changes'
                  : `Create ${activeCategory?.singularName ?? 'Item'}`}
          </button>
        </>
      }
    >
      <form
        id="codex-entry-form"
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <ReturnedTaskBanner
          task={returnedTask ?? null}
          resubmitNote={resubmitNote}
          onResubmitNoteChange={setResubmitNote}
        />
        {/* Core Identity */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
            1. Core Identity
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Name *
              </label>
              <input
                required
                placeholder="e.g. M416, UAZ, Smoke Grenade, Vandal"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                URL Slug (optional)
              </label>
              <input
                placeholder="auto from name"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 font-mono text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Sub-Category / Class
              </label>
              <input
                list="codex-subcat-list"
                placeholder="e.g. Assault Rifle, 4-Seater SUV, Smoke"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              />
              <datalist id="codex-subcat-list">
                {(activeCategory?.subCategories ?? []).map((sc) => (
                  <option key={sc} value={sc} />
                ))}
              </datalist>
              {(activeCategory?.subCategories ?? []).length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {activeCategory!.subCategories.slice(0, 6).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setSubCategory(sc)}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                        subCategory === sc
                          ? 'bg-[#6B2CD9] text-white'
                          : 'bg-[#16161F] text-[#9A96A8] hover:text-white'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Rarity / Tier / Cost
              </label>
              <input
                placeholder="e.g. World Spawn, Air Drop, 2900 Credits"
                value={rarityOrTier}
                onChange={(e) => setRarityOrTier(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Patch Version
              </label>
              <input
                placeholder="e.g. BGMI 3.5 / Patch 9.10"
                value={patchVersion}
                onChange={(e) => setPatchVersion(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Short Summary
              </label>
              <input
                placeholder="Quick 1-line summary shown on cards..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Tags (comma-separated)
              </label>
              <input
                placeholder="e.g. Full-Auto, Meta, Erangel, Smoke"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          <ImageUploadField
            label="Item / Weapon / Vehicle Image (R2)"
            value={imageUrl}
            onChange={setImageUrl}
            folder="games"
          />

          <GalleryUploadField
            label="Item Photo Gallery (Skins, Angles, In-Game Screenshots)"
            value={galleryUrls}
            onChange={setGalleryUrls}
            folder="games"
          />
        </div>

        {/* Dynamic Category Schema Fields */}
        {groupedFields.length > 0 && (
          <div className="space-y-4 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
              2. {activeCategory?.name ?? 'Category'} Specifications
            </h3>
            {groupedFields.map(([groupName, groupFields]) => (
              <div key={groupName} className="space-y-2.5">
                <p className="border-b border-[#24242F]/60 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
                  {groupName}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {groupFields.map((field) => {
                    const val = attributes[field.key]
                    if (field.type === 'boolean') {
                      return (
                        <div
                          key={field.key}
                          className="flex items-center rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-2.5"
                        >
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#F4F1FA]">
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) =>
                                setAttr(field.key, e.target.checked)
                              }
                              className="h-4 w-4 accent-[#6B2CD9]"
                            />
                            <span>{field.label}</span>
                          </label>
                        </div>
                      )
                    }

                    if (field.type === 'textarea') {
                      return (
                        <div
                          key={field.key}
                          className="sm:col-span-2 lg:col-span-3"
                        >
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                            {field.label}
                            {field.required ? ' *' : ''}
                          </label>
                          <textarea
                            rows={2}
                            required={Boolean(field.required)}
                            placeholder={field.placeholder}
                            value={typeof val === 'string' ? val : ''}
                            onChange={(e) => setAttr(field.key, e.target.value)}
                            className="w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] p-2.5 text-xs text-[#F4F1FA]"
                          />
                        </div>
                      )
                    }

                    const displayTagsValue = Array.isArray(val)
                      ? val.join(', ')
                      : typeof val === 'string'
                        ? val
                        : ''

                    return (
                      <div key={field.key}>
                        <label className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                          <span>
                            {field.label}
                            {field.required ? ' *' : ''}
                          </span>
                          {field.unit && (
                            <span className="font-mono text-[10px] text-[#C4B5FD]">
                              ({field.unit})
                            </span>
                          )}
                        </label>
                        {field.type === 'select' ? (
                          <select
                            required={Boolean(field.required)}
                            value={typeof val === 'string' ? val : ''}
                            onChange={(e) => setAttr(field.key, e.target.value)}
                            className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
                          >
                            <option value="">Select...</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'number' ? (
                          <input
                            type="number"
                            step="any"
                            required={Boolean(field.required)}
                            placeholder={field.placeholder}
                            value={
                              val === undefined || val === null
                                ? ''
                                : String(val)
                            }
                            onChange={(e) => setAttr(field.key, e.target.value)}
                            className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 font-mono text-xs text-[#F4F1FA]"
                          />
                        ) : (
                          <input
                            required={Boolean(field.required)}
                            placeholder={
                              field.placeholder ??
                              (field.type === 'tags'
                                ? 'Comma-separated values'
                                : '')
                            }
                            value={
                              field.type === 'tags'
                                ? displayTagsValue
                                : val === undefined || val === null
                                  ? ''
                                  : String(val)
                            }
                            onChange={(e) => setAttr(field.key, e.target.value)}
                            className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Requirements & Compatibility */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
                3. Requirements, Ammo &amp; Compatibility
              </h3>
              <p className="text-[11px] text-[#9A96A8]">
                Specify what ammo, attachments, fuel, crafting materials, or prerequisites this item uses or requires.
              </p>
            </div>
            <button
              type="button"
              onClick={() => addRequirement()}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white hover:bg-[#5A22BD]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Requirement</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {RELATION_PRESETS.map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => addRequirement(rel)}
                className="rounded-md border border-[#24242F] bg-[#0F0F15] px-2 py-1 text-[10px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
              >
                + {rel}
              </button>
            ))}
          </div>

          {requirements.length > 0 && (
            <div className="space-y-2">
              {requirements.map((req, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-[#24242F] bg-[#0F0F15] p-2.5 sm:grid-cols-12"
                >
                  <input
                    placeholder="Type (e.g. Ammo Required)"
                    value={req.relation}
                    onChange={(e) =>
                      setRequirements((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, relation: e.target.value } : r
                        )
                      )
                    }
                    className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs text-[#C4B5FD] sm:col-span-3"
                  />
                  <input
                    placeholder="Item / Material (e.g. 5.56mm, Compensator)"
                    value={req.item}
                    onChange={(e) =>
                      setRequirements((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, item: e.target.value } : r
                        )
                      )
                    }
                    className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs font-semibold text-[#F4F1FA] sm:col-span-4"
                  />
                  <input
                    placeholder="Details / Notes (optional, e.g. 30 base / 40 ext)"
                    value={req.detail ?? ''}
                    onChange={(e) =>
                      setRequirements((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, detail: e.target.value } : r
                        )
                      )
                    }
                    className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs text-[#9A96A8] sm:col-span-4"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setRequirements((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="inline-flex h-9 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5] hover:bg-[#5B1A29] sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Multi-Level / Damage / Ability Table */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
                4. Detailed Breakdown Table (Damage / Levels / Abilities)
              </h3>
              <p className="text-[11px] text-[#9A96A8]">
                Optional multi-row table (e.g. Head/Body damage vs Armor Lv.1–3, Agent Q/E/C/X abilities, or Vehicle variants).
              </p>
            </div>
            <button
              type="button"
              onClick={addVariantRow}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Row</span>
            </button>
          </div>

          {variants.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-[#24242F]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#24242F] bg-[#16161F] text-[10px] font-bold uppercase text-[#9A96A8]">
                  <tr>
                    <th className="px-3 py-2">{variantRowLabelHeader}</th>
                    {variantCols.map((col) => (
                      <th key={col} className="px-3 py-2">
                        {col}
                      </th>
                    ))}
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24242F] bg-[#0F0F15]">
                  {variants.map((row, idx) => (
                    <tr key={idx}>
                      <td className="p-2">
                        <input
                          placeholder={variantRowLabelHeader}
                          value={row.label}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((v, i) =>
                                i === idx ? { ...v, label: e.target.value } : v
                              )
                            )
                          }
                          className="h-8 w-full rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2 text-xs font-semibold text-[#F4F1FA]"
                        />
                      </td>
                      {variantCols.map((col) => (
                        <td key={col} className="p-2">
                          <input
                            placeholder={col}
                            value={row.values?.[col] ?? ''}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((v, i) =>
                                  i === idx
                                    ? {
                                        ...v,
                                        values: {
                                          ...(v.values ?? {}),
                                          [col]: e.target.value,
                                        },
                                      }
                                    : v
                                )
                              )
                            }
                            className="h-8 w-full rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2 text-xs text-[#F4F1FA]"
                          />
                        </td>
                      ))}
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setVariants((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Hero Spells & Abilities (with image, slot, cooldown, cost, base damage) */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
                Spells &amp; Abilities (Hero / Agent Skills)
              </h3>
              <p className="text-[11px] text-[#9A96A8]">
                Add spell icon image, slot (Passive / Spell 1 / Spell 2 / Spell 3), cooldown, cost, base damage, and description.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setHeroSkills((prev) => [
                  ...prev,
                  {
                    slot: prev.length === 0 ? 'Passive' : `Spell ${prev.length}`,
                    name: '',
                    iconUrl: '',
                    cooldownLabel: '',
                    costLabel: '',
                    baseDamage: '',
                    description: '',
                  },
                ])
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Spell</span>
            </button>
          </div>
          {heroSkills.length === 0 ? (
            <p className="text-xs italic text-[#7E7699]">
              No spells added yet. Click &ldquo;Add Spell&rdquo; for heroes/agents (MLBB, Honor of Kings, LoL, Dota 2, etc.).
            </p>
          ) : (
            <div className="space-y-3">
              {heroSkills.map((sk, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-[#24242F] bg-[#0F0F15] p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-12">
                      <select
                        value={sk.slot}
                        onChange={(e) =>
                          setHeroSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, slot: e.target.value } : item
                            )
                          )
                        }
                        className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2 text-xs text-[#C4B5FD] sm:col-span-3"
                      >
                        <option value="Passive">Passive</option>
                        <option value="Spell 1">Spell 1</option>
                        <option value="Spell 2">Spell 2</option>
                        <option value="Spell 3 (Ultimate)">Spell 3 (Ultimate)</option>
                        <option value="Spell 4">Spell 4</option>
                      </select>
                      <input
                        placeholder="Spell Name (e.g. Love Waves)"
                        value={sk.name}
                        onChange={(e) =>
                          setHeroSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA] sm:col-span-5"
                      />
                      <input
                        placeholder="Cooldown (e.g. 2s)"
                        value={sk.cooldownLabel}
                        onChange={(e) =>
                          setHeroSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, cooldownLabel: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA] sm:col-span-2"
                      />
                      <input
                        placeholder="Cost (e.g. 60)"
                        value={sk.costLabel}
                        onChange={(e) =>
                          setHeroSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, costLabel: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA] sm:col-span-2"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroSkills((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove spell"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <ImageUploadField
                        label="Spell Icon Image"
                        value={sk.iconUrl}
                        onChange={(url) =>
                          setHeroSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, iconUrl: url } : item
                            )
                          )
                        }
                        folder="games"
                        placeholder="https://... (or upload from Media Library)"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                        Base Damage / Shield
                      </label>
                      <input
                        placeholder="e.g. 170 (+0.8 Total Magic Power) Magic Damage"
                        value={sk.baseDamage}
                        onChange={(e) =>
                          setHeroSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, baseDamage: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 w-full rounded border border-[#2E2E3D] bg-[#0A0A0F] px-2.5 text-xs text-[#F4F1FA]"
                      />
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Spell description / effects..."
                    value={sk.description}
                    onChange={(e) =>
                      setHeroSkills((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, description: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-full rounded border border-[#2E2E3D] bg-[#0A0A0F] p-2 text-xs text-[#F4F1FA]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Extra Custom Key-Value Specs */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
                5. Extra Custom Key-Value Specs
              </h3>
              <p className="text-[11px] text-[#9A96A8]">
                Add any unique detail specific to this item without changing the category schema.
              </p>
            </div>
            <button
              type="button"
              onClick={addExtraSpec}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Custom Spec</span>
            </button>
          </div>
          {extraSpecs.length > 0 && (
            <div className="space-y-2">
              {extraSpecs.map((spec, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12"
                >
                  <input
                    placeholder="Label (e.g. Sound Range)"
                    value={spec.label}
                    onChange={(e) =>
                      setExtraSpecs((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, label: e.target.value } : s
                        )
                      )
                    }
                    className="h-9 rounded border border-[#2E2E3D] bg-[#0F0F15] px-2.5 text-xs text-[#C4B5FD] sm:col-span-5"
                  />
                  <input
                    placeholder="Value (e.g. 400m unsuppressed / 100m suppressed)"
                    value={spec.value}
                    onChange={(e) =>
                      setExtraSpecs((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, value: e.target.value } : s
                        )
                      )
                    }
                    className="h-9 rounded border border-[#2E2E3D] bg-[#0F0F15] px-2.5 text-xs text-[#F4F1FA] sm:col-span-6"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExtraSpecs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex h-9 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5] sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mechanics Markdown + Proof URL */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
            6. Mechanics, Tips &amp; Source Proof
          </h3>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Detailed Wiki Notes / Mechanics / Patch History (Markdown)
            </label>
            <textarea
              rows={4}
              placeholder="Write recoil behavior, pro usage tips, spawn notes, or patch changes..."
              value={descriptionMarkdown}
              onChange={(e) => setDescriptionMarkdown(e.target.value)}
              className="w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] p-3 text-xs text-[#F4F1FA]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Source / Liquipedia Reference URL
              </label>
              <input
                type="url"
                placeholder="https://liquipedia.net/..."
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Sort Order
              </label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0F0F15] px-3 font-mono text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="flex items-end pb-2 sm:col-span-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#F4F1FA]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#6B2CD9]"
                />
                <span>Active / Public</span>
              </label>
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
            {errorMsg}
          </p>
        )}
      </form>
    </ModalDialog>
  )
}
