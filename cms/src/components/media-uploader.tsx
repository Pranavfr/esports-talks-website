'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Pencil, Search, Trash2, Upload, X } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'

interface StagedFileItem {
  id: string
  file: File
  previewUrl: string
  customName: string
  extension: string
}

export interface MediaAssetRow {
  id: string
  filename: string
  url: string
  folder: string
}

function splitNameAndExt(filename: string): { base: string; ext: string } {
  const match = filename.match(/^(.*?)(\.[a-zA-Z0-9]{1,8})$/)
  if (!match) return { base: filename, ext: '' }
  return { base: match[1] || filename, ext: match[2] }
}

export function MediaUploader({
  onUploaded,
}: {
  onUploaded?: () => void
}) {
  const router = useRouter()
  const [folder, setFolder] = useState('players')
  const [staged, setStaged] = useState<StagedFileItem[]>([])
  const [uploadedAssets, setUploadedAssets] = useState<
    { filename: string; url: string; provider: string }[]
  >([])
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  function onSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files
    if (!fileList || fileList.length === 0) return
    setError(null)

    const items: StagedFileItem[] = Array.from(fileList).map((file, idx) => {
      const { base, ext } = splitNameAndExt(file.name)
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        previewUrl: URL.createObjectURL(file),
        customName: base,
        extension: ext,
      }
    })
    setStaged((prev) => [...prev, ...items])
    e.target.value = ''
  }

  function updateStagedName(id: string, nextName: string) {
    setStaged((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, customName: nextName } : item
      )
    )
  }

  function removeStaged(id: string) {
    setStaged((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((i) => i.id !== id)
    })
  }

  function clearStaged() {
    for (const item of staged) {
      URL.revokeObjectURL(item.previewUrl)
    }
    setStaged([])
  }

  async function onUploadAll() {
    if (staged.length === 0) return
    setUploading(true)
    setError(null)
    const successes: { filename: string; url: string; provider: string }[] = []
    const remaining: StagedFileItem[] = []

    try {
      for (const item of staged) {
        const cleanCustom = item.customName.trim()
        const form = new FormData()
        form.append('file', item.file)
        form.append('folder', folder)
        if (cleanCustom) {
          form.append('customName', `${cleanCustom}${item.extension}`)
        }

        const res = await fetch('/api/media', { method: 'POST', body: form })
        const data = (await res.json()) as {
          error?: string
          asset?: { url: string; provider: string; filename?: string }
        }
        if (!res.ok || !data.asset) {
          setError(data.error ?? `Upload failed for ${item.file.name}`)
          remaining.push(item)
          continue
        }
        URL.revokeObjectURL(item.previewUrl)
        successes.push({
          filename: data.asset.filename ?? `${cleanCustom}${item.extension}`,
          url: data.asset.url,
          provider: data.asset.provider,
        })
      }

      setStaged(remaining)
      if (successes.length > 0) {
        setUploadedAssets(successes)
        onUploaded?.()
        router.refresh()
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Target folder"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="h-11 rounded-lg border border-[#3B305E] bg-[#0B0816] px-3.5 font-mono text-sm text-[#F4F1FA]"
          >
            <option value="players">players/</option>
            <option value="orgs">orgs/</option>
            <option value="teams">teams/</option>
            <option value="creators">creators/</option>
            <option value="games">games/</option>
            <option value="tournaments">tournaments/</option>
            <option value="news">news/</option>
            <option value="banners">banners/</option>
          </select>

          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white transition hover:bg-[#5A22BD]">
            <Upload className="h-4 w-4" />
            <span>Select Photo(s) from Gallery</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={onSelectFiles}
              className="hidden"
            />
          </label>
        </div>

        <span className="font-mono text-xs text-[#A79EC2]">
          Rename photos before uploading so they&apos;re easy to search later
        </span>
      </div>

      {/* Staged Files with Rename Inputs */}
      {staged.length > 0 && (
        <div className="space-y-3 rounded-xl border border-[#6B2CD9]/60 bg-[#0B0816] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
                Ready to Upload ({staged.length}) — Rename Before Saving
              </p>
              <p className="text-[11px] text-[#8B82A8]">
                Give each photo a clear name (e.g. &ldquo;Jonathan Portrait&rdquo;, &ldquo;Team Soul Logo&rdquo;) so you can search it fast in Players, Orgs, or Codex.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearStaged}
                disabled={uploading}
                className="h-9 rounded-lg border border-[#3B315E] px-3 text-xs font-semibold text-[#A79EC2] hover:text-white disabled:opacity-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onUploadAll}
                disabled={uploading}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploading
                    ? 'Uploading to R2...'
                    : `Upload ${staged.length} Photo${staged.length > 1 ? 's' : ''} to R2`}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {staged.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-lg border border-[#3B315E] bg-[#130F21] p-2.5"
              >
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-14 w-14 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1">
                    <input
                      value={item.customName}
                      onChange={(e) =>
                        updateStagedName(item.id, e.target.value)
                      }
                      placeholder="Enter searchable photo name..."
                      className="h-8 min-w-0 flex-1 rounded border border-[#4C4075] bg-[#0B0816] px-2.5 text-xs font-semibold text-[#F4F1FA]"
                    />
                    {item.extension && (
                      <span className="shrink-0 font-mono text-[10px] text-[#8B82A8]">
                        {item.extension}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[10px] text-[#8B82A8]">
                    Original: {item.file.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeStaged(item.id)}
                  title="Remove"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5] hover:bg-[#5B1A29]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
          {error}
        </p>
      )}

      {uploadedAssets.length > 0 && (
        <div className="space-y-2 rounded-lg border border-[#12694A] bg-[#123828] p-4">
          <p className="text-xs font-semibold text-[#6EE7B7]">
            Uploaded {uploadedAssets.length} photo
            {uploadedAssets.length > 1 ? 's' : ''} via{' '}
            {uploadedAssets[0].provider}:
          </p>
          <div className="space-y-1.5">
            {uploadedAssets.map((u, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="shrink-0 text-xs font-semibold text-white">
                  {u.filename}
                </span>
                <input
                  readOnly
                  value={u.url}
                  onClick={(e) => e.currentTarget.select()}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 font-mono text-[11px] text-[#F4F1FA]"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function MediaLibraryBrowser({
  initialAssets,
}: {
  initialAssets: MediaAssetRow[]
}) {
  const [assets, setAssets] = useState(initialAssets)
  const [search, setSearch] = useState('')
  const [folderFilter, setFolderFilter] = useState('all')

  const folders = useMemo(() => {
    const set = new Set<string>()
    for (const a of assets) {
      if (a.folder) set.add(a.folder)
    }
    return Array.from(set).sort()
  }, [assets])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assets.filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false
      if (!q) return true
      return (
        a.filename.toLowerCase().includes(q) ||
        a.folder.toLowerCase().includes(q) ||
        a.url.toLowerCase().includes(q)
      )
    })
  }, [assets, search, folderFilter])

  async function refreshList() {
    const res = await fetch('/api/media')
    if (res.ok) {
      const data = (await res.json()) as { assets?: MediaAssetRow[] }
      if (data.assets) setAssets(data.assets)
    }
  }

  return (
    <div className="space-y-5">
      <MediaUploader onUploaded={() => void refreshList()} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search photos by name or folder..."
              className="h-10 w-full rounded-lg border border-[#3B315E] bg-[#130F21] pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#8B82A8]"
            />
          </div>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
          >
            <option value="all">All Folders ({assets.length})</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}/ ({assets.filter((a) => a.folder === f).length})
              </option>
            ))}
          </select>
        </div>

        <span className="font-mono text-xs text-[#A79EC2]">
          Showing {filtered.length} of {assets.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-10 text-center text-sm text-[#A79EC2]">
          {assets.length === 0
            ? 'No media assets uploaded yet. Select an image above to upload to Cloudflare R2.'
            : 'No photos match your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((asset) => (
            <MediaAssetCard
              key={asset.id}
              asset={asset}
              onRenamed={(nextFilename) =>
                setAssets((prev) =>
                  prev.map((item) =>
                    item.id === asset.id
                      ? { ...item, filename: nextFilename }
                      : item
                  )
                )
              }
              onDeleted={() =>
                setAssets((prev) => prev.filter((item) => item.id !== asset.id))
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function MediaAssetCard({
  asset,
  onRenamed,
  onDeleted,
}: {
  asset: MediaAssetRow
  onRenamed?: (nextFilename: string) => void
  onDeleted?: () => void
}) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(asset.filename)
  const [savingRename, setSavingRename] = useState(false)
  const [renameError, setRenameError] = useState<string | null>(null)

  async function onCopy() {
    await navigator.clipboard.writeText(asset.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  async function onSaveRename(e?: React.FormEvent) {
    if (e) e.preventDefault()
    const clean = renameValue.trim()
    if (!clean) {
      setRenameError('Enter a name')
      return
    }
    setSavingRename(true)
    setRenameError(null)
    try {
      const res = await fetch('/api/media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: asset.id, filename: clean }),
      })
      const data = (await res.json()) as {
        error?: string
        asset?: { filename: string }
      }
      if (!res.ok) {
        setRenameError(data.error ?? 'Failed to rename')
        return
      }
      const nextName = data.asset?.filename ?? clean
      setRenaming(false)
      onRenamed?.(nextName)
      router.refresh()
    } finally {
      setSavingRename(false)
    }
  }

  async function onDelete() {
    setDeleting(true)
    try {
      const res = await fetch('/api/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: asset.id }),
      })
      if (res.ok) {
        setConfirmOpen(false)
        onDeleted?.()
        router.refresh()
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col justify-between rounded-xl border border-[#3B315E] bg-[#130F21] p-4">
        <div>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="block w-full overflow-hidden rounded-lg border border-[#3B315E] bg-[#1A142D]"
          >
            <img
              src={asset.url}
              alt={asset.filename}
              className="h-40 w-full object-cover"
            />
          </button>

          {renaming ? (
            <form onSubmit={onSaveRename} className="mt-3 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  placeholder="Enter photo name..."
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[#6B2CD9] bg-[#0B0816] px-2.5 text-xs font-semibold text-[#F4F1FA]"
                />
                <button
                  type="submit"
                  disabled={savingRename}
                  title="Save name"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6B2CD9] text-white hover:bg-[#5A22BD] disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenaming(false)
                    setRenameValue(asset.filename)
                    setRenameError(null)
                  }}
                  title="Cancel"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#0B0816] text-[#A79EC2] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {renameError && (
                <p className="text-[11px] font-semibold text-[#FCA5A5]">
                  {renameError}
                </p>
              )}
            </form>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2">
              <p
                title={asset.filename}
                className="truncate text-sm font-semibold text-[#F4F1FA]"
              >
                {asset.filename}
              </p>
              <span className="shrink-0 rounded-md bg-[#231B3B] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#C4B5FD]">
                {asset.folder}
              </span>
            </div>
          )}

          <p className="mt-1 truncate font-mono text-xs text-[#A79EC2]">
            {asset.url}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-[#3B315E] pt-3">
          <button
            type="button"
            onClick={onCopy}
            className="h-10 flex-1 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
          >
            {copied ? 'Copied!' : 'Copy URL'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRenameValue(asset.filename)
              setRenameError(null)
              setRenaming(true)
            }}
            title="Rename photo for easier search"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="h-10 rounded-lg bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white"
          >
            Delete
          </button>
        </div>
      </div>

      <ModalDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={asset.filename}
        subtitle={`Folder: ${asset.folder}/ · Cloudflare R2`}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={onCopy}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              {copied ? 'Copied!' : 'Copy Public URL'}
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#130F21] px-5 text-sm font-semibold text-[#F4F1FA] hover:bg-[#2A2146]"
            >
              Close
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-[#3B315E] bg-[#1A142D]">
            <img
              src={asset.url}
              alt={asset.filename}
              className="max-h-96 w-full object-contain"
            />
          </div>
          <input
            readOnly
            value={asset.url}
            onClick={(e) => e.currentTarget.select()}
            className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 font-mono text-xs text-[#F4F1FA]"
          />
        </div>
      </ModalDialog>

      <ModalDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete Media Asset"
        subtitle="This permanently removes the file from Cloudflare R2 and PostgreSQL."
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#130F21] px-5 text-sm font-semibold text-[#F4F1FA] hover:bg-[#2A2146]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onDelete}
              className="h-11 rounded-lg bg-[#B3223A] px-5 text-sm font-semibold text-white hover:bg-[#991B30] disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </>
        }
      >
        <p className="rounded-lg border border-[#3B315E] bg-[#1A142D] p-4 text-sm text-[#F4F1FA]">
          Are you sure you want to delete{' '}
          <span className="font-semibold">{asset.filename}</span>? Any article
          or page referencing its URL will stop loading this image.
        </p>
      </ModalDialog>
    </>
  )
}
