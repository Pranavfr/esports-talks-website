'use client'

import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  CheckSquare,
  FileText,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  Newspaper,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'

interface RoleDashboardProps {
  name: string
  email: string
  roleLabel: string
  roleSummary: string
  requireApproval: boolean
  canPublishDirectly: boolean
  totpEnabled: boolean
  allGamesAccess: boolean
  isGameScoped: boolean
  assignedGames: { id: string; name: string; shortName: string }[]
  permissions: string[]
  myStats: {
    pending: number
    approved: number
    returned: number
    unreadNotifications: number
    edits7d: number
  }
  queueCounts: {
    pendingReviews: number
    pendingApplications: number
  }
  liveTournaments: { id: string; name: string; status: string; gameName: string }[]
  recentTransfers: {
    id: string
    playerIgn: string
    gameName: string
    fromLabel: string
    toLabel: string
  }[]
}

const TOOL_CARDS: {
  perm: string
  href: string
  title: string
  desc: string
  icon: typeof Trophy
  accent: string
}[] = [
  { perm: 'manage_tournaments', href: '/tournaments', title: 'Tournaments', desc: 'Events, stages & YT live links', icon: Trophy, accent: 'text-amber-300' },
  { perm: 'manage_player_stats', href: '/tournaments', title: 'Match Scoring', desc: 'Live scores & player stats', icon: Activity, accent: 'text-emerald-300' },
  { perm: 'manage_players', href: '/players', title: 'Players & Rosters', desc: 'Profiles, IGNs & moves', icon: Users, accent: 'text-sky-300' },
  { perm: 'manage_orgs', href: '/orgs', title: 'Organizations', desc: 'Orgs, teams & logos', icon: Layers, accent: 'text-[#C4A8FF]' },
  { perm: 'manage_media', href: '/media', title: 'Media Library', desc: 'Upload logos & banners', icon: ImageIcon, accent: 'text-pink-300' },
  { perm: 'manage_articles', href: '/news', title: 'Newsroom', desc: 'Draft news & patch recaps', icon: Newspaper, accent: 'text-cyan-300' },
  { perm: 'manage_codex', href: '/codex', title: 'Codex & Maps', desc: 'Maps, agents & weapons', icon: Gamepad2, accent: 'text-violet-300' },
  { perm: 'manage_rankings', href: '/rankings', title: 'Rankings', desc: 'Power rankings tables', icon: Sparkles, accent: 'text-amber-200' },
  { perm: 'manage_streams', href: '/rankings', title: 'Live Streams', desc: 'Featured /live feeds', icon: Radio, accent: 'text-rose-300' },
  { perm: 'manage_creators', href: '/creators', title: 'Creators & Talent', desc: 'Streamers & casters', icon: UserPlus, accent: 'text-teal-300' },
  { perm: 'review_queue', href: '/reviews', title: 'Review Queue', desc: 'Approve contributor edits', icon: CheckSquare, accent: 'text-emerald-300' },
  { perm: 'manage_users', href: '/ops', title: 'Ops Center', desc: 'Team scorecard & controls', icon: ShieldCheck, accent: 'text-[#A78BFA]' },
]

export function RoleDashboard({
  name,
  roleLabel,
  roleSummary,
  requireApproval,
  canPublishDirectly,
  totpEnabled,
  allGamesAccess,
  isGameScoped,
  assignedGames,
  permissions,
  myStats,
  queueCounts,
  liveTournaments,
  recentTransfers,
}: RoleDashboardProps) {
  const permSet = new Set(permissions)
  const seenHrefs = new Set<string>()
  const myTools = TOOL_CARDS.filter((t) => {
    if (!permSet.has(t.perm)) return false
    if (seenHrefs.has(t.href)) return false
    seenHrefs.add(t.href)
    return true
  })

  // Build smart "What to do next" priority cards
  const nextSteps: { title: string; detail: string; href: string; cta: string; tone: string }[] = []
  if (myStats.returned > 0) {
    nextSteps.push({
      title: `${myStats.returned} Returned Task(s) Need Revision`,
      detail: 'A reviewer left feedback — fix and resubmit them to get approved.',
      href: '/activity',
      cta: 'Fix Now',
      tone: 'border-amber-500/45 bg-amber-500/12 text-amber-100',
    })
  }
  if (permSet.has('review_queue') && queueCounts.pendingReviews > 0) {
    nextSteps.push({
      title: `${queueCounts.pendingReviews} Submissions Waiting for Review`,
      detail: 'Help keep the queue moving so contributors stay unblocked.',
      href: '/reviews',
      cta: 'Open Queue',
      tone: 'border-[#8E5CF6]/50 bg-[#6B2CD9]/20 text-white',
    })
  }
  if (permSet.has('manage_applications') && queueCounts.pendingApplications > 0) {
    nextSteps.push({
      title: `${queueCounts.pendingApplications} New Contributor Applications`,
      detail: 'Review new applicants waiting in the Contributor Inbox.',
      href: '/applications',
      cta: 'Review Inbox',
      tone: 'border-sky-500/45 bg-sky-500/12 text-sky-100',
    })
  }
  if (myStats.unreadNotifications > 0) {
    nextSteps.push({
      title: `${myStats.unreadNotifications} Unread Alert(s) in Your Inbox`,
      detail: 'Check updates from editors and admins in My Activity.',
      href: '/activity',
      cta: 'Open Inbox',
      tone: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-100',
    })
  }
  if (!totpEnabled) {
    nextSteps.push({
      title: 'Protect Your Account with Free 2FA',
      detail: 'Turn on Google Authenticator / Authy in 30 seconds inside My Profile.',
      href: '/profile',
      cta: 'Enable 2FA',
      tone: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100',
    })
  }

  return (
    <div className="space-y-6">
      {/* Personalized Welcome Hero */}
      <section className="rounded-2xl border border-[#3B315E] bg-gradient-to-br from-[#1A1233] via-[#130F21] to-[#0B0816] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#8E5CF6]/45 bg-[#6B2CD9]/25 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#E8DEFF] uppercase">
                {roleLabel}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  !requireApproval && canPublishDirectly
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                }`}
              >
                {!requireApproval && canPublishDirectly ? 'Direct Edits Active' : 'Review Mode'}
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-white">
              Welcome back, {name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#A79EC2]">{roleSummary}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D7499]">
                Your Games:
              </span>
              {allGamesAccess || !isGameScoped ? (
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                  All Games
                </span>
              ) : assignedGames.length > 0 ? (
                assignedGames.map((g) => (
                  <span
                    key={g.id}
                    className="rounded border border-[#3B315E] bg-[#1A142D] px-2 py-0.5 text-[11px] font-semibold text-[#E8DEFF]"
                  >
                    {g.shortName || g.name}
                  </span>
                ))
              ) : (
                <Link
                  href="/profile"
                  className="text-[11px] font-bold text-amber-300 underline hover:text-white"
                >
                  Request games in My Profile →
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/activity"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#3B315E] bg-[#1A142D] px-3.5 text-xs font-bold text-[#F4F1FA] hover:border-[#8E5CF6]"
            >
              <Bell className="h-3.5 w-3.5 text-[#C4A8FF]" />
              My Activity {myStats.unreadNotifications > 0 ? `(${myStats.unreadNotifications})` : ''}
            </Link>
            <Link
              href="/profile"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#6B2CD9] px-3.5 text-xs font-bold text-white hover:bg-[#7D41E6]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Permissions &amp; 2FA
            </Link>
          </div>
        </div>

        {/* Personal KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'My Edits (7d)', value: myStats.edits7d, tone: 'text-[#C4A8FF]' },
            { label: 'Approved Total', value: myStats.approved, tone: 'text-emerald-300' },
            { label: 'Pending Review', value: myStats.pending, tone: 'text-amber-300' },
            { label: 'Returned Tasks', value: myStats.returned, tone: myStats.returned > 0 ? 'text-rose-300' : 'text-[#A79EC2]' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-white/10 bg-[#0B0816]/80 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">{k.label}</p>
              <p className={`mt-1.5 font-display text-2xl font-extrabold tabular-nums ${k.tone}`}>{k.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* What To Do Next */}
      {nextSteps.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#C4A8FF]">
            Focus Next
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {nextSteps.map((s) => (
              <Link
                key={s.title}
                href={s.href}
                className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition hover:-translate-y-0.5 ${s.tone}`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">{s.title}</p>
                  <p className="mt-0.5 text-xs opacity-80">{s.detail}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold">
                  {s.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Your Tools Grid (Permission-Filtered) */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#C4A8FF]">
            Your Workspace Tools ({myTools.length})
          </h2>
          <Link href="/profile" className="text-xs font-semibold text-[#A79EC2] hover:text-white">
            Need more access? Request it →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {myTools.map((t) => {
            const Icon = t.icon
            return (
              <Link
                key={t.title}
                href={t.href}
                className="group flex items-start gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 transition hover:-translate-y-0.5 hover:border-[#8E5CF6]"
              >
                <div className="rounded-lg border border-white/10 bg-[#0B0816] p-2.5">
                  <Icon className={`h-4 w-4 ${t.accent}`} />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white group-hover:text-[#E8DEFF]">
                    {t.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#A79EC2]">{t.desc}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Around the Site */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#3B315E] bg-[#130F21] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-white">
              <Trophy className="h-4 w-4 text-amber-300" />
              Active &amp; Recent Tournaments
            </h3>
            <Link href="/tournaments" className="text-xs font-semibold text-[#C4A8FF] hover:text-white">
              View all →
            </Link>
          </div>
          {liveTournaments.length === 0 ? (
            <p className="text-xs text-[#7D7499]">No active tournaments in your games right now.</p>
          ) : (
            <div className="space-y-2">
              {liveTournaments.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-[#2B2348] bg-[#0B0816] px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-white">{t.name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[10px] text-[#7D7499]">{t.gameName}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        t.status === 'live'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-white/10 text-[#C8C0DE]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#3B315E] bg-[#130F21] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-white">
              <FileText className="h-4 w-4 text-sky-300" />
              Latest Roster Moves
            </h3>
            <Link href="/transfers" className="text-xs font-semibold text-[#C4A8FF] hover:text-white">
              View all →
            </Link>
          </div>
          {recentTransfers.length === 0 ? (
            <p className="text-xs text-[#7D7499]">No recent transfers recorded.</p>
          ) : (
            <div className="space-y-2">
              {recentTransfers.map((tr) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2B2348] bg-[#0B0816] px-3 py-2 text-xs"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-white">{tr.playerIgn}</span>
                    <span className="ml-2 text-[#A79EC2]">
                      {tr.fromLabel} → {tr.toLabel}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#C4A8FF]">{tr.gameName}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {myStats.edits7d === 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-[#3B315E] bg-[#130F21] px-4 py-3 text-xs text-[#A79EC2]">
          <CheckCircle2 className="h-4 w-4 text-[#A78BFA]" />
          <span>Tip: Pick any tool above to make your first update this week — your progress shows up automatically on your contributor profile!</span>
        </div>
      )}
    </div>
  )
}
