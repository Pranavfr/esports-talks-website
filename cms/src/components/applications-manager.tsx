'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import {
  COORDINATOR_MANAGED_ROLES,
  isGameScopedRole,
  ROLE_DESCRIPTIONS,
  type AdminRole,
} from '@esportstalks/backend/rbac'
import { ModalDialog } from '@/components/ui/modal-dialog'

interface GameOption {
  id: string
  shortName: string
  name: string
}

interface ApplicationItem {
  id: string
  fullName: string
  email: string
  discordHandle: string | null
  socialOrPortfolioUrl: string | null
  country: string
  requestedRole: string
  contributionFocus: string[]
  targetGameIds: string[]
  allGamesRequested: boolean
  targetGameNames: string[]
  targetOrgsNote: string | null
  pitchSummary: string
  experienceLevel: string
  weeklyHours: string | null
  sampleProofLinks: string[]
  status: string
  reviewedByEmail: string | null
  reviewNote: string | null
  provisionedAccount: {
    id: string
    email: string
    role: string
    isActive: boolean
  } | null
  createdAt: Date | string
}

const EXPERIENCE_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  community: 'Community Moderator / Fan',
  experienced_liquipedia: 'Liquipedia / Wiki Editor',
  tournament_admin: 'Tournament / Stats Admin',
}

function generateStrongPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  let part1 = ''
  let part2 = ''
  for (let i = 0; i < 4; i++) {
    part1 += chars[Math.floor(Math.random() * chars.length)]
    part2 += chars[Math.floor(Math.random() * chars.length)]
  }
  return `ET-${part1}-${part2}`
}

export function ApplicationsManager({
  initialApplications,
  games,
  currentActorRole = 'super_admin',
  canProvision = true,
  canDelete = false,
}: {
  initialApplications: ApplicationItem[]
  games: GameOption[]
  currentActorRole?: string
  canProvision?: boolean
  canDelete?: boolean
}) {
  const router = useRouter()
  const isCoordinator = currentActorRole === 'team_coordinator'
  const assignableRoles: AdminRole[] = isCoordinator
    ? COORDINATOR_MANAGED_ROLES
    : (Object.keys(ROLE_DESCRIPTIONS) as AdminRole[])

  const [applications, setApplications] = useState(initialApplications)
  const [statusTab, setStatusTab] = useState<
    'pending' | 'shortlisted' | 'approved' | 'rejected' | 'all'
  >('pending')
  const [search, setSearch] = useState('')
  const [noteById, setNoteById] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [bannerMsg, setBannerMsg] = useState<string | null>(null)

  // Approve & Provision Account modal state
  const [approveTarget, setApproveTarget] = useState<ApplicationItem | null>(null)
  const [accEmail, setAccEmail] = useState('')
  const [accDisplayName, setAccDisplayName] = useState('')
  const [accPassword, setAccPassword] = useState('')
  const [accRole, setAccRole] = useState<AdminRole>('contributor')
  const [accAllGames, setAccAllGames] = useState(false)
  const [accGameIds, setAccGameIds] = useState<string[]>([])
  const [accRequireApproval, setAccRequireApproval] = useState(true)
  const [accReviewNote, setAccReviewNote] = useState('')
  const [provisioning, setProvisioning] = useState(false)
  const [provisionError, setProvisionError] = useState<string | null>(null)

  // Created Credentials Card (displayed once after provisioning)
  const [issuedCreds, setIssuedCreds] = useState<{
    email: string
    password: string
    displayName: string
    role: string
    gamesSummary: string
    requireApproval: boolean
  } | null>(null)
  const [copiedInvite, setCopiedInvite] = useState(false)

  const counts = useMemo(() => {
    const c = {
      all: applications.length,
      pending: 0,
      shortlisted: 0,
      approved: 0,
      rejected: 0,
    }
    for (const a of applications) {
      if (a.status === 'pending') c.pending++
      else if (a.status === 'shortlisted') c.shortlisted++
      else if (a.status === 'approved') c.approved++
      else if (a.status === 'rejected') c.rejected++
    }
    return c
  }, [applications])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((a) => {
      if (statusTab !== 'all' && a.status !== statusTab) return false
      if (!q) return true
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.targetOrgsNote ?? '').toLowerCase().includes(q) ||
        a.targetGameNames.join(' ').toLowerCase().includes(q) ||
        a.contributionFocus.join(' ').toLowerCase().includes(q) ||
        a.pitchSummary.toLowerCase().includes(q)
      )
    })
  }, [applications, statusTab, search])

  function openApproveModal(app: ApplicationItem) {
    const requested = app.requestedRole as AdminRole
    const validRole = assignableRoles.includes(requested)
      ? requested
      : 'contributor'
    setApproveTarget(app)
    setAccEmail(app.email)
    setAccDisplayName(app.fullName)
    setAccPassword(generateStrongPassword())
    setAccRole(validRole)
    setAccAllGames(app.allGamesRequested)
    setAccGameIds(app.targetGameIds ?? [])
    setAccRequireApproval(validRole === 'contributor')
    setAccReviewNote(noteById[app.id] ?? '')
    setProvisionError(null)
  }

  async function handleStatusDecision(
    app: ApplicationItem,
    decision: 'shortlisted' | 'rejected'
  ) {
    setBusyId(app.id)
    setBannerMsg(null)
    try {
      const res = await fetch('/api/applications/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: app.id,
          decision,
          reviewNote: noteById[app.id] || null,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        application?: { status: string; reviewNote: string | null }
      }
      if (!res.ok) {
        setBannerMsg(data.error ?? 'Failed to update application')
        return
      }
      setApplications((prev) =>
        prev.map((item) =>
          item.id === app.id
            ? {
                ...item,
                status: decision,
                reviewNote: noteById[app.id] || item.reviewNote,
              }
            : item
        )
      )
      setBannerMsg(
        decision === 'shortlisted'
          ? `Shortlisted application from ${app.fullName}.`
          : `Declined application from ${app.fullName}.`
      )
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function handleApproveAndProvision(e: React.FormEvent) {
    e.preventDefault()
    if (!approveTarget) return
    setProvisionError(null)
    if (accPassword.trim().length < 6) {
      setProvisionError('Password must be at least 6 characters.')
      return
    }
    setProvisioning(true)
    try {
      const res = await fetch('/api/applications/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: approveTarget.id,
          decision: 'approved',
          reviewNote: accReviewNote.trim() || null,
          email: accEmail.trim(),
          displayName: accDisplayName.trim(),
          password: accPassword.trim(),
          role: accRole,
          assignedGameIds: accAllGames ? [] : accGameIds,
          allGamesAccess: accAllGames,
          requireApproval: accRole === 'contributor' ? true : accRequireApproval,
          canPublishDirectly: accRole !== 'contributor',
        }),
      })
      const data = (await res.json()) as {
        error?: string
        account?: { id: string; email: string; role: string; isActive: boolean }
      }
      if (!res.ok) {
        setProvisionError(data.error ?? 'Failed to provision account')
        return
      }

      const selectedGameLabels = accAllGames
        ? 'All Games'
        : accGameIds
            .map((gid) => games.find((g) => g.id === gid)?.shortName)
            .filter(Boolean)
            .join(', ') || 'Scoped Access'

      setApplications((prev) =>
        prev.map((item) =>
          item.id === approveTarget.id
            ? {
                ...item,
                status: 'approved',
                reviewNote: accReviewNote.trim() || item.reviewNote,
                provisionedAccount: data.account ?? null,
              }
            : item
        )
      )
      setIssuedCreds({
        email: accEmail.trim().toLowerCase(),
        password: accPassword.trim(),
        displayName: accDisplayName.trim(),
        role: ROLE_DESCRIPTIONS[accRole]?.label ?? accRole,
        gamesSummary: selectedGameLabels,
        requireApproval: accRole === 'contributor' ? true : accRequireApproval,
      })
      setCopiedInvite(false)
      setApproveTarget(null)
      router.refresh()
    } finally {
      setProvisioning(false)
    }
  }

  const tabs: Array<{
    key: 'pending' | 'shortlisted' | 'approved' | 'rejected' | 'all'
    label: string
    count: number
  }> = [
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'shortlisted', label: 'Shortlisted', count: counts.shortlisted },
    { key: 'approved', label: 'Approved & Provisioned', count: counts.approved },
    { key: 'rejected', label: 'Declined', count: counts.rejected },
    { key: 'all', label: 'All Applications', count: counts.all },
  ]

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="flex items-center justify-between rounded-xl border border-[#6B2CD9] bg-[#1A142D] px-4 py-3 text-xs font-semibold text-[#C4B5FD]">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-[#A79EC2] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Newly Provisioned Credentials Banner */}
      {issuedCreds && (
        <div className="space-y-3 rounded-xl border border-[#166534] bg-[#0B2319] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6EE7B7]">
                Account Created &amp; Approved
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                Share CMS Login Credentials with {issuedCreds.displayName}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const loginUrl =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/login`
                      : 'https://esports-talks-website-cms.vercel.app/login'
                  const text = [
                    `*Welcome to the EsportsTalks Editorial Team, ${issuedCreds.displayName}!*`,
                    `Your EsportsTalks contributor application has been approved.`,
                    ``,
                    `*CMS Login URL:* ${loginUrl}`,
                    `*User ID (Email):* ${issuedCreds.email}`,
                    `*Password:* ${issuedCreds.password}`,
                    `*Role:* ${issuedCreds.role}`,
                    `*Games Scope:* ${issuedCreds.gamesSummary}`,
                    issuedCreds.requireApproval
                      ? `*Mode:* Review Queue Mode (your edits go live after Lead approval)`
                      : `*Mode:* Direct Publish Enabled`,
                  ].join('\n')
                  await navigator.clipboard.writeText(text)
                  setCopiedInvite(true)
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#166534] px-4 text-xs font-bold text-white transition hover:bg-[#15803D]"
              >
                {copiedInvite ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied Invite Message</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Credentials &amp; Message</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setIssuedCreds(null)}
                className="rounded-lg border border-[#166534] px-3 py-2 text-xs font-semibold text-[#6EE7B7] hover:text-white"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#166534]/60 bg-[#07150F] p-3.5 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[10px] font-bold uppercase text-[#6EE7B7]/80">
                User ID (Email)
              </p>
              <p className="mt-0.5 font-mono font-bold text-white">
                {issuedCreds.email}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-[#6EE7B7]/80">
                Password (Shown Once)
              </p>
              <p className="mt-0.5 font-mono font-bold text-[#FDE68A]">
                {issuedCreds.password}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-[#6EE7B7]/80">
                Assigned Role &amp; Scope
              </p>
              <p className="mt-0.5 font-semibold text-white">
                {issuedCreds.role} ({issuedCreds.gamesSummary})
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-xs font-bold transition ${
                  statusTab === tab.key
                    ? 'bg-[#6B2CD9] text-white'
                    : 'border border-[#3B315E] bg-[#0B0816] text-[#A79EC2] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, game, org, or application..."
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-10 pr-4 text-xs text-[#F4F1FA]"
            />
          </div>
        </div>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-12 text-center">
          <p className="font-display text-base font-bold text-[#F4F1FA]">
            No contributor applications in this view
          </p>
          <p className="mt-1 text-xs text-[#A79EC2]">
            Share your public `/contribute` page link so interested editors and community stats contributors can apply.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const roleMeta = ROLE_DESCRIPTIONS[app.requestedRole as AdminRole]
            const isDone = app.status === 'approved' || app.status === 'rejected'
            return (
              <div
                key={app.id}
                className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#3B315E]/70 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold text-[#F4F1FA]">
                        {app.fullName}
                      </h3>
                      <span
                        className={`rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          app.status === 'approved'
                            ? 'bg-[#123828] text-[#6EE7B7]'
                            : app.status === 'shortlisted'
                              ? 'bg-[#422006] text-[#FDE68A]'
                              : app.status === 'rejected'
                                ? 'bg-[#3A121B] text-[#FCA5A5]'
                                : 'bg-[#6B2CD9]/25 text-[#C4B5FD]'
                        }`}
                      >
                        {app.status}
                      </span>
                      <span className="rounded-md border border-[#3B315E] bg-[#0B0816] px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
                        Requested: {roleMeta?.label ?? app.requestedRole}
                      </span>
                    </div>

                    <p className="text-xs text-[#A79EC2]">
                      <span className="font-mono text-[#F4F1FA]">{app.email}</span>
                      {app.discordHandle ? ` · WhatsApp: ${app.discordHandle}` : ''}
                      {` · ${app.country}`}
                      {app.weeklyHours ? ` · ${app.weeklyHours}` : ''}
                      {` · ${EXPERIENCE_LABELS[app.experienceLevel] ?? app.experienceLevel}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {app.socialOrPortfolioUrl && (
                      <a
                        href={app.socialOrPortfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                      >
                        <span>Portfolio / Profile</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm(`Delete application from ${app.fullName}?`)) return
                          const res = await fetch(
                            `/api/applications?id=${encodeURIComponent(app.id)}`,
                            { method: 'DELETE' }
                          )
                          if (res.ok) {
                            setApplications((prev) =>
                              prev.filter((x) => x.id !== app.id)
                            )
                          }
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] hover:bg-[#5B1A29]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Scope & Targets */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-lg border border-[#3B315E]/80 bg-[#0B0816] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
                      Wants to Edit
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {app.contributionFocus.map((f) => (
                        <span
                          key={f}
                          className="rounded bg-[#1A142D] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#C4B5FD]"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#3B315E]/80 bg-[#0B0816] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
                      Target Games
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {app.targetGameNames.length > 0 ? (
                        app.targetGameNames.map((g) => (
                          <span
                            key={g}
                            className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[11px] font-bold text-white"
                          >
                            {g}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#8B82A8]">
                          Not specified
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#3B315E]/80 bg-[#0B0816] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
                      Specific Orgs / Events
                    </p>
                    <p className="mt-1 text-xs text-[#E2DCF2]">
                      {app.targetOrgsNote || 'General scene coverage'}
                    </p>
                  </div>
                </div>

                {/* Bio & Sample Proof */}
                <div className="space-y-2 rounded-lg border border-[#3B315E]/80 bg-[#0B0816] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A79EC2]">
                    Contributor Summary &amp; Verification Plan
                  </p>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[#E2DCF2]">
                    {app.pitchSummary}
                  </p>
                  {app.sampleProofLinks && app.sampleProofLinks.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#3B315E]/60">
                      <span className="text-[10px] font-bold uppercase text-[#A79EC2]">
                        Sample Proof Links:
                      </span>
                      {app.sampleProofLinks.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#3B315E] bg-[#130F21] px-2 py-0.5 font-mono text-[11px] text-[#C4B5FD] hover:text-white"
                        >
                          <span className="max-w-[260px] truncate">{url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Review Controls */}
                {app.provisionedAccount && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#166534]/60 bg-[#0B2319] px-3.5 py-2.5 text-xs text-[#6EE7B7]">
                    <span>
                      CMS Account Created: <strong className="font-mono">{app.provisionedAccount.email}</strong> ({app.provisionedAccount.role})
                    </span>
                    {app.reviewNote && (
                      <span className="text-[#A79EC2]">Note: {app.reviewNote}</span>
                    )}
                  </div>
                )}

                {!isDone && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <input
                      value={noteById[app.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional internal review note (why approved/shortlisted/declined)..."
                      className="h-10 min-w-[240px] flex-1 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {app.status !== 'shortlisted' && (
                        <button
                          type="button"
                          disabled={busyId === app.id}
                          onClick={() => handleStatusDecision(app, 'shortlisted')}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#F59E0B]/40 bg-[#422006] px-3.5 text-xs font-bold text-[#FDE68A] hover:bg-[#5B2C08] disabled:opacity-50"
                        >
                          <Star className="h-3.5 w-3.5" />
                          <span>Shortlist</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => handleStatusDecision(app, 'rejected')}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3.5 text-xs font-bold text-[#FCA5A5] hover:bg-[#5B1A29] disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Decline</span>
                      </button>
                      {canProvision ? (
                        <button
                          type="button"
                          disabled={busyId === app.id}
                          onClick={() => openApproveModal(app)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white transition hover:bg-[#5A22BD] disabled:opacity-50"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Approve &amp; Create Login</span>
                        </button>
                      ) : (
                        <span className="inline-flex h-10 items-center rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-[11px] font-semibold text-[#A79EC2]">
                          Team Coordinator / Super Admin creates login
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Approve & Create CMS User Modal */}
      <ModalDialog
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title={`Approve & Provision CMS Login — ${approveTarget?.fullName ?? ''}`}
        subtitle="Review their requested access, assign exact role & games, and set their User ID + Password."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setApproveTarget(null)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="approve-provision-form"
              disabled={provisioning}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {provisioning ? 'Provisioning...' : 'Approve & Create Account'}
            </button>
          </>
        }
      >
        <form
          id="approve-provision-form"
          onSubmit={handleApproveAndProvision}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                CMS User ID (Login Email)
              </label>
              <input
                required
                type="email"
                value={accEmail}
                onChange={(e) => setAccEmail(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Display Name
              </label>
              <input
                required
                value={accDisplayName}
                onChange={(e) => setAccDisplayName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Initial Login Password (Min 6 chars)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
                <input
                  required
                  minLength={6}
                  value={accPassword}
                  onChange={(e) => setAccPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-9 pr-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
              <button
                type="button"
                onClick={() => setAccPassword(generateStrongPassword())}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Generate</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Assigned CMS Role
            </label>
            <select
              value={accRole}
              onChange={(e) => {
                const next = e.target.value as AdminRole
                setAccRole(next)
                if (next === 'contributor') setAccRequireApproval(true)
              }}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            >
              {assignableRoles.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {ROLE_DESCRIPTIONS[roleKey]?.label ?? roleKey}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#A79EC2]">
              {ROLE_DESCRIPTIONS[accRole]?.summary}
            </p>
          </div>

          {isGameScopedRole(accRole) && (
            <div className="space-y-2 rounded-xl border border-[#3B315E] bg-[#0B0816] p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-[#C4B5FD]">
                  Assigned Games Scope
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#F4F1FA]">
                  <input
                    type="checkbox"
                    checked={accAllGames}
                    onChange={(e) => setAccAllGames(e.target.checked)}
                    className="h-4 w-4 accent-[#6B2CD9]"
                  />
                  <span>All Games Access</span>
                </label>
              </div>
              {!accAllGames && (
                <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
                  {games.map((g) => {
                    const checked = accGameIds.includes(g.id)
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setAccGameIds((prev) =>
                            prev.includes(g.id)
                              ? prev.filter((id) => id !== g.id)
                              : [...prev, g.id]
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                          checked
                            ? 'border-[#8B5CF6] bg-[#231048] text-white'
                            : 'border-[#3B315E] bg-[#130F21] text-[#A79EC2]'
                        }`}
                      >
                        {g.shortName}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3.5 py-2.5 text-xs text-[#F4F1FA]">
            <input
              type="checkbox"
              disabled={accRole === 'contributor'}
              checked={accRole === 'contributor' ? true : accRequireApproval}
              onChange={(e) => setAccRequireApproval(e.target.checked)}
              className="h-4 w-4 accent-[#6B2CD9]"
            />
            <span>
              <strong>Approval Mode (Review Queue):</strong> Route all edits from this member to Review Queue before going live
            </span>
          </label>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Internal Approval Note (optional)
            </label>
            <input
              value={accReviewNote}
              onChange={(e) => setAccReviewNote(e.target.value)}
              placeholder="e.g. Start on Contributor for BGMI & S8UL org updates"
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            />
          </div>

          {provisionError && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {provisionError}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
