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
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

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
    const data = (await res.json()) as { error?: string; slug?: string }
    setStatusMsg(
      res.ok ? `Published /news/${data.slug}!` : data.error ?? 'Failed'
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-2 rounded-2xl border border-purple-500/20 bg-[#100822] p-4">
        <p className="text-xs font-bold uppercase text-purple-300">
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
            className="block w-full rounded-xl border border-purple-500/15 bg-[#080412] p-3 text-left text-xs hover:border-purple-400/50"
          >
            <span className="text-[10px] font-bold uppercase text-purple-400">
              {a.category}
            </span>
            <p className="mt-1 font-bold text-white line-clamp-2">{a.title}</p>
          </button>
        ))}
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-5 lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-purple-200">
              Headline
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-purple-200">
              Slug (optional)
            </label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-generated-from-title"
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-purple-200">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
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
            <label className="mb-1 block text-xs font-semibold text-purple-200">
              Game Tag
            </label>
            <select
              value={gameSlug}
              onChange={(e) => setGameSlug(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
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
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Cover Image URL (upload in Media Library)
          </label>
          <input
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            placeholder="https://cdn.esportstalks.in/..."
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Excerpt
          </label>
          <textarea
            required
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Article Body (Markdown)
          </label>
          <textarea
            required
            rows={8}
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 font-mono text-xs text-white"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-500"
          >
            Publish Article
          </button>
          {statusMsg && (
            <span className="text-xs text-purple-300">{statusMsg}</span>
          )}
        </div>
      </form>
    </div>
  )
}
