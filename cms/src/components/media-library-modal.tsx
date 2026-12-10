'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Pencil, Search, Upload, X } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'

export interface MediaLibraryAsset {
  id: string
  filename: string
  url: string
  folder: string
}

export function MediaLibraryModal({
  open,
  onClose,
  mode,
  selectedUrls = [],
  defaultFolder = 'players',
  onSelectSingle,
  onToggleMulti,
}: {
  open: boolean
  onClose: () => void
  mode: 'single' | 'multi'
  selectedUrls?: string[]
  defaultFolder?: string
  onSelectSingle?: (url: string) => void
  onToggleMulti?: (url: string) => void
}) {
  const [loading, setLoading] = useState(false)
  const [assets, setAssets] = useState<MediaLibraryAsset[]>([])
  const [search, setSearch] = useState('')
  const [folderFilter, setFolderFilter] = useState('all')

  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameText, setRenameText] = useState('')
  const [savingRename, setSavingRename] = useState(false)

  // Quick upload-with-name directly inside Library modal
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [customName, setCustomName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const res = await fetch('/api/media')
        if (!res.ok) return
        const data = (await res.json()) as { assets?: MediaLibraryAsset[] }
        if (!cancelled) setAssets(data.assets ?? [])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [open])

  const selectedSet = useMemo(() => new Set(selectedUrls), [selectedUrls])

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assets.filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false
      if (!q) return true
      return (
        a.filename.toLowerCase().includes(q) ||
        a.folder.toLowerCase().includes(q)
      )
    })
  }, [assets, search, folderFilter])

  async function handleSaveRename(assetId: string) {
    const clean = renameText.trim()
    if (!clean) return
    setSavingRename(true)
    try {
      const res = await fetch('/api/media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: assetId, filename: clean }),
      })
      if (res.ok) {
        const data = (await res.json()) as { asset?: { filename: string } }
        const nextName = data.asset?.filename ?? clean
        setAssets((prev) =>
          prev.map((a) =>
            a.id === assetId ? { ...a, filename: nextName } : a
          )
        )
        setRenamingId(null)
      }
    } finally {
      setSavingRename(false)
    }
  }

  function onPickUploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const match = file.name.match(/^(.*?)(\.[a-zA-Z0-9]{1,8})$/)
    setPendingFile(file)
    setCustomName(match ? match[1] : file.name)
    setUploadError(null)
    e.target.value = ''
  }

  async function handleQuickUpload() {
    if (!pendingFile) return
    setUploading(true)
    setUploadError(null)
    try {
      const extMatch = pendingFile.name.match(/(\.[a-zA-Z0-9]{1,8})$/)
      const cleanBase = customName.trim()
      const resolvedName = cleanBase
        ? /\.[a-zA-Z0-9]{1,8}$/.test(cleanBase) || !extMatch
          ? cleanBase
          : `${cleanBase}${extMatch[1]}`
        : pendingFile.name

      const form = new FormData()
      form.append('file', pendingFile)
      form.append('folder', folderFilter === 'all' ? defaultFolder : folderFilter)
      if (cleanBase) form.append('customName', resolvedName)

      const res = await fetch('/api/media', { method: 'POST', body: form })
      const data = (await res.json()) as {
        error?: string
        asset?: { url: string; filename?: string }
      }
      if (!res.ok || !data.asset) {
        setUploadError(data.error ?? 'Upload failed')
        return
      }
      setPendingFile(null)
      setCustomName('')

      // Refresh library list and auto-select if single or multi
      const listRes = await fetch('/api/media')
      if (listRes.ok) {
        const listData = (await listRes.json()) as {
          assets?: MediaLibraryAsset[]
        }
        if (listData.assets) setAssets(listData.assets)
      }
      if (mode === 'single') {
        onSelectSingle?.(data.asset.url)
        onClose()
      } else {
        onToggleMulti?.(data.asset.url)
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        mode === 'multi'
          ? 'Add Photos from Media Library'
          : 'Pick Image from Media Library'
      }
      subtitle="Search by photo name, rename existing photos, or upload a new named photo directly."
      maxWidth="max-w-3xl"
      footer={
        mode === 'multi' ? (
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD]"
          >
            Done ({selectedUrls.length} selected)
          </button>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* Search + Folder + Quick Upload */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B82A8]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search photos by name..."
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
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white hover:bg-[#5A22BD]">
            <Upload className="h-3.5 w-3.5" />
            <span>Import &amp; Name</span>
            <input
              type="file"
              accept="image/*"
              onChange={onPickUploadFile}
              className="hidden"
            />
          </label>
        </div>

        {/* Pending Rename-Before-Upload Bar */}
        {pendingFile && (
          <div className="space-y-2 rounded-xl border border-[#6B2CD9] bg-[#1A142D] p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
              Name This Photo Before Uploading ({pendingFile.name})
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Jonathan Portrait"
                className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs font-semibold text-[#F4F1FA]"
              />
              <button
                type="button"
                onClick={() => void handleQuickUpload()}
                disabled={uploading}
                className="h-9 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
              >
                {uploading ? 'Uploading...' : 'Upload & Select'}
              </button>
              <button
                type="button"
                onClick={() => setPendingFile(null)}
                className="h-9 rounded-lg border border-[#3B315E] px-3 text-xs text-[#A79EC2] hover:text-white"
              >
                Cancel
              </button>
            </div>
            {uploadError && (
              <p className="text-[11px] font-semibold text-[#FCA5A5]">
                {uploadError}
              </p>
            )}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-xs text-[#A79EC2]">
            Loading R2 Media Library...
          </p>
        ) : filteredAssets.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#A79EC2]">
            No matching images in Media Library. Click &ldquo;Import &amp; Name&rdquo; to upload one!
          </p>
        ) : (
          <div className="grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
            {filteredAssets.map((asset) => {
              const selected = mode === 'multi' && selectedSet.has(asset.url)
              const isRenaming = renamingId === asset.id
              return (
                <div
                  key={asset.id}
                  className={`group relative overflow-hidden rounded-xl border text-left transition ${
                    selected
                      ? 'border-[#6B2CD9] bg-[#231048] ring-2 ring-[#6B2CD9]'
                      : 'border-[#3B315E] bg-[#0B0816] hover:border-[#6B2CD9]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === 'single') {
                        onSelectSingle?.(asset.url)
                        onClose()
                      } else {
                        onToggleMulti?.(asset.url)
                      }
                    }}
                    className="block w-full"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-[#1A142D]">
                      <img
                        src={asset.url}
                        alt={asset.filename}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </div>
                  </button>

                  {selected && (
                    <span className="pointer-events-none absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#6B2CD9] text-white shadow">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <div className="p-2">
                    {isRenaming ? (
                      <div className="flex items-center gap-1">
                        <input
                          autoFocus
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              void handleSaveRename(asset.id)
                            } else if (e.key === 'Escape') {
                              setRenamingId(null)
                            }
                          }}
                          className="h-7 min-w-0 flex-1 rounded border border-[#6B2CD9] bg-[#130F21] px-1.5 text-[11px] text-[#F4F1FA]"
                        />
                        <button
                          type="button"
                          disabled={savingRename}
                          onClick={() => void handleSaveRename(asset.id)}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#6B2CD9] text-white"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#3B315E] text-[#A79EC2]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (mode === 'single') {
                              onSelectSingle?.(asset.url)
                              onClose()
                            } else {
                              onToggleMulti?.(asset.url)
                            }
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            title={asset.filename}
                            className="truncate text-[11px] font-semibold text-[#F4F1FA]"
                          >
                            {asset.filename}
                          </p>
                          <p className="text-[10px] uppercase text-[#A79EC2]">
                            {asset.folder}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(asset.id)
                            setRenameText(asset.filename)
                          }}
                          title="Rename photo"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#3B315E] bg-[#130F21] text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </ModalDialog>
  )
}
