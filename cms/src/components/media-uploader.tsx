'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ModalDialog } from '@/components/ui/modal-dialog'

export function MediaUploader() {
  const router = useRouter()
  const [folder, setFolder] = useState('news')
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)
  const [provider, setProvider] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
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
        asset?: { url: string; provider: string }
      }
      if (!res.ok || !data.asset) {
        setError(data.error ?? 'Upload failed')
        return
      }
      setUploadedUrl(data.asset.url)
      setProvider(data.asset.provider)
      router.refresh()
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Target folder"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="h-11 rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 font-mono text-sm text-[#1A1233]"
          >
            <option value="news">news/</option>
            <option value="teams">teams/</option>
            <option value="players">players/</option>
            <option value="banners">banners/</option>
            <option value="tournaments">tournaments/</option>
          </select>

          <label className="inline-flex h-11 cursor-pointer items-center rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white transition hover:bg-[#5A22BD]">
            {uploading ? 'Uploading to R2...' : 'Select Image to Upload'}
            <input
              type="file"
              accept="image/*"
              onChange={onUpload}
              className="hidden"
            />
          </label>
        </div>

        <span className="font-mono text-xs text-[#5C5575]">
          Direct upload to Cloudflare R2
        </span>
      </div>

      {error && (
        <p className="rounded-lg border border-[#B3223A] bg-[#FBE0E4] px-3.5 py-2.5 text-xs font-semibold text-[#B3223A]">
          {error}
        </p>
      )}

      {uploadedUrl && (
        <div className="space-y-2 rounded-lg border border-[#12694A] bg-[#DDF3E8] p-4">
          <p className="text-xs font-semibold text-[#12694A]">
            Uploaded via {provider} — Copy public URL below:
          </p>
          <input
            readOnly
            value={uploadedUrl}
            onClick={(e) => e.currentTarget.select()}
            className="h-11 w-full rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 font-mono text-xs text-[#1A1233]"
          />
        </div>
      )}
    </div>
  )
}

export function MediaAssetCard({
  asset,
}: {
  asset: { id: string; filename: string; url: string; folder: string }
}) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  async function onCopy() {
    await navigator.clipboard.writeText(asset.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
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
        router.refresh()
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col justify-between rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4">
        <div>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="block w-full overflow-hidden rounded-lg border border-[#DCD6EC] bg-[#F5F3FA]"
          >
            <img
              src={asset.url}
              alt={asset.filename}
              className="h-40 w-full object-cover"
            />
          </button>
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-[#1A1233]">
              {asset.filename}
            </p>
            <span className="shrink-0 rounded-md bg-[#EEE7FB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#6B2CD9]">
              {asset.folder}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-xs text-[#5C5575]">
            {asset.url}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-[#DCD6EC] pt-3">
          <button
            type="button"
            onClick={onCopy}
            className="h-11 flex-1 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB]"
          >
            {copied ? 'Copied!' : 'Copy URL'}
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-11 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB]"
          >
            View
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="h-11 rounded-lg bg-[#FBE0E4] px-3 text-xs font-semibold text-[#B3223A] transition hover:bg-[#B3223A] hover:text-white"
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
              className="h-11 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#1A1233] hover:bg-[#EEE7FB]"
            >
              Close
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-[#DCD6EC] bg-[#F5F3FA]">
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
            className="h-11 w-full rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 font-mono text-xs text-[#1A1233]"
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
              className="h-11 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#1A1233] hover:bg-[#EEE7FB]"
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
        <p className="rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] p-4 text-sm text-[#1A1233]">
          Are you sure you want to delete{' '}
          <span className="font-semibold">{asset.filename}</span>? Any article
          or page referencing its URL will stop loading this image.
        </p>
      </ModalDialog>
    </>
  )
}
