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
  }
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
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
            Studio / Overview
          </p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#1A1233]">
            Editorial Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#5C5575]">
            Manage Esports Talks! newsroom stories, tournaments, rosters, and R2
            media assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB]"
          >
            <Download className="h-4 w-4 text-[#5C5575]" />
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
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Articles', value: counts.articles, href: '/news' },
          { label: 'Tournaments', value: counts.tournaments, href: '/tournaments' },
          { label: 'Players', value: counts.players, href: '/players' },
          { label: 'Organizations', value: counts.orgs, href: '/orgs' },
          { label: 'Games', value: counts.games, href: '/games' },
          { label: 'Media Assets', value: counts.media, href: '/media' },
        ].map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4 transition hover:border-[#6B2CD9]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
              {m.label}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#1A1233]">
              {m.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Main Content + 320px Right Column */}
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Left Main Table Card */}
        <div className="min-w-0 flex-1 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF]">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-6 border-b border-[#DCD6EC] px-6">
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
                    active ? 'text-[#6B2CD9]' : 'text-[#5C5575] hover:text-[#1A1233]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      active
                        ? 'bg-[#EEE7FB] text-[#6B2CD9]'
                        : 'bg-[#F5F3FA] text-[#5C5575]'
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
          <div className="flex flex-wrap items-center gap-3 border-b border-[#DCD6EC] bg-[#F5F3FA] px-6 py-4">
            <select
              aria-label="Filter by game"
              value={gameFilter}
              onChange={(e) => {
                setGameFilter(e.target.value)
                setPage(1)
              }}
              className="h-11 rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 text-sm font-medium text-[#1A1233]"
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
              className="h-11 rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 text-sm font-medium text-[#1A1233]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {selectedIds.length > 0 && (
              <span className="rounded-md bg-[#EEE7FB] px-3 py-1.5 text-xs font-semibold text-[#6B2CD9]">
                {selectedIds.length} selected
              </span>
            )}
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[#DCD6EC] bg-[#FFFFFF]">
                <tr className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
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
              <tbody className="divide-y divide-[#DCD6EC]">
                {paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-sm text-[#5C5575]"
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
                        className="transition hover:bg-[#F5F3FA]"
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
                            className="font-semibold text-[#1A1233] hover:text-[#6B2CD9]"
                          >
                            {article.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#5C5575]">
                            Esports Talks Editorial · {(article.gameSlug ?? 'general').toUpperCase()}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-block rounded-md bg-[#EEE7FB] px-2.5 py-1 text-xs font-semibold text-[#6B2CD9]">
                            {article.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {isPublished ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF3E8] px-2.5 py-1 text-xs font-semibold text-[#12694A]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#12694A]" />
                              Published
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7E3F1] px-2.5 py-1 text-xs font-semibold text-[#4A4363]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#4A4363]" />
                              Draft
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#5C5575]">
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
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] text-[#5C5575] transition hover:bg-[#EEE7FB] hover:text-[#6B2CD9]"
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCD6EC] px-6 py-4 text-xs text-[#5C5575]">
            <span>
              Showing {paginated.length} of {filtered.length} articles
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-11 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 font-mono font-semibold text-[#1A1233]">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-11 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#1A1233] transition hover:bg-[#EEE7FB] disabled:opacity-40"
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
            className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-6"
          >
            <h2 className="font-display text-[19px] font-bold text-[#1A1233]">
              Quick draft
            </h2>

            <div>
              <label
                htmlFor="quick-draft-title"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]"
              >
                Headline
              </label>
              <input
                id="quick-draft-title"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="BGIS 2026 Lan Finals Breakdown..."
                className="h-11 w-full rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 text-sm text-[#1A1233] placeholder-[#5C5575]"
              />
            </div>

            <div>
              <label
                htmlFor="quick-draft-game"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]"
              >
                Game
              </label>
              <select
                id="quick-draft-game"
                value={draftGame}
                onChange={(e) => setDraftGame(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#8F84B3] bg-[#FFFFFF] px-3.5 text-sm text-[#1A1233]"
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
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]"
              >
                Summary
              </label>
              <textarea
                id="quick-draft-notes"
                rows={3}
                value={draftExcerpt}
                onChange={(e) => setDraftExcerpt(e.target.value)}
                placeholder="Key roster angles, tournament standings..."
                className="w-full rounded-lg border border-[#8F84B3] bg-[#FFFFFF] p-3 text-sm text-[#1A1233] placeholder-[#5C5575]"
              />
            </div>

            {draftNotice && (
              <p className="rounded-lg bg-[#DDF3E8] px-3 py-2 text-xs font-semibold text-[#12694A]">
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC93C] px-2.5 py-1 text-xs font-bold text-[#231048]">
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
                className="mt-5 h-11 w-full rounded-lg bg-[#FFC93C] text-sm font-bold text-[#231048] transition hover:bg-[#FFFFFF]"
              >
                Open studio rundown
              </button>
            </div>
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
        <div className="space-y-3 text-sm text-[#1A1233]">
          <div className="rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
              Segment 1 · 00:00 – 18:00
            </p>
            <p className="mt-1 font-semibold">
              BGIS 2026 Grand Finals Map Breakdown &amp; Drop Spot Shifts
            </p>
          </div>
          <div className="rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5C5575]">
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
