'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, FileText, Pencil, Plus, Rocket, Search, Trash2 } from 'lucide-react'
import type { DemoArticle, DemoGame } from '@esportstalks/backend'
import { ImageUploadField } from '@/components/image-upload-field'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import { readApiJson } from '@/lib/api-client'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'

type ArticleStatusFilter = 'all' | 'draft' | 'in_review' | 'published'

export function NewsEditor({
  initialArticles,
  games,
  canDelete = false,
  canPublish = true,
}: {
  initialArticles: DemoArticle[]
  games: DemoGame[]
  canDelete?: boolean
  canPublish?: boolean
}) {
  const router = useRouter()
  const [articles, setArticles] = useState(initialArticles)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<ArticleStatusFilter>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [savingMode, setSavingMode] = useState<'draft' | 'published' | null>(null)
  const [publishingId, setPublishingId] = useState<string | null>(null)
  const saving = savingMode !== null

  const [editingId, setEditingId] = useState<string | null>(null)
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [contentMarkdown, setContentMarkdown] = useState('')
  const [category, setCategory] = useState('News')
  const [gameSlug, setGameSlug] = useState(games[0]?.slug ?? 'bgmi')
  const [coverImageUrl, setCoverImageUrl] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [tableErrorMsg, setTableErrorMsg] = useState<string | null>(null)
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
      setEditingId(existing?.id ?? task.entityId ?? null)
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
      setAuthorName(
        typeof p.authorName === 'string'
          ? p.authorName
          : (existing?.authorName ?? '')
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

  const statusCounts = useMemo(() => {
    let draft = 0
    let inReview = 0
    let published = 0
    for (const a of articles) {
      const st = a.status ?? 'published'
      if (st === 'draft') draft += 1
      else if (st === 'in_review') inReview += 1
      else published += 1
    }
    return { total: articles.length, draft, inReview, published }
  }, [articles])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return articles.filter((a) => {
      const st = a.status ?? 'published'
      if (statusFilter !== 'all' && st !== statusFilter) {
        return false
      }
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
  }, [articles, search, categoryFilter, statusFilter])

  function openNewModal() {
    setEditingId(null)
    setSlug('')
    setTitle('')
    setExcerpt('')
    setContentMarkdown('')
    setCategory('News')
    setGameSlug(games[0]?.slug ?? 'bgmi')
    setCoverImageUrl('')
    setAuthorName('')
    setErrorMsg(null)
    setModalOpen(true)
  }

  function openEditModal(a: DemoArticle) {
    setEditingId(a.id)
    setSlug(a.slug)
    setTitle(a.title)
    setExcerpt(a.excerpt)
    setContentMarkdown(a.contentMarkdown)
    setCategory(a.category)
    setGameSlug(a.gameSlug ?? 'bgmi')
    setCoverImageUrl(a.coverImageUrl ?? '')
    setAuthorName(a.authorName ?? '')
    setErrorMsg(null)
    setModalOpen(true)
  }

  async function saveArticle(mode: 'draft' | 'published') {
    setErrorMsg(null)
    setTableErrorMsg(null)
    if (!title.trim()) {
      setErrorMsg('Headline is required.')
      return
    }
    if (mode === 'published') {
      if (!excerpt.trim()) {
        setErrorMsg('Excerpt is required before publishing to the site.')
        return
      }
      if (!contentMarkdown.trim()) {
        setErrorMsg('Article Body (Markdown) is required before publishing to the site.')
        return
      }
    }

    setSavingMode(mode)
    setStatusMsg(null)
    try {
      const targetSlug =
        slug.trim() ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      if (returnedTask) {
        const res = await fetch('/api/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingId ?? undefined,
            slug: targetSlug,
            title,
            excerpt,
            contentMarkdown,
            category,
            gameSlug,
            coverImageUrl,
            authorName: authorName.trim() || undefined,
            status: 'in_review',
          }),
        })
        if (!res.ok) {
          const parsedErr = await readApiJson<{ error?: string }>(res)
          setErrorMsg(parsedErr.error ?? 'Failed to save article draft')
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
            authorName: authorName.trim() || undefined,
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
            id: editingId ?? undefined,
            slug: targetSlug,
            title,
            excerpt: excerpt.trim() || title.trim(),
            contentMarkdown: contentMarkdown.trim(),
            category,
            gameSlug,
            coverImageUrl,
            authorName: authorName.trim() || undefined,
            status: mode,
          }),
        })
      const parsed = await readApiJson<{
        id?: string
        slug?: string
        status?: string
        authorName?: string
        queuedForReview?: boolean
      }>(res, 'Failed to save article')
      if (!parsed.ok || !parsed.data) {
        setErrorMsg(parsed.error ?? 'Failed to save article')
        return
      }
      const data = parsed.data
      const nextStatus =
        data.status ??
        (mode === 'draft'
          ? 'draft'
          : data.queuedForReview
            ? 'in_review'
            : 'published')
      const resolvedSlug = data.slug ?? targetSlug
      setStatusMsg(
        nextStatus === 'draft'
          ? `Saved draft /news/${resolvedSlug} (hidden from public site).`
          : data.queuedForReview
            ? `Saved /news/${resolvedSlug} & submitted to Review Queue for approval!`
            : `Published /news/${resolvedSlug} to site!`
      )
      setArticles((prev) => {
        const exists = prev.some(
          (a) => (editingId && a.id === editingId) || a.slug === resolvedSlug
        )
        if (exists) {
          return prev.map((a) =>
            (editingId && a.id === editingId) || a.slug === resolvedSlug
              ? {
                  ...a,
                  id: data.id ?? a.id,
                  slug: resolvedSlug,
                  title,
                  excerpt: excerpt.trim() || title.trim(),
                  contentMarkdown: contentMarkdown.trim(),
                  category,
                  gameSlug,
                  coverImageUrl,
                  authorName: data.authorName || a.authorName,
                  status: nextStatus,
                }
              : a
          )
        }
        return [
          {
            id: data.id ?? resolvedSlug,
            slug: resolvedSlug,
            title,
            excerpt: excerpt.trim() || title.trim(),
            contentMarkdown: contentMarkdown.trim(),
            category,
            gameSlug,
            coverImageUrl,
            authorName: data.authorName || 'EsportsTalks Desk',
            tags: [],
            isEditorsPick: false,
            status: nextStatus,
            publishedAt: new Date().toISOString(),
            readTimeMinutes: 3,
          },
          ...prev,
        ]
      })
      setModalOpen(false)
      router.refresh()
    } finally {
      setSavingMode(null)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    await saveArticle('published')
  }

  async function handlePublishDraft(a: DemoArticle) {
    setPublishingId(a.id)
    setStatusMsg(null)
    setTableErrorMsg(null)
    try {
      const res = await fetch('/api/articles/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: a.id }),
      })
      const parsed = await readApiJson<{
        slug?: string
        status?: string
        publishedAt?: string
        queuedForReview?: boolean
      }>(res, 'Failed to push article draft live')
      if (!parsed.ok || !parsed.data) {
        setTableErrorMsg(parsed.error ?? 'Failed to push article draft live')
        return
      }
      const data = parsed.data
      const nextStatus =
        data.status ?? (data.queuedForReview ? 'in_review' : 'published')
      setArticles((prev) =>
        prev.map((row) =>
          row.id === a.id
            ? {
                ...row,
                status: nextStatus,
                publishedAt: data.publishedAt ?? row.publishedAt,
              }
            : row
        )
      )
      setStatusMsg(
        data.queuedForReview
          ? `Submitted /news/${a.slug} to Review Queue for approval!`
          : `Pushed /news/${a.slug} live to the site!`
      )
      router.refresh()
    } finally {
      setPublishingId(null)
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search headline, category, or game..."
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-4 text-sm text-[#F4F1FA]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {statusMsg && (
            <span className="rounded-md bg-[#123828] px-3 py-1.5 text-xs font-semibold text-[#6EE7B7]">
              {statusMsg}
            </span>
          )}
          {tableErrorMsg && (
            <span className="rounded-md bg-[#3A121B] px-3 py-1.5 text-xs font-semibold text-[#FCA5A5]">
              {tableErrorMsg}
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

      {/* Status Filter Pills (All / Drafts / In Review / Published) */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'all', label: 'All Articles', count: statusCounts.total },
            { key: 'draft', label: 'Drafts', count: statusCounts.draft },
            { key: 'in_review', label: 'In Review', count: statusCounts.inReview },
            { key: 'published', label: 'Published', count: statusCounts.published },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? tab.key === 'draft'
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                    : 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                  : 'border-[#24242F] bg-[#0F0F15] text-[#9A96A8] hover:border-[#6B2CD9] hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? 'bg-black/25 text-white' : 'bg-[#16161F] text-[#C4B5FD]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Articles Table */}
      <div className="overflow-hidden rounded-xl border border-[#24242F] bg-[#0F0F15]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-[#24242F] bg-[#16161F]">
              <tr className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                <th className="px-6 py-3.5">Article</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Game</th>
                <th className="px-4 py-3.5">Reads</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24242F]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-[#9A96A8]"
                  >
                    No articles match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <tr key={a.id} className="transition hover:bg-[#16161F]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {a.coverImageUrl && (
                          <img
                            src={a.coverImageUrl}
                            alt={a.title}
                            className="h-11 w-16 shrink-0 rounded-md border border-[#24242F] bg-[#0A0A0F] object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F4F1FA]">
                            {a.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs text-[#9A96A8]">
                            /news/{a.slug}
                            {a.authorName ? ` · By ${a.authorName}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-md bg-[#16161F] px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]">
                        {a.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs uppercase text-[#9A96A8]">
                      {a.gameSlug}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs font-semibold text-slate-300 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Eye className="h-3.5 w-3.5 text-slate-500" />
                        {(a.viewCount ?? 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {(a.status ?? 'published') === 'draft' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                          Draft
                        </span>
                      ) : a.status === 'in_review' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                          In Review
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#123828] px-2.5 py-1 text-xs font-semibold text-[#6EE7B7]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]" />
                          Published
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        {(a.status === 'draft' || (a.status === 'in_review' && canPublish)) && (
                          <button
                            type="button"
                            disabled={publishingId === a.id}
                            onClick={() => handlePublishDraft(a)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                          >
                            <Rocket className="h-3.5 w-3.5" />
                            <span>
                              {publishingId === a.id
                                ? 'Pushing...'
                                : canPublish
                                  ? 'Push to Site'
                                  : 'Submit to Review'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(a)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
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
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            {!returnedTask && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveArticle('draft')}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-4 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
              >
                <FileText className="h-4 w-4" />
                <span>{savingMode === 'draft' ? 'Saving Draft...' : 'Save as Draft'}</span>
              </button>
            )}
            <button
              type="submit"
              form="article-editor-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingMode === 'published'
                ? 'Publishing...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : canPublish
                    ? 'Publish Article'
                    : 'Submit for Review'}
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
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Headline
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="BGIS 2026 Grand Finals Breakdown..."
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Slug (optional)
              </label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-title"
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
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
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Game Tag
              </label>
              <SearchableSelect
                value={gameSlug}
                onChange={setGameSlug}
                ariaLabel="Article game tag"
                searchPlaceholder="Search game..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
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
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Author / Creator Byline
            </label>
            <input
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Auto-attributed to creator (keep existing author when publishing)"
              className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-sm text-[#F4F1FA]"
            />
            <p className="mt-1 text-[11px] text-[#9A96A8]">
              New articles default to the writer creating them; publishing or reviewing keeps the original creator&apos;s name.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Excerpt
            </label>
            <textarea
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Optional for drafts; required when publishing live."
              className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-sm text-[#F4F1FA]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Article Body (Markdown)
            </label>
            <textarea
              rows={8}
              value={contentMarkdown}
              onChange={(e) => setContentMarkdown(e.target.value)}
              placeholder="Optional while saving a draft; required before publishing live."
              className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 font-mono text-xs text-[#F4F1FA]"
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
