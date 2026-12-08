'use client'

import { useState } from 'react'
import type { DemoArticle, DemoGame } from '@esportstalks/backend'

export function NewsEditor({
  initialArticles,
  games,
}: {
  initialArticles: DemoArticle[]
  games: DemoGame[]
}) {
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [contentMarkdown, setContentMarkdown] = useState('')
  const [category, setCategory] = useState('News')
  const [gameSlug, setGameSlug] = useState(games[0]?.slug ?? 'bgmi')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [uploadingCover, setUploadingCover] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  async function onCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingCover(true)
    setStatusMsg(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('folder', 'news')
      const res = await fetch('/api/media', { method: 'POST', body: form })
      const data = (await res.json()) as {
        error?: string
        asset?: { url: string }
      }
      if (!res.ok || !data.asset) {
        setStatusMsg(data.error ?? 'Cover upload failed')
        return
      }
      setCoverImageUrl(data.asset.url)
    } finally {
      setUploadingCover(false)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatusMsg(null)
    const res = await fetch('/api/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title,
        excerpt,
        contentMarkdown,
        category,
        gameSlug,
        coverImageUrl,
        status: 'published',
      }),
    })
    const data = (await res.json()) as {
      error?: string
      slug?: string
      queuedForReview?: boolean
    }
    setStatusMsg(
      res.ok
        ? data.queuedForReview
          ? `Saved /news/${data.slug} & submitted to Review Queue for editor approval!`
          : `Published /news/${data.slug}!`
        : data.error ?? 'Failed'
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-2 rounded-xl border border-[#2A2244] bg-[#130F21] p-4">
        <p className="text-xs font-bold uppercase text-[#C4B5FD]">
          Recent Articles ({initialArticles.length})
        </p>
        {initialArticles.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              setSlug(a.slug)
              setTitle(a.title)
              setExcerpt(a.excerpt)
              setContentMarkdown(a.contentMarkdown)
              setCategory(a.category)
              setGameSlug(a.gameSlug ?? 'bgmi')
              setCoverImageUrl(a.coverImageUrl ?? '')
            }}
            className="block w-full rounded-lg border border-[#2A2244] bg-[#130F21] p-3 text-left text-xs hover:border-[#6B2CD9]"
          >
            <span className="text-[10px] font-bold uppercase text-[#C4B5FD]">
              {a.category}
            </span>
            <p className="mt-1 font-bold text-[#F4F1FA] line-clamp-2">{a.title}</p>
          </button>
        ))}
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-xl border border-[#2A2244] bg-[#130F21] p-5 lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Headline
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Slug (optional)
            </label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-generated-from-title"
              className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            >
              <option>News</option>
              <option>Tournament Recap</option>
              <option>Rostermania</option>
              <option>Analysis</option>
              <option>Interview</option>
              <option>Guide</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Game Tag
            </label>
            <select
              value={gameSlug}
              onChange={(e) => setGameSlug(e.target.value)}
              className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            >
              {games.map((g) => (
                <option key={g.id} value={g.slug}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Cover Image URL
          </label>
          <div className="flex gap-2">
            <input
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="https://pub-41cbe1c8c3ba463a8b59e4b9ff211bdf.r2.dev/news/..."
              className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
            <label className="shrink-0 cursor-pointer rounded-lg border border-[#2A2244] bg-[#6B2CD9] px-3 py-2 text-xs font-bold text-white hover:bg-[#6B2CD9]">
              {uploadingCover ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                onChange={onCoverUpload}
                className="hidden"
              />
            </label>
          </div>
          {coverImageUrl && (
            <img
              src={coverImageUrl}
              alt="Cover preview"
              className="mt-2 h-28 w-48 rounded-lg border border-[#2A2244] object-cover"
            />
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Excerpt
          </label>
          <textarea
            required
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Article Body (Markdown)
          </label>
          <textarea
            required
            rows={8}
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
            className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 font-mono text-xs text-[#F4F1FA]"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5A22BD]"
          >
            Publish Article
          </button>
          {statusMsg && (
            <span className="text-xs text-[#C4B5FD]">{statusMsg}</span>
          )}
        </div>
      </form>
    </div>
  )
}
