'use client'

import { useState } from 'react'
import { FolderOpen, Upload } from 'lucide-react'
import { MediaLibraryModal } from '@/components/media-library-modal'

export function ImageUploadField({
  label,
  value,
  onChange,
  folder,
  placeholder = 'https://pub-41cbe1c8c3ba463a8b59e4b9ff211bdf.r2.dev/...',
}: {
  label: string
  value: string
  onChange: (url: string) => void
  folder:
    | 'players'
    | 'teams'
    | 'orgs'
    | 'creators'
    | 'games'
    | 'news'
    | 'banners'
    | 'tournaments'
  placeholder?: string
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [libraryOpen, setLibraryOpen] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('folder', folder)
      const res = await fetch('/api/media', { method: 'POST', body: form })
      const data = (await res.json()) as {
        error?: string
        asset?: { url: string }
      }
      if (!res.ok || !data.asset) {
        setError(data.error ?? 'Upload failed')
        return
      }
      onChange(data.asset.url)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        {value && (
          <img
            src={value}
            alt={label}
            className="h-11 w-11 shrink-0 rounded-lg border border-[#3B315E] bg-[#1A142D] object-cover"
          />
        )}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-11 min-w-0 flex-1 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
        />
        <button
          type="button"
          onClick={() => setLibraryOpen(true)}
          title="Pick from Media Library"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Library</span>
        </button>
        <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3.5 text-xs font-semibold text-white transition hover:bg-[#5A22BD]">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
        </label>
      </div>
      {error && (
        <p className="text-[11px] font-semibold text-[#FCA5A5]">{error}</p>
      )}

      {libraryOpen && (
        <MediaLibraryModal
          open={libraryOpen}
          onClose={() => setLibraryOpen(false)}
          mode="single"
          defaultFolder={folder}
          onSelectSingle={(url) => onChange(url)}
        />
      )}
    </div>
  )
}
