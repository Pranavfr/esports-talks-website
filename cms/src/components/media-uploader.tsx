'use client'

import { useState } from 'react'

export function MediaUploader() {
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
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
      <div className="flex flex-wrap items-center gap-4">
        <select
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
        >
          <option value="news">news/</option>
          <option value="teams">teams/</option>
          <option value="players">players/</option>
          <option value="banners">banners/</option>
          <option value="tournaments">tournaments/</option>
        </select>

        <label className="cursor-pointer rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500">
          {uploading ? 'Uploading...' : 'Select Image to Upload'}
          <input
            type="file"
            accept="image/*"
            onChange={onUpload}
            className="hidden"
          />
        </label>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      {uploadedUrl && (
        <div className="space-y-2 rounded-xl border border-purple-400/30 bg-[#080412] p-4">
          <p className="text-xs font-bold text-emerald-400">
            Uploaded via {provider} — Copy URL below to use in any page or
            article:
          </p>
          <input
            readOnly
            value={uploadedUrl}
            onClick={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-purple-500/25 bg-black/50 px-3 py-2 font-mono text-xs text-purple-200"
          />
        </div>
      )}
    </div>
  )
}
