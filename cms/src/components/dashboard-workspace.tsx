'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MoreHorizontal, Download, Plus, Mic } from 'lucide-react'
import type { DemoArticle } from '@esportstalks/backend'
import { ModalDialog } from '@/components/ui/modal-dialog'

type StatusTab = 'all' | 'published' | 'scheduled' | 'draft'

interface GameSummary {
  id: string
  slug: string
  name: string
  shortName: string
}

export function DashboardWorkspace({
  articles,
  games,
  counts,
  canReview = false,
  contributors = [],
}: {
  articles: DemoArticle[]
  games: GameSummary[]
  counts: {
    games: number
    orgs: number
    players: number
    tournaments: number
    articles: number
    media: number
    pendingReviews?: number
  }
  canReview?: boolean
  contributors?: { email: string; actions: number }[]
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<StatusTab>('all')
  const [gameFilter, setGameFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const pageSize = 6

  // Quick draft form state (posts to existing /api/articles)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftGame, setDraftGame] = useState(games[0]?.slug ?? 'bgmi')
  const [draftExcerpt, setDraftExcerpt] = useState('')
  const [savingDraft, setSavingDraft] = useState(false)
  const [draftNotice, setDraftNotice] = useState<string | null>(null)
  const [recordingModalOpen, setRecordingModalOpen] = useState(false)

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category))).sort(),
    [articles]
  )

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      if (activeTab === 'published' && !a.publishedAt) return false
      if (activeTab === 'draft' && a.publishedAt) return false
      if (activeTab === 'scheduled') return false
      if (gameFilter !== 'all' && a.gameSlug !== gameFilter) return false
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false
      return true
    })
  }, [articles, activeTab, gameFilter, categoryFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)

  function toggleAll() {
    if (selectedIds.length === paginated.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(paginated.map((a) => a.id))
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function handleExportCsv() {
    const headers = ['Title', 'Category', 'Game', 'Published At']
    const rows = filtered.map((a) => [
      `"${a.title.replace(/"/g, '""')}"`,
      a.category,
      a.gameSlug,
      a.publishedAt ?? 'Draft',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'esportstalks-articles.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleQuickDraft(e: React.FormEvent) {
    e.preventDefault()
    if (!draftTitle.trim()) return
    setSavingDraft(true)
    setDraftNotice(null)
    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: draftTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
          title: draftTitle,
          excerpt: draftExcerpt || draftTitle,
          contentMarkdown: draftExcerpt || draftTitle,
          category: 'News',
          gameSlug: draftGame,
          coverImageUrl: '',
        }),
      })
      if (res.ok) {
        setDraftTitle('')
        setDraftExcerpt('')
        setDraftNotice('Saved to Newsroom.')
        router.refresh()
      } else {
        setDraftNotice('Could not save draft.')
      }
    } finally {
      setSavingDraft(false)
    }
  }

  const tabs: { key: StatusTab; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: articles.length },
    {
      key: 'published',
      label: 'Published',
      count: articles.filter((a) => Boolean(a.publishedAt)).length,
    },
    { key: 'scheduled', label: 'Scheduled', count: 0 },
    {
      key: 'draft',
      label: 'Drafts',
      count: articles.filter((a) => !a.publishedAt).length,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
            Studio / Overview
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
            Editorial Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#A79EC2]">
            Manage Esports Talks! newsroom stories, tournaments, rosters, and R2
            media assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-4 text-sm font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
          >
            <Download className="h-4 w-4 text-[#A79EC2]" />
            <span>Export</span>
          </button>
          <Link
            href="/news"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            <Plus className="h-4 w-4" />
            <span>New article</span>
          </Link>
        </div>
      </div>

      {/* Compact Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
        {[
          { label: 'Articles', value: counts.articles, href: '/news' },
          { label: 'Tournaments', value: counts.tournaments, href: '/tournaments' },
          { label: 'Players', value: counts.players, href: '/players' },
          { label: 'Organizations', value: counts.orgs, href: '/orgs' },
          { label: 'Games', value: counts.games, href: '/games' },
          { label: 'Media Assets', value: counts.media, href: '/media' },
          {
            label: 'Pending Reviews',
            value: counts.pendingReviews ?? 0,
            href: canReview ? '/reviews' : '/',
          },
        ].map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className="rounded-xl border border-[#3B315E] bg-[#130F21] p-4 transition hover:border-[#6B2CD9]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              {m.label}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#F4F1FA]">
              {m.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Main Content + 320px Right Column */}
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Left Main Table Card */}
        <div className="min-w-0 flex-1 rounded-xl border border-[#3B315E] bg-[#130F21]">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-6 border-b border-[#3B315E] px-6">
            {tabs.map((tab) => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key)
                    setPage(1)
                  }}
                  className={`relative flex h-12 items-center gap-2 text-sm font-semibold transition ${
                    active ? 'text-[#C4B5FD]' : 'text-[#A79EC2] hover:text-[#FFFFFF]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      active
                        ? 'bg-[#231B3B] text-[#C4B5FD]'
                        : 'bg-[#1A142D] text-[#A79EC2]'
                    }`}
                  >
                    {tab.count}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
                  )}
                </button>
              )
            })}
          </div>

          {/* Filter Row */}
          <div className="flex flex-wrap items-center gap-3 border-b border-[#3B315E] bg-[#1A142D] px-6 py-4">
            <select
              aria-label="Filter by game"
              value={gameFilter}
              onChange={(e) => {
                setGameFilter(e.target.value)
                setPage(1)
              }}
              className="h-11 rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm font-medium text-[#F4F1FA]"
            >
              <option value="all">All games</option>
              {games.map((g) => (
                <option key={g.id} value={g.slug}>
                  {g.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="h-11 rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm font-medium text-[#F4F1FA]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {selectedIds.length > 0 && (
              <span className="rounded-md bg-[#231B3B] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD]">
                {selectedIds.length} selected
              </span>
            )}
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[#3B315E] bg-[#130F21]">
                <tr className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  <th className="w-12 px-6 py-3.5">
                    <input
                      type="checkbox"
                      aria-label="Select all articles"
                      checked={
                        paginated.length > 0 &&
                        selectedIds.length === paginated.length
                      }
                      onChange={toggleAll}
                      className="h-4 w-4 accent-[#6B2CD9]"
                    />
                  </th>
                  <th className="px-4 py-3.5">Title &amp; Author</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="w-14 px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B315E]">
                {paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-sm text-[#A79EC2]"
                    >
                      No articles match the current filters.
                    </td>
                  </tr>
                ) : (
                  paginated.map((article) => {
                    const isPublished = Boolean(article.publishedAt)
                    return (
                      <tr
                        key={article.id}
                        className="transition hover:bg-[#1E1734]"
                      >
                        <td className="px-6 py-3.5">
                          <input
                            type="checkbox"
                            aria-label={`Select ${article.title}`}
                            checked={selectedIds.includes(article.id)}
                            onChange={() => toggleOne(article.id)}
                            className="h-4 w-4 accent-[#6B2CD9]"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href="/news"
                            className="font-semibold text-[#F4F1FA] hover:text-[#D8B4FE]"
                          >
                            {article.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#A79EC2]">
                            Esports Talks Editorial · {(article.gameSlug ?? 'general').toUpperCase()}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-block rounded-md bg-[#231B3B] px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]">
                            {article.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {isPublished ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#123828] px-2.5 py-1 text-xs font-semibold text-[#6EE7B7]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#12694A]" />
                              Published
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7E3F1] px-2.5 py-1 text-xs font-semibold text-[#A79EC2]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#3B305E]" />
                              Draft
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#A79EC2]">
                          {article.publishedAt
                            ? new Date(article.publishedAt).toLocaleDateString(
                                'en-IN'
                              )
                            : 'Unpublished'}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <Link
                            href="/news"
                            aria-label={`Edit ${article.title}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#3B315E] bg-[#130F21] text-[#A79EC2] transition hover:bg-[#2A2146] hover:text-[#D8B4FE]"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3B315E] px-6 py-4 text-xs text-[#A79EC2]">
            <span>
              Showing {paginated.length} of {filtered.length} articles
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-11 rounded-lg border border-[#3B315E] bg-[#130F21] px-3.5 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 font-mono font-semibold text-[#F4F1FA]">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-11 rounded-lg border border-[#3B315E] bg-[#130F21] px-3.5 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (320px) */}
        <div className="w-full shrink-0 space-y-6 xl:w-[320px]">
          {/* Quick Draft Card */}
          <form
            onSubmit={handleQuickDraft}
            className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-6"
          >
            <h2 className="font-display text-[19px] font-bold text-[#F4F1FA]">
              Quick draft
            </h2>

            <div>
              <label
                htmlFor="quick-draft-title"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]"
              >
                Headline
              </label>
              <input
                id="quick-draft-title"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="BGIS 2026 Lan Finals Breakdown..."
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>

            <div>
              <label
                htmlFor="quick-draft-game"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]"
              >
                Game
              </label>
              <select
                id="quick-draft-game"
                value={draftGame}
                onChange={(e) => setDraftGame(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quick-draft-notes"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]"
              >
                Summary
              </label>
              <textarea
                id="quick-draft-notes"
                rows={3}
                value={draftExcerpt}
                onChange={(e) => setDraftExcerpt(e.target.value)}
                placeholder="Key roster angles, tournament standings..."
                className="w-full rounded-lg border border-[#3B305E] bg-[#130F21] p-3 text-sm text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>

            {draftNotice && (
              <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
                {draftNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={savingDraft}
              className="h-11 w-full rounded-lg bg-[#6B2CD9] text-sm font-semibold text-white transition hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingDraft ? 'Saving...' : 'Save to Newsroom'}
            </button>
          </form>

          {/* Solid Purple Contour Card — Next Recording */}
          <div className="relative overflow-hidden rounded-xl border border-[#5A22BD] bg-[#6B2CD9] p-6 text-[#FFFFFF]">
            <svg
              aria-hidden="true"
              viewBox="0 0 320 220"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            >
              <g fill="none" stroke="#5A22BD" strokeWidth="1.75">
                <path d="M-20 30 C 60 0, 120 65, 200 28 C 250 5, 290 35, 340 12" />
                <path d="M-20 62 C 55 30, 125 98, 205 58 C 255 34, 295 68, 340 42" />
                <path d="M-20 96 C 65 62, 130 130, 215 90 C 260 68, 300 98, 340 74" />
                <path d="M-20 132 C 70 98, 140 165, 225 124 C 268 104, 305 132, 340 108" />
                <path d="M-20 168 C 75 136, 150 198, 235 158 C 275 140, 310 166, 340 144" />
                <path d="M-20 202 C 85 174, 155 228, 245 192 C 282 176, 315 198, 340 178" />
              </g>
            </svg>
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC93C] px-2.5 py-1 text-xs font-bold text-[#E9E4F5]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#231048]" />
                  Next Recording
                </span>
                <Mic className="h-5 w-5 text-[#FFFFFF]" />
              </div>

              <h3 className="mt-4 font-display text-lg font-bold leading-snug text-[#FFFFFF]">
                Esports Talks! #148: BGIS Finals &amp; Rostermania Recap
              </h3>
              <p className="mt-1.5 text-xs font-medium text-[#EEE7FB]">
                Today · 18:00 IST · Studio A &amp; Discord Stage
              </p>

              <button
                type="button"
                onClick={() => setRecordingModalOpen(true)}
                className="mt-5 h-11 w-full rounded-lg bg-[#FFC93C] text-sm font-bold text-[#E9E4F5] transition hover:bg-[#130F21]"
              >
                Open studio rundown
              </button>
            </div>
          </div>

          {/* Team Output Tracker (Last 7 Days) */}
          <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
                Team Activity (7d)
              </h3>
              {canReview && (
                <Link
                  href="/reviews"
                  className="rounded-md bg-[#1A142D] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD] hover:bg-[#6B2CD9] hover:text-white"
                >
                  {counts.pendingReviews ?? 0} pending
                </Link>
              )}
            </div>
            {contributors.length === 0 ? (
              <p className="mt-3 text-xs text-[#A79EC2]">
                No logged CMS edits in the last 7 days.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {contributors.slice(0, 6).map((c) => (
                  <div
                    key={c.email}
                    className="flex items-center justify-between rounded-lg border border-[#3B315E]/70 bg-[#0B0816] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#F4F1FA]">
                      {c.email}
                    </span>
                    <span className="ml-2 shrink-0 rounded bg-[#1A142D] px-2 py-0.5 font-mono font-bold text-[#C4B5FD]">
                      {c.actions}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ModalDialog
        open={recordingModalOpen}
        onClose={() => setRecordingModalOpen(false)}
        title="Episode #148 Studio Rundown"
        subtitle="Esports Talks! Podcast · Scheduled Today, 18:00 IST"
        footer={
          <button
            type="button"
            onClick={() => setRecordingModalOpen(false)}
            className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
          >
            Close
          </button>
        }
      >
        <div className="space-y-3 text-sm text-[#F4F1FA]">
          <div className="rounded-lg border border-[#3B315E] bg-[#1A142D] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Segment 1 · 00:00 – 18:00
            </p>
            <p className="mt-1 font-semibold">
              BGIS 2026 Grand Finals Map Breakdown &amp; Drop Spot Shifts
            </p>
          </div>
          <div className="rounded-lg border border-[#3B315E] bg-[#1A142D] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Segment 2 · 18:00 – 38:00
            </p>
            <p className="mt-1 font-semibold">
              Rostermania Wire: Confirmed IGL &amp; Assaulter Transfers
            </p>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
