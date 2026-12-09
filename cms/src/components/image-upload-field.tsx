'use client'

import { useMemo, useState } from 'react'
import { FolderOpen, Search, Upload } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'

interface MediaAssetOption {
  id: string
  filename: string
  url: string
  folder: string
}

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
  const [libraryLoading, setLibraryLoading] = useState(false)
  const [assets, setAssets] = useState<MediaAssetOption[]>([])
  const [librarySearch, setLibrarySearch] = useState('')
  const [folderFilter, setFolderFilter] = useState<string>('all')

  async function openLibrary() {
    setLibraryOpen(true)
    setLibraryLoading(true)
    try {
      const res = await fetch('/api/media')
      const data = (await res.json()) as { assets?: MediaAssetOption[] }
      setAssets(data.assets ?? [])
    } finally {
      setLibraryLoading(false)
    }
  }

  const filteredAssets = useMemo(() => {
    const q = librarySearch.trim().toLowerCase()
    return assets.filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false
      if (!q) return true
      return (
        a.filename.toLowerCase().includes(q) ||
        a.folder.toLowerCase().includes(q)
      )
    })
  }, [assets, librarySearch, folderFilter])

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
          onClick={openLibrary}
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

      <ModalDialog
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        title="Pick Image from Media Library"
        subtitle="Select a previously uploaded Cloudflare R2 image"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B82A8]" />
              <input
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search filenames..."
                className="h-9 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-8 pr-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2.5 text-xs text-[#F4F1FA]"
            >
              <option value="all">All Folders</option>
              <option value="players">players</option>
              <option value="orgs">orgs</option>
              <option value="teams">teams</option>
              <option value="games">games</option>
              <option value="creators">creators</option>
              <option value="tournaments">tournaments</option>
              <option value="news">news</option>
              <option value="banners">banners</option>
            </select>
          </div>

          {libraryLoading ? (
            <p className="py-10 text-center text-xs text-[#A79EC2]">
              Loading R2 Media Library...
            </p>
          ) : filteredAssets.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#A79EC2]">
              No matching images in Media Library. Upload one directly!
            </p>
          ) : (
            <div className="grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
              {filteredAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onChange(asset.url)
                    setLibraryOpen(false)
                  }}
                  className="group overflow-hidden rounded-xl border border-[#3B315E] bg-[#0B0816] text-left transition hover:border-[#6B2CD9]"
                >
                  <div className="aspect-square w-full overflow-hidden bg-[#1A142D]">
                    <img
                      src={asset.url}
                      alt={asset.filename}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-semibold text-[#F4F1FA]">
                      {asset.filename}
                    </p>
                    <p className="text-[10px] uppercase text-[#A79EC2]">
                      {asset.folder}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </ModalDialog>
    </div>
  )
}
