'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Copy,
  Info,
  Megaphone,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from 'lucide-react'
import { readApiJson } from '@/lib/api-client'
import { formatIstDateTime } from '@/lib/date-format'

export interface AlertRuleRow {
  ruleKey: string
  title: string
  description: string
  category: string
  isEnabled: boolean
  config: Record<string, unknown>
  updatedByEmail?: string | null
  lastTriggeredAt?: Date | string | null
  updatedAt?: Date | string
}

export interface AlertCampaignRow {
  id: string
  senderEmail: string
  audienceType: string
  targetEmails: string[]
  targetRole: string | null
  category: string
  severity: string
  title: string
  message: string
  actionUrl: string | null
  actionLabel: string | null
  recipientCount: number
  deliveredCount?: number
  readCount?: number
  createdAt: Date | string
}

export interface AlertRecipientUser {
  id: string
  email: string
  displayName: string
  role: string
  requireApproval: boolean
  canPublishDirectly?: boolean
  assignedGameIds?: string[]
  allGamesAccess?: boolean
  isActive: boolean
}

export interface AlertGameOption {
  id: string
  name: string
  shortName: string
}

const QUICK_TEMPLATES = [
  {
    name: 'Pending Task Nudge',
    category: 'pending_task',
    severity: 'warning' as const,
    title: 'Action Needed: Clear Pending & Returned Tasks',
    message:
      'Please open My Activity / Review Queue to address any returned submissions or pending reviews before today’s tournament updates go live.',
    actionUrl: '/activity?tab=returned',
    actionLabel: 'Check My Activity',
  },
  {
    name: 'Proof URL Reminder',
    category: 'policy_update',
    severity: 'info' as const,
    title: 'Reminder: Always Attach Official Source Proof URLs',
    message:
      'All roster transfers, player career stats, and tournament updates require an official social announcement or Liquipedia proof URL.',
    actionUrl: '/transfers',
    actionLabel: 'Open Rostermania',
  },
  {
    name: 'Urgent Matchday Alert',
    category: 'urgent_action',
    severity: 'critical' as const,
    title: 'Live Tournament Points Table Update Needed',
    message:
      'Finals lobby matches are live now. Scorers and Stats Leads please update match entries and verify broadcast standings immediately.',
    actionUrl: '/tournaments',
    actionLabel: 'Open Tournaments',
  },
  {
    name: 'Platform Announcement',
    category: 'announcement',
    severity: 'success' as const,
    title: 'New Feature Live in CMS Studio',
    message:
      'My Activity & Global Notifications are now enabled! Contributors can revise & resubmit returned tasks directly inside My Activity.',
    actionUrl: '/activity',
    actionLabel: 'Explore My Activity',
  },
  {
    name: 'MCP Connection Nudge',
    category: 'automation',
    severity: 'warning' as const,
    title: 'Connect Your AI Tool to EsportsTalks MCP',
    message:
      'Speed up data entry by connecting ChatGPT, Claude, or Cursor to our MCP bridge. Open AI Connect to copy your setup key in under 2 minutes.',
    actionUrl: '/ai-connect',
    actionLabel: 'Open AI Connect',
  },
  {
    name: 'Game Lead Check-in',
    category: 'pending_task',
    severity: 'info' as const,
    title: 'Weekly Game Division Audit & Queue Check',
    message:
      'Game Leads: please review pending submissions for your assigned title, confirm tournament standings are up to date, and flag any blockers.',
    actionUrl: '/reviews',
    actionLabel: 'Review Queue',
  },
]

const ACTION_ROUTE_CHIPS = [
  { label: 'My Activity (Returned)', url: '/activity?tab=returned', cta: 'Fix Returned Tasks' },
  { label: 'Review Queue', url: '/reviews', cta: 'Open Review Queue' },
  { label: 'Tournaments', url: '/tournaments', cta: 'Open Tournaments' },
  { label: 'Players', url: '/players', cta: 'Open Players' },
  { label: 'Game Codex', url: '/codex', cta: 'Open Codex' },
]

const ROLE_OPTIONS = [
  { value: 'contributor', label: 'Contributors (Approval Mode)' },
  { value: 'writer', label: 'Newsroom Writers' },
  { value: 'game_editor', label: 'Game Data Editors' },
  { value: 'tournament_scorer', label: 'Tournament Scorers' },
  { value: 'rostermania_editor', label: 'Rostermania Editors' },
  { value: 'game_lead', label: 'Game Leads' },
  { value: 'game_reviewer', label: 'Game Reviewers' },
  { value: 'stats_lead', label: 'Stats Leads' },
  { value: 'managing_editor', label: 'Managing Editors' },
  { value: 'media_curator', label: 'Media Curators' },
  { value: 'team_coordinator', label: 'Team Coordinators' },
]

function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    severity === 'critical'
      ? 'bg-[#3A121B] text-[#FCA5A5] border-[#7F1D1D]'
      : severity === 'warning'
        ? 'bg-[#422006] text-[#FDE68A] border-[#F59E0B]/40'
        : severity === 'success'
          ? 'bg-[#123828] text-[#6EE7B7] border-[#166534]'
          : 'bg-[#16161F] text-[#C4B5FD] border-[#2E2E3D]'
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${cls}`}
    >
      {severity}
    </span>
  )
}

export function AlertsManager({
  initialRules,
  initialCampaigns,
  recipients,
  games = [],
}: {
  initialRules: AlertRuleRow[]
  initialCampaigns: AlertCampaignRow[]
  recipients: AlertRecipientUser[]
  games?: AlertGameOption[]
}) {
  const router = useRouter()
  const [rules, setRules] = useState(initialRules)
  const [campaigns, setCampaigns] = useState(initialCampaigns)
  const [activeTab, setActiveTab] = useState<'send' | 'automations' | 'history'>('send')

  // Composer State
  const [audienceType, setAudienceType] = useState<
    'all' | 'users' | 'roles' | 'approval_mode' | 'direct_publish' | 'game'
  >('all')
  const [selectedEmails, setSelectedEmails] = useState<string[]>([])
  const [excludedEmails, setExcludedEmails] = useState<string[]>([])
  const [showExclusions, setShowExclusions] = useState(false)
  const [includeSelf, setIncludeSelf] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['contributor'])
  const [targetGameId, setTargetGameId] = useState<string>(games[0]?.id ?? '')
  const [category, setCategory] = useState('announcement')
  const [severity, setSeverity] = useState<'info' | 'success' | 'warning' | 'critical'>('info')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [actionUrl, setActionUrl] = useState('')
  const [actionLabel, setActionLabel] = useState('')
  const [sending, setSending] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null)

  // Automation Rule Config Edits
  const [ruleAfterHours, setRuleAfterHours] = useState<number>(() => {
    const r = initialRules.find((x) => x.ruleKey === 'pending_task_reminder')
    const v = r?.config?.afterHours
    return typeof v === 'number' ? v : 24
  })
  const [ruleCooldownHours, setRuleCooldownHours] = useState<number>(() => {
    const r = initialRules.find((x) => x.ruleKey === 'pending_task_reminder')
    const v = r?.config?.cooldownHours
    return typeof v === 'number' ? v : 24
  })
  const [busyRuleKey, setBusyRuleKey] = useState<string | null>(null)

  // Read-Receipt Drilldown state
  const [receiptCampaign, setReceiptCampaign] = useState<AlertCampaignRow | null>(null)
  const [receiptLoading, setReceiptLoading] = useState(false)
  const [receiptData, setReceiptData] = useState<{
    read: { email: string; readAt: string | null }[]
    unread: { email: string }[]
  }>({ read: [], unread: [] })

  async function openReceipts(camp: AlertCampaignRow) {
    setReceiptCampaign(camp)
    setReceiptLoading(true)
    setReceiptData({ read: [], unread: [] })
    try {
      const res = await fetch(`/api/alerts/receipts?campaignId=${encodeURIComponent(camp.id)}`, {
        cache: 'no-store',
      })
      if (res.ok) {
        const json = (await res.json()) as {
          read?: { email: string; readAt: string | null }[]
          unread?: { email: string }[]
        }
        setReceiptData({ read: json.read ?? [], unread: json.unread ?? [] })
      }
    } finally {
      setReceiptLoading(false)
    }
  }

  const filteredRecipients = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return recipients
    return recipients.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    )
  }, [recipients, userSearch])

  function toggleRecipientEmail(email: string) {
    const clean = email.toLowerCase()
    setSelectedEmails((prev) =>
      prev.includes(clean) ? prev.filter((e) => e !== clean) : [...prev, clean]
    )
  }

  function toggleExcludedEmail(email: string) {
    const clean = email.toLowerCase()
    setExcludedEmails((prev) =>
      prev.includes(clean) ? prev.filter((e) => e !== clean) : [...prev, clean]
    )
  }

  function toggleTargetRole(roleVal: string) {
    setSelectedRoles((prev) =>
      prev.includes(roleVal) ? prev.filter((r) => r !== roleVal) : [...prev, roleVal]
    )
  }

  const estimatedTargets = useMemo(() => {
    let pool = recipients
    if (audienceType === 'users') {
      const set = new Set(selectedEmails)
      pool = recipients.filter((u) => set.has(u.email.toLowerCase()))
    } else if (audienceType === 'roles') {
      const set = new Set(selectedRoles)
      pool = recipients.filter((u) => set.has(u.role))
    } else if (audienceType === 'approval_mode') {
      pool = recipients.filter((u) => Boolean(u.requireApproval) || u.role === 'contributor')
    } else if (audienceType === 'direct_publish') {
      pool = recipients.filter((u) => Boolean(u.canPublishDirectly) && u.role !== 'contributor')
    } else if (audienceType === 'game') {
      pool = targetGameId
        ? recipients.filter(
            (u) => Boolean(u.allGamesAccess) || (u.assignedGameIds ?? []).includes(targetGameId)
          )
        : []
    }
    if (excludedEmails.length > 0) {
      const ex = new Set(excludedEmails)
      pool = pool.filter((u) => !ex.has(u.email.toLowerCase()))
    }
    return pool
  }, [recipients, audienceType, selectedEmails, selectedRoles, targetGameId, excludedEmails])

  function applyTemplate(tpl: (typeof QUICK_TEMPLATES)[number]) {
    setCategory(tpl.category)
    setSeverity(tpl.severity)
    setTitle(tpl.title)
    setMessage(tpl.message)
    setActionUrl(tpl.actionUrl)
    setActionLabel(tpl.actionLabel)
  }

  async function handleSendAlert(e: React.FormEvent) {
    e.preventDefault()
    setStatusMsg(null)
    if (audienceType === 'users' && selectedEmails.length === 0) {
      setStatusMsg({
        ok: false,
        text: 'Select at least one specific CMS user to target.',
      })
      return
    }
    if (audienceType === 'roles' && selectedRoles.length === 0) {
      setStatusMsg({
        ok: false,
        text: 'Select at least one role group to target.',
      })
      return
    }
    if (audienceType === 'game' && !targetGameId) {
      setStatusMsg({
        ok: false,
        text: 'Select a game to target its assigned team.',
      })
      return
    }
    setSending(true)
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audienceType,
          targetEmails: audienceType === 'users' ? selectedEmails : [],
          targetRoles: audienceType === 'roles' ? selectedRoles : [],
          targetGameId: audienceType === 'game' ? targetGameId : null,
          excludeEmails: excludedEmails,
          includeSelf,
          category,
          severity,
          title,
          message,
          actionUrl: actionUrl.trim() || null,
          actionLabel: actionLabel.trim() || null,
        }),
      })
      const { ok, data, error } = await readApiJson<{
        error?: string
        campaign?: AlertCampaignRow
      }>(res, 'Failed to dispatch alert')
      if (!ok || !data?.campaign) {
        setStatusMsg({
          ok: false,
          text: error ?? 'Failed to dispatch alert',
        })
        return
      }
      setCampaigns((prev) => [
        { ...data.campaign!, deliveredCount: data.campaign!.recipientCount, readCount: 0 },
        ...prev,
      ])
      setTitle('')
      setMessage('')
      setActionUrl('')
      setActionLabel('')
      setStatusMsg({
        ok: true,
        text: `Alert delivered to ${data.campaign.recipientCount} CMS team member(s)!`,
      })
      window.dispatchEvent(new Event('cms-notifications-refresh'))
      router.refresh()
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error dispatching alert',
      })
    } finally {
      setSending(false)
    }
  }

  async function handleToggleRule(rule: AlertRuleRow, nextEnabled: boolean) {
    setBusyRuleKey(rule.ruleKey)
    setStatusMsg(null)
    try {
      const configPayload =
        rule.ruleKey === 'pending_task_reminder'
          ? { afterHours: ruleAfterHours, cooldownHours: ruleCooldownHours }
          : undefined
      const res = await fetch('/api/alerts/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ruleKey: rule.ruleKey,
          isEnabled: nextEnabled,
          ...(configPayload ? { config: configPayload } : {}),
        }),
      })
      const { ok, data, error } = await readApiJson<{
        error?: string
        rule?: AlertRuleRow
      }>(res, 'Failed to update automation rule')
      if (!ok || !data?.rule) {
        setStatusMsg({
          ok: false,
          text: error ?? 'Failed to update automation rule',
        })
        return
      }
      setRules((prev) =>
        prev.map((r) => (r.ruleKey === rule.ruleKey ? data.rule! : r))
      )
      setStatusMsg({
        ok: true,
        text: `${rule.title} is now ${nextEnabled ? 'ENABLED' : 'PAUSED'}.`,
      })
    } catch (err) {
      setStatusMsg({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : 'Network error updating automation rule',
      })
    } finally {
      setBusyRuleKey(null)
    }
  }

  async function handleTriggerRule(ruleKey: string) {
    setBusyRuleKey(ruleKey)
    setStatusMsg(null)
    try {
      const res = await fetch('/api/alerts/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruleKey }),
      })
      const { ok, data, error } = await readApiJson<{
        error?: string
        sent?: number
      }>(res, 'Trigger failed')
      if (!ok) {
        setStatusMsg({ ok: false, text: error ?? 'Trigger failed' })
        return
      }
      setStatusMsg({
        ok: true,
        text: `Automation sweep completed: ${data?.sent ?? 0} reminder notification(s) dispatched.`,
      })
      window.dispatchEvent(new Event('cms-notifications-refresh'))
      router.refresh()
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error running reminder',
      })
    } finally {
      setBusyRuleKey(null)
    }
  }

  async function handleDeleteCampaign(id: string) {
    if (
      !confirm(
        'Revoke and delete this sent alert? It will also be removed from recipients’ notification bells.'
      )
    ) {
      return
    }
    try {
      const res = await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
      const { ok, error } = await readApiJson(res, 'Failed to revoke alert')
      if (!ok) {
        setStatusMsg({
          ok: false,
          text: error ?? 'Failed to revoke alert',
        })
        return
      }
      setCampaigns((prev) => prev.filter((c) => c.id !== id))
      setStatusMsg({ ok: true, text: 'Alert campaign revoked and deleted.' })
      window.dispatchEvent(new Event('cms-notifications-refresh'))
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Network error revoking alert',
      })
    }
  }

  const enabledRulesCount = rules.filter((r) => r.isEnabled).length

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top KPI Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-3.5 sm:block sm:p-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Active Team Recipients
            </p>
            <p className="mt-0.5 text-[11px] text-[#9A96A8] sm:hidden">
              {recipients.filter((u) => u.requireApproval || u.role === 'contributor').length}{' '}
              in Approval Mode
            </p>
          </div>
          <p className="font-display text-xl font-extrabold text-[#F4F1FA] sm:mt-1.5 sm:text-2xl">
            {recipients.length}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-[#9A96A8] sm:block">
            {recipients.filter((u) => u.requireApproval || u.role === 'contributor').length}{' '}
            in Approval Mode
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-3.5 sm:block sm:p-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Automated Rules Active
            </p>
            <p className="mt-0.5 text-[11px] text-[#9A96A8] sm:hidden">
              Toggle system alerts
            </p>
          </div>
          <p className="font-display text-xl font-extrabold text-[#6EE7B7] sm:mt-1.5 sm:text-2xl">
            {enabledRulesCount} / {rules.length}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-[#9A96A8] sm:block">
            Toggle predefined system alerts anytime
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-3.5 sm:block sm:p-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Sent Alerts
            </p>
            <p className="mt-0.5 text-[11px] text-[#9A96A8] sm:hidden">
              Delivered to user bells
            </p>
          </div>
          <p className="font-display text-xl font-extrabold text-[#C4B5FD] sm:mt-1.5 sm:text-2xl">
            {campaigns.length}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-[#9A96A8] sm:block">
            Delivered straight to CMS header notification bells
          </p>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            statusMsg.ok
              ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
              : 'border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="grid grid-cols-1 gap-2 border-b border-[#24242F] pb-3 sm:flex sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={() => setActiveTab('send')}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition sm:justify-start sm:py-2 ${
            activeTab === 'send'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#C4B5FD] hover:border-[#6B2CD9]'
          }`}
        >
          <Megaphone className="h-3.5 w-3.5 shrink-0" />
          <span>Send Custom Alert</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('automations')}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition sm:justify-start sm:py-2 ${
            activeTab === 'automations'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#C4B5FD] hover:border-[#6B2CD9]'
          }`}
        >
          <Zap className="h-3.5 w-3.5 shrink-0" />
          <span>Automated Alerts ({enabledRulesCount}/{rules.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition sm:justify-start sm:py-2 ${
            activeTab === 'history'
              ? 'bg-[#6B2CD9] text-white'
              : 'border border-[#24242F] bg-[#0F0F15] text-[#C4B5FD] hover:border-[#6B2CD9]'
          }`}
        >
          <BellRing className="h-3.5 w-3.5 shrink-0" />
          <span>Sent History ({campaigns.length})</span>
        </button>
      </div>

      {/* TAB 1: SEND CUSTOM ALERT */}
      {activeTab === 'send' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          <form
            onSubmit={handleSendAlert}
            className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:space-y-5 sm:p-5 lg:col-span-8"
          >
            {/* Quick Templates */}
            <div className="space-y-2 border-b border-[#20202C] pb-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                <Sparkles className="h-3.5 w-3.5" />
                Quick Alert Templates
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.name}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Audience */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
                  1. Choose Recipients
                </label>
                <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD]">
                  Est. {estimatedTargets.length} recipient{estimatedTargets.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    ['all', 'All CMS Users', `Broadcast to all ${recipients.length} active`],
                    ['roles', 'Multi-Role Groups', 'Select 1 or more roles'],
                    ['game', 'By Assigned Game', 'Alert one title’s team'],
                    ['approval_mode', 'Approval Mode Only', 'Contributors needing review'],
                    ['direct_publish', 'Direct Publish Only', 'Leads & trusted editors'],
                    ['users', 'Specific User(s)', 'Pick exact team members'],
                  ] as const
                ).map(([val, lbl, sub]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAudienceType(val)}
                    className={`rounded-xl border p-3 text-left transition ${
                      audienceType === val
                        ? 'border-[#8B5CF6] bg-[#6B2CD9]/20 text-white'
                        : 'border-white/[0.08] bg-[#0A0A0F] text-slate-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{lbl}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{sub}</p>
                  </button>
                ))}
              </div>

              {audienceType === 'users' && (
                <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0A0A0F] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Filter users by name, email, or role..."
                      className="h-9 min-w-[200px] flex-1 rounded-lg border border-white/[0.09] bg-[#0F0F15] px-3 text-xs text-white"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEmails(
                            Array.from(
                              new Set([
                                ...selectedEmails,
                                ...filteredRecipients.map((u) => u.email.toLowerCase()),
                              ])
                            )
                          )
                        }
                        className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-semibold text-slate-300 hover:bg-white/[0.08]"
                      >
                        Select Shown
                      </button>
                      {selectedEmails.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedEmails([])}
                          className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/10"
                        >
                          Clear
                        </button>
                      )}
                      <span className="text-[11px] font-semibold text-[#C4B5FD]">
                        {selectedEmails.length} selected
                      </span>
                    </div>
                  </div>
                  <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                    {filteredRecipients.map((u) => {
                      const clean = u.email.toLowerCase()
                      const checked = selectedEmails.includes(clean)
                      return (
                        <label
                          key={u.id}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs transition ${
                            checked
                              ? 'border-[#8B5CF6]/70 bg-[#6B2CD9]/20'
                              : 'border-white/[0.06] bg-[#0F0F15] hover:border-white/[0.14]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRecipientEmail(u.email)}
                              className="h-4 w-4 accent-[#6B2CD9]"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-bold text-white">
                                {u.displayName}{' '}
                                <span className="font-normal text-slate-400">
                                  ({u.email})
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {(u.requireApproval || u.role === 'contributor') && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                                Approval
                              </span>
                            )}
                            <span className="rounded bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                              {u.role.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )}

              {audienceType === 'roles' && (
                <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0A0A0F] p-3">
                  <p className="text-[11px] font-semibold text-slate-400">
                    Pick one or more role groups ({selectedRoles.length} selected):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const active = selectedRoles.includes(opt.value)
                      const roleCount = recipients.filter((r) => r.role === opt.value).length
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => toggleTargetRole(opt.value)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-[#8B5CF6] bg-[#6B2CD9]/25 text-white'
                              : 'border-white/[0.08] bg-[#0F0F15] text-slate-400 hover:border-white/20 hover:text-white'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                            {roleCount}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {audienceType === 'game' && (
                <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0A0A0F] p-3">
                  <label className="block text-[11px] font-semibold text-slate-400">
                    Target Game Division (includes team members with All Games Access)
                  </label>
                  <select
                    value={targetGameId}
                    onChange={(e) => setTargetGameId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-white/[0.10] bg-[#0F0F15] px-3 text-xs text-white"
                  >
                    {games.length === 0 ? (
                      <option value="">No games available</option>
                    ) : (
                      games.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.shortName})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Delivery Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0A0A0F] px-3.5 py-2.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeSelf}
                    onChange={(e) => setIncludeSelf(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#6B2CD9]"
                  />
                  <span>Also send a copy to my own inbox</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowExclusions((v) => !v)}
                  className="text-[11px] font-semibold text-[#C4B5FD] hover:text-white"
                >
                  {showExclusions
                    ? 'Hide exclusions'
                    : `Exclude specific users${excludedEmails.length > 0 ? ` (${excludedEmails.length})` : ''}`}
                </button>
              </div>

              {showExclusions && (
                <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#0A0A0F] p-3">
                  {recipients.map((u) => {
                    const clean = u.email.toLowerCase()
                    const isEx = excludedEmails.includes(clean)
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => toggleExcludedEmail(u.email)}
                        className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                          isEx
                            ? 'border-rose-500/50 bg-rose-500/15 text-rose-300 line-through'
                            : 'border-white/[0.08] bg-[#0F0F15] text-slate-400 hover:text-white'
                        }`}
                      >
                        {u.displayName}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Category + Severity */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
                  Alert Type / Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
                >
                  <option value="announcement">System Announcement</option>
                  <option value="pending_task">Pending Task Reminder</option>
                  <option value="returned_task">Returned Task Notice</option>
                  <option value="policy_update">Editorial / Proof Policy</option>
                  <option value="maintenance">Maintenance / Ops Window</option>
                  <option value="urgent_action">Urgent Action Required</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
                  Severity Level
                </label>
                <select
                  value={severity}
                  onChange={(e) =>
                    setSeverity(
                      e.target.value as 'info' | 'success' | 'warning' | 'critical'
                    )
                  }
                  className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
                >
                  <option value="info">Info (Standard Notice)</option>
                  <option value="success">Success (Release / Positive)</option>
                  <option value="warning">Warning (Action Recommended)</option>
                  <option value="critical">Critical (Urgent / High Priority)</option>
                </select>
              </div>
            </div>

            {/* Title & Message */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
                Alert Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. BGMI LAN Match Scoring Checklist or Returned Tasks Reminder"
                className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
                Alert Message
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write clear instructions for your team..."
                className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-xs text-[#F4F1FA]"
              />
            </div>

            {/* Optional Deep Link */}
            <div className="space-y-2 rounded-xl border border-[#2C244A] bg-[#0A0A0F] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                Optional Click-Through Destination
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ACTION_ROUTE_CHIPS.map((chip) => (
                  <button
                    key={chip.url}
                    type="button"
                    onClick={() => {
                      setActionUrl(chip.url)
                      setActionLabel(chip.cta)
                    }}
                    className="rounded-md border border-[#24242F] bg-[#0F0F15] px-2.5 py-1 text-[10px] font-semibold text-[#9A96A8] hover:border-[#6B2CD9] hover:text-white"
                  >
                    + {chip.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <input
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="CMS route or URL (e.g. /activity?tab=returned)"
                  className="h-9 rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
                />
                <input
                  value={actionLabel}
                  onChange={(e) => setActionLabel(e.target.value)}
                  placeholder="Button label (e.g. Open My Activity)"
                  className="h-9 rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 text-xs text-[#F4F1FA]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#6B2CD9] px-6 text-xs font-bold text-white transition hover:bg-[#5A22BD] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Dispatching Alert...' : 'Send Alert Now'}
              </button>
            </div>
          </form>

          {/* Live Bell Notification Preview */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
                Notification Bell Preview
              </p>
              <div className="mt-3 rounded-xl border border-[#2E2E3D] bg-[#0A0A0F] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={severity} />
                  <span className="text-[10px] font-semibold uppercase text-[#9A96A8]">
                    {category.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="flex items-start gap-2 pt-1">
                  {severity === 'critical' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" />
                  ) : severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                  ) : severity === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F4F1FA]">
                      {title.trim() || 'Alert Headline Preview'}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-[#9A96A8]">
                      {message.trim() ||
                        'Your alert message will appear cleanly inside every targeted CMS user’s header notification popover.'}
                    </p>
                  </div>
                </div>
                {actionUrl.trim() && (
                  <div className="pt-1">
                    <span className="inline-block rounded bg-[#6B2CD9] px-2.5 py-1 text-[10px] font-bold text-white">
                      {actionLabel.trim() || 'Open'} →
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0A0A0F] p-3 text-[11px] text-slate-400">
                <p className="font-bold text-white">Target Summary ({estimatedTargets.length}):</p>
                <p className="mt-1">
                  {audienceType === 'all'
                    ? `All active CMS team members (${estimatedTargets.length})`
                    : audienceType === 'roles'
                      ? `Roles: ${selectedRoles.join(', ') || 'None selected'}`
                      : audienceType === 'game'
                        ? `Assigned to ${games.find((g) => g.id === targetGameId)?.name ?? 'selected game'}`
                        : audienceType === 'approval_mode'
                          ? `All Approval Mode contributors (${estimatedTargets.length})`
                          : audienceType === 'direct_publish'
                            ? `All Direct Publish editors & leads (${estimatedTargets.length})`
                            : selectedEmails.length > 0
                              ? `${selectedEmails.length} specific user(s): ${selectedEmails.slice(0, 3).join(', ')}${selectedEmails.length > 3 ? '...' : ''}`
                              : 'No specific users selected yet'}
                </p>
                {(excludedEmails.length > 0 || !includeSelf) && (
                  <p className="mt-1 text-[10px] text-slate-500">
                    {!includeSelf ? 'Sender excluded' : ''}
                    {!includeSelf && excludedEmails.length > 0 ? ' · ' : ''}
                    {excludedEmails.length > 0 ? `${excludedEmails.length} user(s) excluded` : ''}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PREDEFINED AUTOMATED ALERTS */}
      {activeTab === 'automations' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 text-xs text-[#9A96A8]">
            Toggle automated system alerts on or off across the entire CMS.
            Future alert rules automatically plug into this panel.
          </div>

          <div className="space-y-3">
            {rules.map((rule) => {
              const isPendingReminderRule = rule.ruleKey === 'pending_task_reminder'
              const isMcpReminderRule = rule.ruleKey === 'mcp_connection_reminder'
              const isReminderRule = isPendingReminderRule || isMcpReminderRule
              return (
                <div
                  key={rule.ruleKey}
                  className="space-y-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#16161F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD]">
                          {rule.category}
                        </span>
                        <h3 className="text-sm font-bold text-[#F4F1FA]">
                          {rule.title}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            rule.isEnabled
                              ? 'bg-[#123828] text-[#6EE7B7]'
                              : 'bg-[#1E1E29] text-[#9A96A8]'
                          }`}
                        >
                          {rule.isEnabled ? 'Enabled' : 'Off'}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#9A96A8]">
                        {rule.description}
                      </p>
                      <p className="text-[11px] text-[#7E749E]">
                        {rule.lastTriggeredAt
                          ? `Last triggered: ${formatIstDateTime(rule.lastTriggeredAt)}`
                          : 'Not triggered yet'}
                        {rule.updatedByEmail
                          ? ` · Updated by ${rule.updatedByEmail}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPendingReminderRule && (
                        <button
                          type="button"
                          disabled={busyRuleKey === rule.ruleKey}
                          onClick={() => handleTriggerRule(rule.ruleKey)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-bold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white disabled:opacity-50"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Run Reminder Now
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyRuleKey === rule.ruleKey}
                        onClick={() => handleToggleRule(rule, !rule.isEnabled)}
                        className={`h-9 rounded-lg px-4 text-xs font-bold transition disabled:opacity-50 ${
                          rule.isEnabled
                            ? 'border border-[#5C1D2B] bg-[#3A121B] text-[#FCA5A5] hover:bg-[#5B1A29]'
                            : 'bg-[#12694A] text-white hover:bg-[#15805A]'
                        }`}
                      >
                        {rule.isEnabled ? 'Turn Off' : 'Turn On'}
                      </button>
                    </div>
                  </div>

                  {isPendingReminderRule && (
                    <div className="flex flex-wrap items-end gap-4 rounded-xl border border-[#20202C] bg-[#0A0A0F] p-3.5 text-xs">
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                          Trigger After (Hours Pending)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={720}
                          value={ruleAfterHours}
                          onChange={(e) =>
                            setRuleAfterHours(Math.max(1, Number(e.target.value) || 24))
                          }
                          className="h-8 w-24 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 font-mono text-[#F4F1FA]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase text-[#9A96A8]">
                          Cooldown Between Reminders (Hours)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={720}
                          value={ruleCooldownHours}
                          onChange={(e) =>
                            setRuleCooldownHours(
                              Math.max(1, Number(e.target.value) || 24)
                            )
                          }
                          className="h-8 w-24 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 font-mono text-[#F4F1FA]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busyRuleKey === rule.ruleKey}
                        onClick={() => handleToggleRule(rule, rule.isEnabled)}
                        className="h-8 rounded-lg bg-[#6B2CD9] px-3.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
                      >
                        Save Timing Config
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SENT HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-10 text-center text-xs text-[#9A96A8]">
              No manual Super Admin alerts have been sent yet.
            </div>
          ) : (
            campaigns.map((camp) => {
              const targetSummary =
                camp.audienceType === 'all'
                  ? 'All CMS Users'
                  : camp.audienceType === 'role'
                    ? `Role: ${camp.targetRole ?? '—'}`
                    : `Users (${camp.targetEmails.join(', ')})`
              return (
                <div
                  key={camp.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5"
                >
                  <div className="max-w-2xl space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={camp.severity} />
                      <span className="rounded bg-[#16161F] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                        {camp.category.replace(/_/g, ' ')}
                      </span>
                      <h3 className="text-sm font-bold text-[#F4F1FA]">
                        {camp.title}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-[#9A96A8]">
                      {camp.message}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#7E749E]">
                      <span className="inline-flex items-center gap-1 text-[#C4B5FD]">
                        <Users className="h-3 w-3" />
                        {targetSummary}
                      </span>
                      <span>
                        Read: {camp.readCount ?? 0} /{' '}
                        {camp.deliveredCount ?? camp.recipientCount}
                      </span>
                      <span>
                        Sent by {camp.senderEmail} on{' '}
                        {formatIstDateTime(camp.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void openReceipts(camp)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-3 text-xs font-semibold text-white hover:border-[#8B5CF6]"
                    >
                      <Users className="h-3.5 w-3.5 text-[#C4B5FD]" />
                      Receipts ({camp.readCount ?? 0}/{camp.deliveredCount ?? camp.recipientCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(camp.category)
                        setSeverity(
                          camp.severity === 'success' ||
                            camp.severity === 'warning' ||
                            camp.severity === 'critical'
                            ? camp.severity
                            : 'info'
                        )
                        setTitle(camp.title)
                        setMessage(camp.message)
                        setActionUrl(camp.actionUrl ?? '')
                        setActionLabel(camp.actionLabel ?? '')
                        setActiveTab('send')
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Reuse
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCampaign(camp.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] hover:bg-[#5B1A29]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Revoke
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Read-Receipt Drilldown Modal */}
      {receiptCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setReceiptCampaign(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#2E2E3D] bg-[#0F0F15] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#24242F] bg-[#14141C] px-5 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Read Receipts — {receiptCampaign.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {receiptData.read.length} read · {receiptData.unread.length} unread
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptCampaign(null)}
                className="rounded-lg border border-[#2E2E3D] px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-5">
              {receiptLoading ? (
                <p className="py-8 text-center text-xs text-slate-400">Loading receipts...</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-amber-500/25 bg-[#0A0A0F] p-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Unread ({receiptData.unread.length})
                      </p>
                      {receiptData.unread.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAudienceType('users')
                            setSelectedEmails(receiptData.unread.map((u) => u.email.toLowerCase()))
                            setCategory(receiptCampaign.category)
                            setSeverity('warning')
                            setTitle(`Reminder: ${receiptCampaign.title}`)
                            setMessage(receiptCampaign.message)
                            setActionUrl(receiptCampaign.actionUrl ?? '')
                            setActionLabel(receiptCampaign.actionLabel ?? '')
                            setReceiptCampaign(null)
                            setActiveTab('send')
                          }}
                          className="rounded-md bg-amber-500 px-2 py-1 text-[10px] font-black text-black hover:bg-amber-400"
                        >
                          Re-nudge Unread →
                        </button>
                      )}
                    </div>
                    {receiptData.unread.length === 0 ? (
                      <p className="text-xs text-slate-500">Everyone has read this alert!</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-slate-300">
                        {receiptData.unread.map((u) => (
                          <li key={u.email} className="truncate rounded bg-[#14141C] px-2.5 py-1.5">
                            {u.email}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-emerald-500/25 bg-[#0A0A0F] p-3.5">
                    <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Read ({receiptData.read.length})
                    </p>
                    {receiptData.read.length === 0 ? (
                      <p className="text-xs text-slate-500">No reads yet.</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-slate-300">
                        {receiptData.read.map((u) => (
                          <li key={u.email} className="flex items-center justify-between gap-2 rounded bg-[#14141C] px-2.5 py-1.5">
                            <span className="truncate">{u.email}</span>
                            {u.readAt && (
                              <span className="shrink-0 font-mono text-[10px] text-emerald-400">
                                {formatIstDateTime(u.readAt)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
