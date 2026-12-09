'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { DemoPage } from '@esportstalks/backend'

export function PagesEditor({
  initialPages,
  canDelete = false,
}: {
  initialPages: DemoPage[]
  canDelete?: boolean
}) {
  const router = useRouter()
  const [pages, setPages] = useState(initialPages)
  const [slug, setSlug] = useState(initialPages[0]?.slug ?? 'about')
  const [title, setTitle] = useState(initialPages[0]?.title ?? '')
  const [metaDescription, setMetaDescription] = useState(
    initialPages[0]?.metaDescription ?? ''
  )
  const [bodyMarkdown, setBodyMarkdown] = useState(
    initialPages[0]?.bodyMarkdown ?? ''
  )
  const [isPublished, setIsPublished] = useState(
    initialPages[0]?.isPublished ?? true
  )
  const [status, setStatus] = useState<string | null>(null)

  function loadPage(p: DemoPage) {
    setSlug(p.slug)
    setTitle(p.title)
    setMetaDescription(p.metaDescription ?? '')
    setBodyMarkdown(p.bodyMarkdown)
    setIsPublished(p.isPublished)
    setStatus(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus(null)
    const res = await fetch('/api/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug,
        title,
        metaDescription,
        bodyMarkdown,
        isPublished,
      }),
    })
    const data = (await res.json()) as { error?: string; slug?: string }
    setStatus(
      res.ok ? `Published at /p/${data.slug}!` : data.error ?? 'Error saving'
    )
    if (res.ok) router.refresh()
  }

  async function handleDeletePage(p: DemoPage) {
    if (!confirm(`Permanently delete page "/p/${p.slug}"? This cannot be undone.`)) {
      return
    }
    const res = await fetch(`/api/pages?id=${encodeURIComponent(p.id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      setPages((prev) => prev.filter((item) => item.id !== p.id))
      setStatus(`Deleted /p/${p.slug}.`)
      router.refresh()
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      setStatus(data.error ?? 'Failed to delete page')
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-2 rounded-xl border border-[#3B315E] bg-[#130F21] p-4">
        <p className="text-xs font-bold uppercase text-[#C4B5FD]">
          Existing Pages
        </p>
        {pages.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs hover:border-[#6B2CD9]"
          >
            <button
              type="button"
              onClick={() => loadPage(p)}
              className="min-w-0 flex-1 text-left"
            >
              <p className="truncate font-bold text-[#F4F1FA]">{p.title}</p>
              <p className="truncate text-[#A79EC2]">/p/{p.slug}</p>
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={() => handleDeletePage(p)}
                className="shrink-0 rounded border border-[#7F1D1D] bg-[#3A121B] px-2 py-1 text-[11px] font-semibold text-[#FCA5A5] hover:bg-[#5B1A29]"
              >
                Delete
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            setSlug('new-page')
            setTitle('New Page')
            setMetaDescription('')
            setBodyMarkdown('## Heading\n\nWrite content here...')
            setIsPublished(true)
          }}
          className="mt-2 w-full rounded-xl border border-dashed border-[#6B2CD9] py-2 text-xs font-bold text-[#C4B5FD] hover:bg-[#1E1734]"
        >
          + New Page
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5 lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              URL Slug (/p/slug)
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Page Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            SEO Meta Description
          </label>
          <input
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
            Page Content (Markdown / Text)
          </label>
          <textarea
            rows={10}
            value={bodyMarkdown}
            onChange={(e) => setBodyMarkdown(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 font-mono text-xs text-[#F4F1FA]"
          />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-[#F4F1FA]">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published
          </label>
          <button
            type="submit"
            className="rounded-xl bg-[#6B2CD9] px-5 py-2 text-sm font-bold text-white hover:bg-[#5A22BD]"
          >
            Save Page
          </button>
        </div>
        {status && <p className="text-xs text-[#C4B5FD]">{status}</p>}
      </form>
    </div>
  )
}
