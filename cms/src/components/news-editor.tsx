'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import type { DemoArticle, DemoGame } from '@esportstalks/backend'
import { ImageUploadField } from '@/components/image-upload-field'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'

export function NewsEditor({
  initialArticles,
  games,
  canDelete = false,
}: {
  initialArticles: DemoArticle[]
  games: DemoGame[]
  canDelete?: boolean
}) {
  const router = useRouter()
  const [articles, setArticles] = useState(initialArticles)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [contentMarkdown, setContentMarkdown] = useState('')
  const [category, setCategory] = useState('News')
  const [gameSlug, setGameSlug] = useState(games[0]?.slug ?? 'bgmi')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['article'])
      if (!active || !task) return
      const p = task.payload ?? {}
      const targetSlug = typeof p.slug === 'string' ? p.slug : ''
      const existing =
        (task.entityId
          ? articles.find((a) => a.id === task.entityId)
          : undefined) ||
        (targetSlug ? articles.find((a) => a.slug === targetSlug) : undefined)
      setSlug(targetSlug || existing?.slug || '')
      setTitle(
        typeof p.title === 'string' ? p.title : (existing?.title ?? '')
      )
      setExcerpt(
        typeof p.excerpt === 'string' ? p.excerpt : (existing?.excerpt ?? '')
      )
      setContentMarkdown(
        typeof p.contentMarkdown === 'string'
          ? p.contentMarkdown
          : (existing?.contentMarkdown ?? '')
      )
      setCategory(
        typeof p.category === 'string'
          ? p.category
          : (existing?.category ?? 'News')
      )
      setGameSlug(
        typeof p.gameSlug === 'string'
          ? p.gameSlug
          : (existing?.gameSlug ?? games[0]?.slug ?? 'bgmi')
      )
      setCoverImageUrl(
        typeof p.coverImageUrl === 'string'
          ? p.coverImageUrl
          : (existing?.coverImageUrl ?? '')
      )
      setReturnedTask(task)
      setResubmitNote('')
      setErrorMsg(null)
      setModalOpen(true)
    })()
    return () => {
      active = false
    }
  }, [articles, games])

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category))).sort(),
    [articles]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return articles.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) {
        return false
      }
      if (!q) return true
      return (
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.gameSlug ?? '').toLowerCase().includes(q)
      )
    })
  }, [articles, search, categoryFilter])

  function openNewModal() {
    setSlug('')
    setTitle('')
    setExcerpt('')
    setContentMarkdown('')
    setCategory('News')
    setGameSlug(games[0]?.slug ?? 'bgmi')
    setCoverImageUrl('')
    setErrorMsg(null)
    setModalOpen(true)
  }

  function openEditModal(a: DemoArticle) {
    setSlug(a.slug)
    setTitle(a.title)
    setExcerpt(a.excerpt)
    setContentMarkdown(a.contentMarkdown)
    setCategory(a.category)
    setGameSlug(a.gameSlug ?? 'bgmi')
    setCoverImageUrl(a.coverImageUrl ?? '')
    setErrorMsg(null)
    setModalOpen(true)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setStatusMsg(null)
    setErrorMsg(null)
    try {
      const targetSlug =
        slug ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      if (returnedTask) {
        const res = await fetch('/api/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: targetSlug,
            title,
            excerpt,
            contentMarkdown,
            category,
            gameSlug,
            coverImageUrl,
            status: 'in_review',
          }),
        })
        if (!res.ok) {
          const d = (await res.json().catch(() => ({}))) as { error?: string }
          setErrorMsg(d.error ?? 'Failed to save article draft')
          return
        }
        const resub = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: {
            slug: targetSlug,
            title,
            excerpt,
            contentMarkdown,
            category,
            gameSlug,
            coverImageUrl,
          },
          sourceUrl: returnedTask.sourceUrl,
          resubmitNote,
        })
        if (!resub.ok) {
          setErrorMsg(resub.error ?? 'Failed to resubmit article')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setStatusMsg(`Revised & resubmitted /news/${targetSlug} to Review Queue!`)
        setModalOpen(false)
        router.refresh()
        return
      }

      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: targetSlug,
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
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to publish article')
        return
      }
      setStatusMsg(
        data.queuedForReview
          ? `Saved /news/${data.slug} & submitted to Review Queue for approval!`
          : `Published /news/${data.slug}!`
      )
      setArticles((prev) => {
        const exists = prev.some((a) => a.slug === targetSlug)
        if (exists) {
          return prev.map((a) =>
            a.slug === targetSlug
              ? {
                  ...a,
                  title,
                  excerpt,
                  contentMarkdown,
                  category,
                  gameSlug,
                  coverImageUrl,
                }
              : a
          )
        }
        return [
          {
            id: targetSlug,
            slug: targetSlug,
            title,
            excerpt,
            contentMarkdown,
            category,
            gameSlug,
            coverImageUrl,
            authorName: 'Esports Talks Editorial',
            tags: [],
            isEditorsPick: false,
            status: data.queuedForReview ? 'in_review' : 'published',
            publishedAt: new Date().toISOString(),
            readTimeMinutes: 3,
          },
          ...prev,
        ]
      })
      setModalOpen(false)
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteArticle(a: DemoArticle) {
    if (!confirm(`Permanently delete article "${a.title}"? This cannot be undone.`)) {
      return
    }
    const res = await fetch(`/api/articles?id=${encodeURIComponent(a.id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      setArticles((prev) => prev.filter((item) => item.id !== a.id))
      router.refresh()
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      alert(data.error ?? 'Failed to delete article')
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:px-5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search headline, category, or game..."
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-10 pr-4 text-sm text-[#F4F1FA]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          {statusMsg && (
            <span className="rounded-md bg-[#123828] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7]">
              {statusMsg}
            </span>
          )}
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            <Plus className="h-4 w-4" />
            <span>New Article</span>
          </button>
        </div>
      </div>

      {/* Articles Table */}
      <div className="overflow-hidden rounded-xl border border-[#3B315E] bg-[#130F21]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-[#3B315E] bg-[#1A142D]">
              <tr className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                <th className="px-6 py-3.5">Article</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Game</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3B315E]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-[#A79EC2]"
                  >
                    No articles match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <tr key={a.id} className="transition hover:bg-[#1A142D]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {a.coverImageUrl && (
                          <img
                            src={a.coverImageUrl}
                            alt={a.title}
                            className="h-11 w-16 shrink-0 rounded-md border border-[#3B315E] bg-[#0B0816] object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F4F1FA]">
                            {a.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs text-[#A79EC2]">
                            /news/{a.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-md bg-[#1A142D] px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]">
                        {a.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs uppercase text-[#A79EC2]">
                      {a.gameSlug}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#123828] px-2.5 py-1 text-xs font-semibold text-[#6EE7B7]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]" />
                        Published
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(a)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#C4B5FD]" />
                          <span>Edit</span>
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteArticle(a)}
                            aria-label={`Delete ${a.title}`}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Article Editor Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title={slug ? `Edit Article: /news/${slug}` : 'Write New Article'}
        subtitle="Markdown body, category, game tag, and Cloudflare R2 cover image."
        maxWidth="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="article-editor-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {saving
                ? 'Publishing...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : 'Publish Article'}
            </button>
          </>
        }
      >
        <form id="article-editor-form" onSubmit={onSubmit} className="space-y-4">
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Headline
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="BGIS 2026 Grand Finals Breakdown..."
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Slug (optional)
              </label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-title"
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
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
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Game Tag
              </label>
              <SearchableSelect
                value={gameSlug}
                onChange={setGameSlug}
                ariaLabel="Article game tag"
                searchPlaceholder="Search game..."
                className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                options={games.map((g) => ({
                  value: g.slug,
                  label: g.name,
                  subtitle: g.shortName,
                  keywords: `${g.name} ${g.shortName} ${g.slug}`,
                }))}
              />
            </div>
          </div>

          <ImageUploadField
            label="Cover Image (R2)"
            value={coverImageUrl}
            onChange={setCoverImageUrl}
            folder="news"
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Excerpt
            </label>
            <textarea
              required
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full rounded-lg border border-[#4C4075] bg-[#0B0816] p-3 text-sm text-[#F4F1FA]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Article Body (Markdown)
            </label>
            <textarea
              required
              rows={8}
              value={contentMarkdown}
              onChange={(e) => setContentMarkdown(e.target.value)}
              className="w-full rounded-lg border border-[#4C4075] bg-[#0B0816] p-3 font-mono text-xs text-[#F4F1FA]"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {errorMsg}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
