'use client'

import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  FolderOpen,
  Images,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import type { GalleryImageItem } from '@esportstalks/backend'
import { MediaLibraryModal } from '@/components/media-library-modal'

export function GalleryUploadField({
  label = 'Photo Gallery (Optional — Additional Photos)',
  value,
  onChange,
  folder,
}: {
  label?: string
  value: GalleryImageItem[]
  onChange: (next: GalleryImageItem[]) => void
  folder:
    | 'players'
    | 'teams'
    | 'orgs'
    | 'creators'
    | 'games'
    | 'news'
    | 'banners'
    | 'tournaments'
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [libraryOpen, setLibraryOpen] = useState(false)

  const existingUrls = useMemo(
    () => new Set(value.map((item) => item.url)),
    [value]
  )

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files
    if (!fileList || fileList.length === 0) return
    const files = Array.from(fileList)
    setUploading(true)
    setError(null)
    try {
      const uploadedItems: GalleryImageItem[] = []
      for (const file of files) {
        const form = new FormData()
        form.append('file', file)
        form.append('folder', folder)
        const res = await fetch('/api/media', { method: 'POST', body: form })
        const data = (await res.json()) as {
          error?: string
          asset?: { url: string }
        }
        if (!res.ok || !data.asset) {
          setError(data.error ?? `Upload failed for ${file.name}`)
          continue
        }
        if (!existingUrls.has(data.asset.url)) {
          uploadedItems.push({ url: data.asset.url })
        }
      }
      if (uploadedItems.length > 0) {
        onChange([...value, ...uploadedItems])
      }
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  function handleAddUrl() {
    const clean = urlInput.trim()
    if (!clean) return
    if (
      !clean.startsWith('http://') &&
      !clean.startsWith('https://') &&
      !clean.startsWith('/')
    ) {
      setError('Image URL must start with http://, https://, or /')
      return
    }
    setError(null)
    if (!existingUrls.has(clean)) {
      onChange([...value, { url: clean }])
    }
    setUrlInput('')
  }

  function toggleLibraryUrl(url: string) {
    if (existingUrls.has(url)) {
      onChange(value.filter((item) => item.url !== url))
    } else {
      onChange([...value, { url }])
    }
  }

  function updateCaption(index: number, caption: string) {
    onChange(
      value.map((item, i) =>
        i === index ? { ...item, caption: caption || undefined } : item
      )
    )
  }

  function moveItem(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= value.length) return
    const next = [...value]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  function removeItem(index: number) {
    onChange(value.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-[#3B315E] bg-[#0B0816] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Images className="h-3.5 w-3.5 text-[#C4B5FD]" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            {label} ({value.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-2.5 text-[11px] font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Library</span>
          </button>

          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3 text-[11px] font-semibold text-white transition hover:bg-[#5A22BD]">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFiles}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Paste URL input */}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B82A8]" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddUrl()
              }
            }}
            placeholder="Or paste an image URL and click Add..."
            className="h-9 w-full rounded-lg border border-[#3B305E] bg-[#130F21] pl-8 pr-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>

      {error && (
        <p className="text-[11px] font-semibold text-[#FCA5A5]">{error}</p>
      )}

      {value.length === 0 ? (
        <p className="py-2 text-center text-[11px] text-[#8B82A8]">
          No gallery photos added yet. Your main profile/logo/banner photo stays untouched above.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {value.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              className="group flex flex-col justify-between overflow-hidden rounded-lg border border-[#3B315E] bg-[#130F21]"
            >
              <div className="relative h-24 w-full bg-[#090414]">
                <img
                  src={item.url}
                  alt={item.caption || `Gallery photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute right-1 top-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    title="Move left"
                    className="inline-flex h-6 w-6 items-center justify-center rounded bg-black/70 text-white hover:bg-[#6B2CD9] disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === value.length - 1}
                    title="Move right"
                    className="inline-flex h-6 w-6 items-center justify-center rounded bg-black/70 text-white hover:bg-[#6B2CD9] disabled:opacity-35"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    title="Remove photo"
                    className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#7F1D1D]/90 text-[#FCA5A5] hover:bg-[#991B1B]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <div className="p-1.5">
                <input
                  value={item.caption ?? ''}
                  onChange={(e) => updateCaption(idx, e.target.value)}
                  placeholder="Caption (optional)"
                  className="h-7 w-full rounded border border-[#3B315E] bg-[#0B0816] px-2 text-[11px] text-[#F4F1FA] placeholder-[#8B82A8]"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {libraryOpen && (
        <MediaLibraryModal
          open={libraryOpen}
          onClose={() => setLibraryOpen(false)}
          mode="multi"
          selectedUrls={value.map((item) => item.url)}
          defaultFolder={folder}
          onToggleMulti={toggleLibraryUrl}
        />
      )}
    </div>
  )
}
