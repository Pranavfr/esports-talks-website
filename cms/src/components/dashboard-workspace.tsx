'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  Download,
  FileText,
  Gamepad2,
  History,
  Image as ImageIcon,
  Layers,
  Newspaper,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import type { DemoArticle } from '@esportstalks/backend'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { readApiJson } from '@/lib/api-client'
import { formatIstShortDate } from '@/lib/date-format'

type StatusTab = 'all' | 'published' | 'draft'
type PulseTab = 'events' | 'transfers' | 'streams'

interface GameSummary {
  id: string
  slug: string
  name: string
  shortName: string
}

interface TournamentSummary {
  id: string
  name: string
  status: string
  gameName: string
  participantCount: number
  startsAt: string | null
}

interface TransferSummary {
  id: string
  playerIgn: string
  gameName: string
  fromOrgName: string | null
  toOrgName: string | null
  transferType: string
  announcedAt: string | null
}

interface LiveStreamSummary {
  id: string
  title: string
  platform: string
  isLive: boolean
  tournamentName: string | null
}

function formatShortDate(iso: string | null | undefined) {
  return formatIstShortDate(iso)
}

export function DashboardWorkspace({
  actor,
  articles,
  games,
  tournaments,
  transfers,
  liveStreams,
  counts,
  canReview = false,
  permissions,
  contributors = [],
}: {
  actor: {
    displayName: string
    email: string
    role: string
  }
  articles: DemoArticle[]
  games: GameSummary[]
  tournaments: TournamentSummary[]
  transfers: TransferSummary[]
  liveStreams: LiveStreamSummary[]
  counts: {
    games: number
    orgs: number
    players: number
    creators: number
    tournaments: number
    articles: number
    media: number
    pendingReviews: number
  }
  canReview?: boolean
  permissions?: string[]
  contributors?: { email: string; actions: number }[]
}) {
  const permSet = useMemo(() => new Set(permissions ?? []), [permissions])
  const hasPerm = (p: string) => !permissions || permSet.has(p)
  const canManageArticles = hasPerm('manage_articles')
  const canManageTournaments =
    hasPerm('manage_tournaments') || hasPerm('manage_player_stats')
  const canManagePlayers = hasPerm('manage_players')
  const canManageGames = hasPerm('manage_games') || hasPerm('manage_tiers')
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<StatusTab>('all')
  const [pulseTab, setPulseTab] = useState<PulseTab>('events')
  const [search, setSearch] = useState('')
  const [gameFilter, setGameFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 6

  // Quick draft form state
  const [draftTitle, setDraftTitle] = useState('')
  const [draftGame, setDraftGame] = useState(games[0]?.slug ?? 'bgmi')
  const [draftExcerpt, setDraftExcerpt] = useState('')
  const [savingDraft, setSavingDraft] = useState(false)
  const [draftNotice, setDraftNotice] = useState<{
    ok: boolean
    text: string
  } | null>(null)

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category))).sort(),
    [articles]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return articles.filter((a) => {
      const st = a.status ?? 'published'
      if (activeTab === 'published' && st !== 'published') return false
      if (activeTab === 'draft' && st === 'published') return false
      if (gameFilter !== 'all' && a.gameSlug !== gameFilter) return false
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false
      if (q) {
        const hay =
          `${a.title} ${a.category} ${a.authorName ?? ''} ${a.gameSlug ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [articles, activeTab, gameFilter, categoryFilter, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)

  function handleExportCsv() {
    const headers = ['Title', 'Category', 'Game', 'Published At']
    const rows = filtered.map((a) => [
      `"${a.title.replace(/"/g, '""')}"`,
      a.category,
      a.gameSlug ?? 'general',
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
          excerpt: draftExcerpt.trim() || draftTitle.trim(),
          contentMarkdown: draftExcerpt.trim(),
          category: 'News',
          gameSlug: draftGame,
          coverImageUrl: '',
          status: 'draft',
        }),
      })
      const parsed = await readApiJson<{ error?: string }>(res, 'Could not save draft.')
      if (parsed.ok) {
        setDraftTitle('')
        setDraftExcerpt('')
        setDraftNotice({ ok: true, text: 'Draft saved to Newsroom.' })
        router.refresh()
      } else {
        setDraftNotice({
          ok: false,
          text: parsed.error ?? 'Could not save draft.',
        })
      }
    } finally {
      setSavingDraft(false)
    }
  }

  const publishedCount = articles.filter(
    (a) => (a.status ?? 'published') === 'published'
  ).length
  const draftCount = articles.length - publishedCount
  const liveTourneyCount = tournaments.filter((t) => t.status === 'live').length
  const liveStreamCount = liveStreams.filter((s) => s.isLive).length

  const tabs: { key: StatusTab; label: string; count: number }[] = [
    { key: 'all', label: 'All Stories', count: articles.length },
    { key: 'published', label: 'Published', count: publishedCount },
    { key: 'draft', label: 'Drafts', count: draftCount },
  ]

  const pulseFooterLink =
    pulseTab === 'events'
      ? { href: '/tournaments', label: 'All tournaments' }
      : pulseTab === 'transfers'
        ? { href: '/transfers', label: 'All transfers' }
        : { href: '/rankings', label: 'Manage streams' }

  return (
    <div className="space-y-6">
      {/* Studio Command Header */}
      <header className="flex flex-col gap-4 border-b border-[#24242F] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2E2E3D] bg-[#16161F] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#C4B5FD]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Command Center
            </span>
            <span className="rounded-full bg-[#1E1E29] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
              {actor.role.replace(/_/g, ' ')}
            </span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
            Welcome back, {actor.displayName}
          </h1>
          <p className="mt-1 text-sm text-[#9A96A8]">
            Live overview of newsroom stories, tournaments, rosters, and R2 media.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#24242F] bg-[#0F0F15] px-4 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9] hover:bg-[#16161F]"
          >
            <Download className="h-3.5 w-3.5 text-[#9A96A8]" />
            <span>Export CSV</span>
          </button>
          {canManageArticles && (
            <Link
              prefetch={false}
              href="/news"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#6B2CD9] px-4 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition hover:bg-[#7C3AED]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Article</span>
            </Link>
          )}
        </div>
      </header>

      {/* Actionable Needs Attention Strip */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#24242F] bg-[#0F0F15] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Needs Attention
          </span>
          {counts.pendingReviews > 0 && canReview && (
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-300 transition hover:bg-amber-500/20"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {counts.pendingReviews} pending review{counts.pendingReviews === 1 ? '' : 's'}
            </Link>
          )}
          {draftCount > 0 && canManageArticles && (
            <Link
              href="/news"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-[#8B5CF6]/50 hover:text-white"
            >
              <FileText className="h-3.5 w-3.5 text-[#C4B5FD]" />
              {draftCount} draft stor{draftCount === 1 ? 'y' : 'ies'}
            </Link>
          )}
          {liveTourneyCount > 0 && canManageTournaments && (
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Radio className="h-3.5 w-3.5" />
              {liveTourneyCount} live tournament{liveTourneyCount === 1 ? '' : 's'}
            </Link>
          )}
          {counts.pendingReviews === 0 && draftCount === 0 && liveTourneyCount === 0 && (
            <span className="text-xs text-emerald-400">Everything is clear right now.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href="/ewc"
            className="rounded-lg border border-[#24242F] bg-[#16161F] px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition hover:border-amber-400/40"
          >
            EWC Hub
          </Link>
          <Link
            href="/ai-connect"
            className="rounded-lg border border-[#24242F] bg-[#16161F] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD] transition hover:border-[#8B5CF6]/50"
          >
            AI Connect
          </Link>
          {actor.role === 'super_admin' && (
            <Link
              href="/alerts"
              className="rounded-lg border border-[#24242F] bg-[#16161F] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-white/25"
            >
              Send Alert
            </Link>
          )}
        </div>
      </section>

      {/* 4 Domain Pillar Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          prefetch={false}
          href={canManageArticles ? '/news' : '#'}
          aria-disabled={!canManageArticles}
          className={`group relative overflow-hidden rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5 transition ${
            canManageArticles
              ? 'hover:-translate-y-0.5 hover:border-[#8B5CF6] hover:bg-[#16161F]'
              : 'pointer-events-none opacity-80'
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-violet-500 to-purple-400" />
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
              <Newspaper className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#9A96A8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
          </div>
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Newsroom Stories
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
              {counts.articles}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-[#24242F]/70 pt-3 text-[11px] text-[#9A96A8]">
            <span>{publishedCount} published</span>
            {canReview && (
              <>
                <span>·</span>
                <span className="font-semibold text-amber-300">
                  {counts.pendingReviews} pending review
                </span>
              </>
            )}
          </div>
        </Link>

        <Link
          prefetch={false}
          href={canManageTournaments ? '/tournaments' : '#'}
          aria-disabled={!canManageTournaments}
          className={`group relative overflow-hidden rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5 transition ${
            canManageTournaments
              ? 'hover:-translate-y-0.5 hover:border-amber-400/70 hover:bg-[#16161F]'
              : 'pointer-events-none opacity-80'
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-400 to-orange-400" />
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#9A96A8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
          </div>
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Tournaments
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
              {counts.tournaments}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-[#24242F]/70 pt-3 text-[11px] text-[#9A96A8]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {liveTourneyCount} live events
            </span>
            <span>·</span>
            <span>{liveStreamCount} streams live</span>
          </div>
        </Link>

        <Link
          prefetch={false}
          href={canManagePlayers ? '/players' : '#'}
          aria-disabled={!canManagePlayers}
          className={`group relative overflow-hidden rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5 transition ${
            canManagePlayers
              ? 'hover:-translate-y-0.5 hover:border-sky-400/70 hover:bg-[#16161F]'
              : 'pointer-events-none opacity-80'
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-sky-400 to-cyan-400" />
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-300">
              <Users className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#9A96A8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
          </div>
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Pro Players
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
              {counts.players}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-[#24242F]/70 pt-3 text-[11px] text-[#9A96A8]">
            <span>{counts.orgs} organizations</span>
            <span>·</span>
            <span>{counts.creators} creators</span>
          </div>
        </Link>

        <Link
          prefetch={false}
          href={canManageGames ? '/games' : '#'}
          aria-disabled={!canManageGames}
          className={`group relative overflow-hidden rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5 transition ${
            canManageGames
              ? 'hover:-translate-y-0.5 hover:border-emerald-400/70 hover:bg-[#16161F]'
              : 'pointer-events-none opacity-80'
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-400 to-teal-400" />
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#9A96A8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
          </div>
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Active Titles
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
              {counts.games}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-[#24242F]/70 pt-3 text-[11px] text-[#9A96A8]">
            <span>{counts.media} R2 media assets</span>
          </div>
        </Link>
      </section>

      {/* Asymmetric 12-Col Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 8 Cols: Editorial Feed */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-[#24242F] bg-[#0F0F15] xl:col-span-8">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#24242F] px-5 py-4">
            <div className="inline-flex rounded-xl border border-[#24242F] bg-[#0A0A0F] p-1">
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
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#6B2CD9] text-white shadow-sm'
                        : 'text-[#9A96A8] hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-white/20 text-white' : 'bg-[#16161F]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>

            {canManageArticles && (
              <Link
                prefetch={false}
                href="/news"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C4B5FD] hover:text-white"
              >
                <span>Manage all stories</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* Search + Filters */}
          <div className="flex flex-wrap items-center gap-2.5 border-b border-[#24242F] bg-[#16161F] px-5 py-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A96A8]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search headline, author, or game..."
                className="h-9 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-9 pr-3 text-xs text-white placeholder-[#9F95BC] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="w-full sm:w-44">
              <SearchableSelect
                ariaLabel="Filter by game"
                value={gameFilter}
                onChange={(val) => {
                  setGameFilter(val)
                  setPage(1)
                }}
                searchPlaceholder="Search game..."
                className="h-9 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs font-medium text-[#F4F1FA]"
                options={[
                  { value: 'all', label: 'All games' },
                  ...games.map((g) => ({
                    value: g.slug,
                    label: g.name,
                    subtitle: g.shortName,
                    keywords: `${g.name} ${g.shortName}`,
                  })),
                ]}
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="h-9 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs font-medium text-[#F4F1FA]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Story Rows */}
          <div className="flex-1 divide-y divide-[#24242F]/70">
            {paginated.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-[#9A96A8]">
                No stories match the current filters.
              </div>
            ) : (
              paginated.map((article) => {
                const status = article.status ?? 'published'
                const isPublished = status === 'published'
                return (
                  <div
                    key={article.id}
                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#16161F] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {article.coverImageUrl ? (
                        <img
                          src={article.coverImageUrl}
                          alt={article.title}
                          className="h-12 w-16 shrink-0 rounded-lg border border-[#24242F] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#0A0A0F] text-[#9A96A8]">
                          <FileText className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          prefetch={false}
                          href="/news"
                          className="block truncate text-sm font-bold text-white transition hover:text-[#C4B5FD]"
                        >
                          {article.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#9A96A8]">
                          <span>
                            {article.authorName || 'Esports Talks Editorial'}
                          </span>
                          <span>·</span>
                          <span className="font-semibold uppercase text-[#C4B5FD]">
                            {article.gameSlug ?? 'general'}
                          </span>
                          <span>·</span>
                          <span>
                            {article.publishedAt
                              ? formatShortDate(article.publishedAt)
                              : 'Unpublished'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                      <span className="rounded-md bg-[#1E1E29] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD]">
                        {article.category}
                      </span>
                      {isPublished ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Live
                        </span>
                      ) : status === 'in_review' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                          In Review
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                          Draft
                        </span>
                      )}
                      <Link
                        prefetch={false}
                        href="/news"
                        className="inline-flex h-8 items-center rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-[11px] font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9] hover:bg-[#1E1E29]"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer Pagination */}
          <div className="flex items-center justify-between border-t border-[#24242F] px-5 py-3.5 text-xs text-[#9A96A8]">
            <span>
              {paginated.length} of {filtered.length} stories
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#16161F] disabled:opacity-40"
              >
                Prev
              </button>
              <span className="px-1 font-mono font-semibold text-white">
                {page}/{totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#16161F] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* Right 4 Cols: Operations Pulse + Quick Draft + Shortcuts */}
        <aside className="space-y-5 xl:col-span-4">
          {/* Unified Operations Pulse (Tabbed) */}
          <div className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#24242F] pb-3.5">
              <h2 className="font-display text-sm font-bold text-white">
                Operations Pulse
              </h2>
              <div className="inline-flex rounded-lg border border-[#24242F] bg-[#0A0A0F] p-0.5">
                {(
                  [
                    { key: 'events', label: 'Events', icon: Trophy },
                    { key: 'transfers', label: 'Wire', icon: ArrowRightLeft },
                    { key: 'streams', label: 'Live', icon: Radio },
                  ] as const
                ).map((t) => {
                  const active = pulseTab === t.key
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setPulseTab(t.key)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-[#6B2CD9] text-white'
                          : 'text-[#9A96A8] hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {pulseTab === 'events' &&
                (tournaments.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#9A96A8]">
                    No tournaments yet.
                  </p>
                ) : (
                  tournaments.map((t) => (
                    <Link
                      prefetch={false}
                      key={t.id}
                      href={`/tournaments/${t.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] px-3.5 py-2.5 transition hover:border-[#6B2CD9] hover:bg-[#16161F]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {t.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9A96A8]">
                          {t.gameName} · {t.participantCount} teams
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          t.status === 'live'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : t.status === 'upcoming'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-[#1E1E29] text-[#9A96A8]'
                        }`}
                      >
                        {t.status}
                      </span>
                    </Link>
                  ))
                ))}

              {pulseTab === 'transfers' &&
                (transfers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#9A96A8]">
                    No transfers recorded yet.
                  </p>
                ) : (
                  transfers.map((tr) => (
                    <Link
                      prefetch={false}
                      key={tr.id}
                      href="/transfers"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] px-3.5 py-2.5 transition hover:border-[#6B2CD9] hover:bg-[#16161F]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {tr.playerIgn}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#9A96A8]">
                          {tr.fromOrgName ?? 'Free Agent'} →{' '}
                          {tr.toOrgName ?? 'Free Agent'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-[#1E1E29] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#C4B5FD]">
                        {tr.gameName}
                      </span>
                    </Link>
                  ))
                ))}

              {pulseTab === 'streams' &&
                (liveStreams.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#9A96A8]">
                    No streams configured.
                  </p>
                ) : (
                  liveStreams.map((s) => (
                    <Link
                      prefetch={false}
                      key={s.id}
                      href="/rankings"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] px-3.5 py-2.5 transition hover:border-[#6B2CD9] hover:bg-[#16161F]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {s.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#9A96A8]">
                          {s.platform}
                          {s.tournamentName ? ` · ${s.tournamentName}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          s.isLive
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-[#1E1E29] text-[#9A96A8]'
                        }`}
                      >
                        {s.isLive ? 'Live' : 'Offline'}
                      </span>
                    </Link>
                  ))
                ))}
            </div>

            <div className="mt-3.5 border-t border-[#24242F]/70 pt-3 text-right">
              <Link
                prefetch={false}
                href={pulseFooterLink.href}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C4B5FD] hover:text-white"
              >
                <span>{pulseFooterLink.label}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Quick Draft Card */}
          {canManageArticles && (
            <form
              onSubmit={handleQuickDraft}
              className="space-y-3.5 rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5"
            >
              <div className="flex items-center justify-between border-b border-[#24242F] pb-3">
                <h2 className="font-display text-sm font-bold text-white">
                  Quick Draft
                </h2>
                <span className="rounded bg-[#1E1E29] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                  Instant Save
                </span>
              </div>

              <input
                id="quick-draft-title"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Headline (e.g. BGIS Finals Recap)..."
                className="h-10 w-full rounded-xl border border-[#2E2E3D] bg-[#0A0A0F] px-3.5 text-xs text-white placeholder-[#9F95BC] focus:border-[#8B5CF6] focus:outline-none"
              />

              <SearchableSelect
                id="quick-draft-game"
                ariaLabel="Quick draft game"
                value={draftGame}
                onChange={setDraftGame}
                searchPlaceholder="Search game..."
                className="h-10 rounded-xl border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-white"
                options={games.map((g) => ({
                  value: g.slug,
                  label: g.name,
                  subtitle: g.shortName,
                  keywords: `${g.name} ${g.shortName}`,
                }))}
              />

              <textarea
                id="quick-draft-notes"
                rows={2}
                value={draftExcerpt}
                onChange={(e) => setDraftExcerpt(e.target.value)}
                placeholder="Short summary or key bullet..."
                className="w-full rounded-xl border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-xs text-white placeholder-[#9F95BC] focus:border-[#8B5CF6] focus:outline-none"
              />

              {draftNotice && (
                <p
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    draftNotice.ok
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {draftNotice.text}
                </p>
              )}

              <button
                type="submit"
                disabled={savingDraft}
                className="h-10 w-full rounded-xl bg-[#6B2CD9] text-xs font-bold text-white transition hover:bg-[#7C3AED] disabled:opacity-60"
              >
                {savingDraft ? 'Saving...' : 'Save Draft to Newsroom'}
              </button>
            </form>
          )}

          {/* Role-Filtered Quick Shortcuts */}
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                label: 'Contributor Inbox',
                href: '/applications',
                icon: UserPlus,
                allowed: hasPerm('manage_applications'),
              },
              {
                label: 'Team & Roles',
                href: '/team',
                icon: ShieldCheck,
                allowed: hasPerm('manage_users'),
              },
              {
                label: 'Review Queue',
                href: '/reviews',
                icon: CheckSquare,
                allowed: hasPerm('review_queue'),
              },
              {
                label: 'Game Codex',
                href: '/codex',
                icon: BookOpen,
                allowed: hasPerm('manage_codex') || hasPerm('manage_games'),
              },
              {
                label: 'Rostermania',
                href: '/transfers',
                icon: ArrowRightLeft,
                allowed: hasPerm('manage_players'),
              },
              {
                label: 'Site Builder',
                href: '/site',
                icon: Layers,
                allowed: hasPerm('manage_site'),
              },
              {
                label: 'Media Library',
                href: '/media',
                icon: ImageIcon,
                allowed: hasPerm('manage_media'),
              },
              {
                label: 'Audit Logs',
                href: '/audit',
                icon: History,
                allowed: hasPerm('view_audit'),
              },
            ]
              .filter((s) => s.allowed)
              .slice(0, 6)
              .map((s) => {
                const Icon = s.icon
                return (
                  <Link
                    prefetch={false}
                    key={s.href}
                    href={s.href}
                    className="flex items-center gap-2.5 rounded-xl border border-[#24242F] bg-[#0F0F15] px-3.5 py-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9] hover:bg-[#16161F]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#C4B5FD]" />
                    <span className="truncate">{s.label}</span>
                  </Link>
                )
              })}
          </div>
          {/* Team Output Tracker (Last 7 Days) */}
          <div className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
                Team Activity (7d)
              </h3>
              {canReview && (
                <Link
                  prefetch={false}
                  href="/reviews"
                  className="rounded-md bg-[#16161F] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD] hover:bg-[#6B2CD9] hover:text-white"
                >
                  {counts.pendingReviews ?? 0} pending
                </Link>
              )}
            </div>
            {contributors.length === 0 ? (
              <p className="mt-3 text-xs text-[#9A96A8]">
                No logged CMS edits in the last 7 days.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {contributors.slice(0, 6).map((c) => (
                  <div
                    key={c.email}
                    className="flex items-center justify-between rounded-xl border border-[#24242F]/70 bg-[#0A0A0F] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#F4F1FA]">
                      {c.email}
                    </span>
                    <span className="ml-2 shrink-0 rounded bg-[#16161F] px-2 py-0.5 font-mono font-bold text-[#C4B5FD]">
                      {c.actions}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
