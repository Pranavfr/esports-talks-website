'use client'

import { useRef, useState } from 'react'
import { Film, Plus, Trash2, Upload, Video } from 'lucide-react'

export interface VideoEmbedItemValue {
  url: string
  title?: string
  caption?: string
}

async function uploadVideoToR2(
  file: File,
  folder: string
): Promise<{ url: string | null; error: string | null }> {
  const body = new FormData()
  body.append('file', file)
  body.append('folder', folder)

  const res = await fetch('/api/media', {
    method: 'POST',
    credentials: 'include',
    body,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.asset?.url) {
    return {
      url: null,
      error: (data?.error as string) || `Failed to upload ${file.name}`,
    }
  }
  return { url: data.asset.url as string, error: null }
}

export function SingleVideoField({
  label,
  value,
  onChange,
  folder = 'videos',
  hint,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  folder?: string
  hint?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploading(true)
    setStatusMsg(null)
    try {
      const { url, error } = await uploadVideoToR2(file, folder)
      if (url) {
        onChange(url)
        setStatusMsg('Uploaded to R2')
      } else if (error) {
        setStatusMsg(error)
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
            <Film className="h-3.5 w-3.5 text-amber-400" />
            <span>{label}</span>
          </label>
          {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
        </div>

        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading video...' : 'Upload MP4 / WebM'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      {statusMsg && (
        <p className="text-[11px] text-amber-300">{statusMsg}</p>
      )}

      <div className="flex items-center gap-2">
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste direct MP4/WebM URL (or upload above)"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear video"
            className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {value && /\.(mp4|webm|mov)(\?.*)?$/i.test(value) && (
        <video
          src={value}
          controls
          muted
          playsInline
          className="mt-2 max-h-40 w-full rounded-lg border border-slate-800 bg-black object-cover"
        />
      )}
    </div>
  )
}

export function VideoCollectionField({
  label,
  value,
  onChange,
  folder = 'videos',
  hint,
}: {
  label: string
  value: VideoEmbedItemValue[]
  onChange: (next: VideoEmbedItemValue[]) => void
  folder?: string
  hint?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [draftUrl, setDraftUrl] = useState('')
  const [draftTitle, setDraftTitle] = useState('')

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return

    setUploading(true)
    setStatusMsg(null)
    const next = [...value]
    let added = 0
    try {
      for (const file of files) {
        const { url, error } = await uploadVideoToR2(file, folder)
        if (url) {
          next.push({
            url,
            title: file.name.replace(/\.[^/.]+$/, '').slice(0, 120),
          })
          added += 1
        } else if (error) {
          setStatusMsg(error)
        }
      }
      onChange(next.slice(0, 24))
      if (added > 0) setStatusMsg(`Uploaded ${added} video(s)`)
    } finally {
      setUploading(false)
    }
  }

  const handleAddUrl = () => {
    const clean = draftUrl.trim()
    if (!clean) return
    onChange([
      ...value,
      {
        url: clean,
        title: draftTitle.trim() || undefined,
      },
    ])
    setDraftUrl('')
    setDraftTitle('')
    setStatusMsg(null)
  }

  const updateItem = (idx: number, patch: Partial<VideoEmbedItemValue>) => {
    onChange(value.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  }

  const removeItem = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
            <Video className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {label} ({value.length}/24)
            </span>
          </label>
          {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
        </div>

        <button
          type="button"
          disabled={uploading || value.length >= 24}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : 'Upload Video(s)'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          multiple
          onChange={handleUpload}
          className="hidden"
        />
      </div>

      {statusMsg && (
        <p className="text-[11px] text-emerald-300">{statusMsg}</p>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <input
          type="text"
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          placeholder="Video title (optional)"
          className="sm:col-span-4 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <input
          type="url"
          value={draftUrl}
          onChange={(e) => setDraftUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAddUrl()
            }
          }}
          placeholder="YouTube, Twitch, Kick, or direct MP4 URL..."
          className="sm:col-span-6 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="button"
          disabled={!draftUrl.trim() || value.length >= 24}
          onClick={handleAddUrl}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 sm:flex-row sm:items-center"
            >
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={item.title ?? ''}
                  onChange={(e) => updateItem(idx, { title: e.target.value })}
                  placeholder="Title (e.g. Grand Finals Fragmovie)"
                  className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="url"
                  value={item.url}
                  onChange={(e) => updateItem(idx, { url: e.target.value })}
                  placeholder="Video URL"
                  className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={item.caption ?? ''}
                  onChange={(e) => updateItem(idx, { caption: e.target.value })}
                  placeholder="Caption or match note (optional)"
                  className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400 placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                title="Remove video"
                className="self-end rounded-lg bg-red-500/15 p-2 text-red-400 hover:bg-red-500/25 sm:self-center"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
