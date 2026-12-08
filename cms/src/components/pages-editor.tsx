'use client'

import { useState } from 'react'
import type { DemoPage } from '@esportstalks/backend'

export function PagesEditor({ initialPages }: { initialPages: DemoPage[] }) {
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
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-2 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4">
        <p className="text-xs font-bold uppercase text-[#6B2CD9]">
          Existing Pages
        </p>
        {initialPages.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadPage(p)}
            className="block w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-left text-xs hover:border-[#6B2CD9]"
          >
            <p className="font-bold text-[#1A1233]">{p.title}</p>
            <p className="text-[#5C5575]">/p/{p.slug}</p>
          </button>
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
          className="mt-2 w-full rounded-xl border border-dashed border-[#6B2CD9] py-2 text-xs font-bold text-[#6B2CD9] hover:bg-[#F5F3FA]"
        >
          + New Page
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5 lg:col-span-2"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
              URL Slug (/p/slug)
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
              Page Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            SEO Meta Description
          </label>
          <input
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1A1233]">
            Page Content (Markdown / Text)
          </label>
          <textarea
            rows={10}
            value={bodyMarkdown}
            onChange={(e) => setBodyMarkdown(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1233]"
          />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-[#1A1233]">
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
        {status && <p className="text-xs text-[#6B2CD9]">{status}</p>}
      </form>
    </div>
  )
}
