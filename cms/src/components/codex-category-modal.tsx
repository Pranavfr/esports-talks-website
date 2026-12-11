'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import type { CodexFieldDef, CodexFieldType } from '@esportstalks/backend'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import {
  CODEX_ICON_LABELS,
  type CodexCategoryItem,
} from '@/lib/codex-types'

function toFieldKey(label: string): string {
  const camel = label
    .trim()
    .replace(/[^a-zA-Z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) =>
      idx === 0
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join('')
  return camel || 'field'
}

export function CodexCategoryModal({
  open,
  onClose,
  gameId,
  gameName,
  category,
  defaultSortOrder,
  returnedTask,
  onResubmitDone,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  gameId: string
  gameName: string
  category: CodexCategoryItem | null
  defaultSortOrder: number
  returnedTask?: ReturnedReviewTask | null
  onResubmitDone?: () => void
  onSaved: (result: { queued?: boolean; message?: string; category?: CodexCategoryItem }) => void
}) {
  const [name, setName] = useState(category?.name ?? '')
  const [singularName, setSingularName] = useState(
    category?.singularName || 'Item'
  )
  const [slug, setSlug] = useState(category?.slug ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [iconKey, setIconKey] = useState(category?.iconKey || 'box')
  const [accentColor, setAccentColor] = useState(
    category?.accentColor || '#8B5CF6'
  )
  const [subCategoriesText, setSubCategoriesText] = useState(
    (category?.subCategories ?? []).join(', ')
  )
  const [variantColsText, setVariantColsText] = useState(
    category
      ? (category.variantColumns ?? []).join(', ')
      : 'Tier / Variant, Value, Notes'
  )
  const [sortOrder, setSortOrder] = useState(
    category ? (category.sortOrder ?? 0) : defaultSortOrder
  )
  const [isActive, setIsActive] = useState(category?.isActive ?? true)
  const [fields, setFields] = useState<CodexFieldDef[]>(() =>
    category
      ? (category.attributeSchema ?? []).map((f) => ({
          ...f,
          options: f.options ? [...f.options] : undefined,
        }))
      : [
          {
            key: 'primaryStat',
            label: 'Primary Stat',
            type: 'text',
            showInTable: true,
            group: 'Specs',
          },
        ]
  )
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  function addField() {
    const idx = fields.length + 1
    setFields((prev) => [
      ...prev,
      {
        key: `specField${idx}`,
        label: `Spec Field ${idx}`,
        type: 'text',
        showInTable: prev.filter((f) => f.showInTable).length < 5,
        group: 'Specs',
      },
    ])
  }

  function updateField(index: number, patch: Partial<CodexFieldDef>) {
    setFields((prev) =>
      prev.map((f, i) => {
        if (i !== index) return f
        const next = { ...f, ...patch }
        if (
          patch.label !== undefined &&
          (!f.key || f.key.startsWith('specField'))
        ) {
          next.key = toFieldKey(patch.label)
        }
        return next
      })
    )
  }

  function moveField(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= fields.length) return
    setFields((prev) => {
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  function removeField(index: number) {
    setFields((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErrorMsg(null)
    try {
      const cleanedFields = fields
        .map((f) => ({
          ...f,
          key: (f.key || toFieldKey(f.label)).replace(/[^a-zA-Z0-9_]/g, '_'),
          label: f.label.trim(),
          unit: f.unit?.trim() || undefined,
          placeholder: f.placeholder?.trim() || undefined,
          group: f.group?.trim() || undefined,
          options:
            f.type === 'select'
              ? (f.options ?? []).map((o) => o.trim()).filter(Boolean)
              : undefined,
        }))
        .filter((f) => f.key && f.label)

      const payloadBody = {
        id: category?.id,
        gameId,
        slug: slug.trim() || undefined,
        name: name.trim(),
        singularName: singularName.trim() || 'Item',
        description: description.trim() || null,
        iconKey,
        accentColor,
        subCategories: subCategoriesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        variantColumns: variantColsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        attributeSchema: cleanedFields,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: returnedTask.sourceUrl,
          resubmitNote,
        })
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Failed to resubmit category')
          return
        }
        onResubmitDone?.()
        onClose()
        return
      }

      const res = await fetch('/api/codex/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
        category?: CodexCategoryItem
      }
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to save category')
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
        category
          ? `Edit Category Schema: ${category.name}`
          : `New Codex Category (${gameName})`
      }
      subtitle="Define what kind of items live here (Weapons, Vehicles, Throwables, Agents, Items) and customize every spec field."
      maxWidth="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="codex-category-form"
            disabled={saving}
            className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : returnedTask
                ? 'Save & Resubmit'
                : category
                  ? 'Update Category Schema'
                  : 'Create Category'}
          </button>
        </>
      }
    >
      <form
        id="codex-category-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <ReturnedTaskBanner
          task={returnedTask ?? null}
          resubmitNote={resubmitNote}
          onResubmitNoteChange={setResubmitNote}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Category Name *
            </label>
            <input
              required
              placeholder="e.g. Weapons & Guns"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Singular Item Label *
            </label>
            <input
              required
              placeholder="e.g. Weapon"
              value={singularName}
              onChange={(e) => setSingularName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              URL Slug (optional)
            </label>
            <input
              placeholder="auto from name (e.g. weapons)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 font-mono text-xs text-[#F4F1FA]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Icon
            </label>
            <select
              value={iconKey}
              onChange={(e) => setIconKey(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            >
              {CODEX_ICON_LABELS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Accent Color
            </label>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-lg border border-[#4C4075] bg-[#0B0816] p-1"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Sort Order
            </label>
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 font-mono text-sm text-[#F4F1FA]"
            />
          </div>
          <div className="flex items-end pb-2">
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

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            Description
          </label>
          <input
            placeholder="Brief description of what is tracked in this category..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Sub-Categories (comma-separated)
            </label>
            <input
              placeholder="e.g. Assault Rifle, SMG, Sniper, DMR, Shotgun"
              value={subCategoriesText}
              onChange={(e) => setSubCategoriesText(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Variant / Breakdown Table Columns (comma-separated)
            </label>
            <input
              placeholder="e.g. Hit Zone, No Armor, Level 1, Level 2, Level 3"
              value={variantColsText}
              onChange={(e) => setVariantColsText(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
        </div>

        {/* Dynamic Attribute Schema Builder */}
        <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#0B0816] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
                Custom Spec Fields ({fields.length})
              </h3>
              <p className="text-[11px] text-[#A79EC2]">
                These fields automatically build the Add/Edit form and Spec Table columns for items in this category.
              </p>
            </div>
            <button
              type="button"
              onClick={addField}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white hover:bg-[#5A22BD]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Field</span>
            </button>
          </div>

          {fields.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#8B82A8]">
              No custom fields yet. Click &ldquo;Add Field&rdquo; to define attributes like Ammo Type, Damage, Speed, Fuse Time, etc.
            </p>
          ) : (
            <div className="space-y-2.5">
              {fields.map((field, idx) => (
                <div
                  key={`${idx}-${field.key}`}
                  className="rounded-lg border border-[#3B315E] bg-[#130F21] p-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#A79EC2]">
                        Label
                      </label>
                      <input
                        required
                        value={field.label}
                        onChange={(e) =>
                          updateField(idx, { label: e.target.value })
                        }
                        placeholder="e.g. Ammo Type"
                        className="h-9 w-full rounded border border-[#4C4075] bg-[#0B0816] px-2.5 text-xs text-[#F4F1FA]"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#A79EC2]">
                        Key (alphanumeric)
                      </label>
                      <input
                        required
                        value={field.key}
                        onChange={(e) =>
                          updateField(idx, {
                            key: e.target.value.replace(/[^a-zA-Z0-9_]/g, ''),
                          })
                        }
                        placeholder="e.g. ammoType"
                        className="h-9 w-full rounded border border-[#4C4075] bg-[#0B0816] px-2.5 font-mono text-xs text-[#C4B5FD]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#A79EC2]">
                        Type
                      </label>
                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateField(idx, {
                            type: e.target.value as CodexFieldType,
                          })
                        }
                        className="h-9 w-full rounded border border-[#4C4075] bg-[#0B0816] px-2 text-xs text-[#F4F1FA]"
                      >
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                        <option value="select">Dropdown</option>
                        <option value="tags">Tags List</option>
                        <option value="boolean">Yes / No</option>
                        <option value="textarea">Long Text</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#A79EC2]">
                        Unit (opt.)
                      </label>
                      <input
                        value={field.unit ?? ''}
                        onChange={(e) =>
                          updateField(idx, { unit: e.target.value })
                        }
                        placeholder="km/h, m, s"
                        className="h-9 w-full rounded border border-[#4C4075] bg-[#0B0816] px-2.5 text-xs text-[#F4F1FA]"
                      />
                    </div>
                    <div className="flex items-end justify-end gap-1 sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="inline-flex h-9 w-8 items-center justify-center rounded border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:text-white disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        title="Move down"
                        className="inline-flex h-9 w-8 items-center justify-center rounded border border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:text-white disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        title="Remove field"
                        className="inline-flex h-9 w-8 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5] hover:bg-[#5B1A29]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-12">
                    {field.type === 'select' ? (
                      <div className="sm:col-span-6">
                        <input
                          value={(field.options ?? []).join(', ')}
                          onChange={(e) =>
                            updateField(idx, {
                              options: e.target.value
                                .split(',')
                                .map((o) => o.trim()),
                            })
                          }
                          placeholder="Dropdown options (comma-separated, e.g. 5.56mm, 7.62mm, 9mm)"
                          className="h-8 w-full rounded border border-[#3B315E] bg-[#0B0816] px-2.5 text-[11px] text-[#F4F1FA]"
                        />
                      </div>
                    ) : (
                      <div className="sm:col-span-6">
                        <input
                          value={field.placeholder ?? ''}
                          onChange={(e) =>
                            updateField(idx, { placeholder: e.target.value })
                          }
                          placeholder="Placeholder hint (optional)"
                          className="h-8 w-full rounded border border-[#3B315E] bg-[#0B0816] px-2.5 text-[11px] text-[#F4F1FA]"
                        />
                      </div>
                    )}
                    <div className="sm:col-span-3">
                      <input
                        value={field.group ?? ''}
                        onChange={(e) =>
                          updateField(idx, { group: e.target.value })
                        }
                        placeholder="Group (e.g. Ballistics)"
                        className="h-8 w-full rounded border border-[#3B315E] bg-[#0B0816] px-2.5 text-[11px] text-[#F4F1FA]"
                      />
                    </div>
                    <div className="flex items-center gap-3 sm:col-span-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#C4B5FD]">
                        <input
                          type="checkbox"
                          checked={Boolean(field.showInTable)}
                          onChange={(e) =>
                            updateField(idx, { showInTable: e.target.checked })
                          }
                          className="accent-[#6B2CD9]"
                        />
                        <span>In Table</span>
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#A79EC2]">
                        <input
                          type="checkbox"
                          checked={Boolean(field.required)}
                          onChange={(e) =>
                            updateField(idx, { required: e.target.checked })
                          }
                          className="accent-[#6B2CD9]"
                        />
                        <span>Required</span>
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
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
