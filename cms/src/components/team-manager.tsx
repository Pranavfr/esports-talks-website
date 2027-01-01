'use client'

import { useMemo, useState } from 'react'
import { Check, Eye, EyeOff, KeyRound, Link2, Pencil, Plus, RotateCcw, Search, Shield, Trash2 } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import {
  ALL_CMS_PERMISSIONS,
  COORDINATOR_FORBIDDEN_PERMISSIONS,
  COORDINATOR_MANAGED_ROLES,
  GAME_LEAD_MANAGED_ROLES,
  getRoleLevel,
  isGameScopedRole,
  PERMISSION_METADATA,
  ROLE_DESCRIPTIONS,
  ROLE_LEVELS,
  ROLE_PERMISSIONS,
  type AdminRole,
  type CmsPermission,
} from '@esportstalks/backend/rbac'

interface GameOption {
  id: string
  shortName: string
  name: string
}

interface AdminMember {
  id: string
  email: string
  displayName: string
  publicName?: string | null
  role: string
  assignedGameIds: string[]
  allGamesAccess: boolean
  customPermissions: CmsPermission[]
  revokedPermissions: CmsPermission[]
  canPublishDirectly: boolean
  requireApproval: boolean
  isActive: boolean
  hasPassword: boolean
}

const PERMISSION_GROUPS: Array<'Esports' | 'Stats' | 'Editorial' | 'Admin'> = [
  'Esports',
  'Stats',
  'Editorial',
  'Admin',
]

export function TeamManager({
  initialMembers,
  games,
  currentActorRole = 'super_admin',
}: {
  initialMembers: AdminMember[]
  games: GameOption[]
  currentActorRole?: string
}) {
  const isCoordinator = currentActorRole === 'team_coordinator'
  const isGameLead = currentActorRole === 'game_lead'
  const assignableRoles: AdminRole[] = isCoordinator
    ? COORDINATOR_MANAGED_ROLES
    : isGameLead
      ? GAME_LEAD_MANAGED_ROLES
      : (Object.keys(ROLE_DESCRIPTIONS) as AdminRole[])
  const [members, setMembers] = useState(initialMembers)
  const [activeTab, setActiveTab] = useState<'members' | 'matrix' | 'presets'>('members')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [authFilter, setAuthFilter] = useState<'all' | 'custom' | 'env'>('all')
  const [gameFilter, setGameFilter] = useState('all')

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((m) => {
      if (roleFilter !== 'all' && m.role !== roleFilter) return false
      if (statusFilter === 'active' && !m.isActive) return false
      if (statusFilter === 'inactive' && m.isActive) return false
      if (authFilter === 'custom' && !m.hasPassword) return false
      if (authFilter === 'env' && m.hasPassword) return false
      if (gameFilter !== 'all') {
        if (!isGameScopedRole(m.role)) return false
        if (!m.allGamesAccess && !m.assignedGameIds.includes(gameFilter)) return false
      }
      if (!q) return true
      return (
        m.displayName.toLowerCase().includes(q) ||
        (m.publicName ?? '').toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      )
    })
  }, [members, search, roleFilter, statusFilter, authFilter, gameFilter])

  const hasActiveFilters =
    Boolean(search.trim()) ||
    roleFilter !== 'all' ||
    statusFilter !== 'all' ||
    authFilter !== 'all' ||
    gameFilter !== 'all'
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminMember | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [publicName, setPublicName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<AdminRole>('game_editor')
  const [allGamesAccess, setAllGamesAccess] = useState(false)
  const [assignedGameIds, setAssignedGameIds] = useState<string[]>([])
  const [customPermissions, setCustomPermissions] = useState<CmsPermission[]>([])
  const [revokedPermissions, setRevokedPermissions] = useState<CmsPermission[]>([])
  const [canPublishDirectly, setCanPublishDirectly] = useState(true)
  const [requireApproval, setRequireApproval] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [msg, setMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null)

  async function handleCopyInviteLink(member: AdminMember) {
    setErrorMsg(null)
    try {
      const res = await fetch('/api/team/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: member.id }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        setupUrl?: string
        welcomeMessage?: string
        error?: string
      }
      if (!res.ok || !data.setupUrl) {
        setErrorMsg(data.error || 'Could not generate setup link.')
        return
      }
      await navigator.clipboard.writeText(data.welcomeMessage || data.setupUrl)
      setCopiedInviteId(member.id)
      setMsg(`Copied ready-to-send welcome message + setup link for ${member.email}.`)
      setTimeout(() => setCopiedInviteId((cur) => (cur === member.id ? null : cur)), 2500)
    } catch {
      setErrorMsg('Could not copy setup link.')
    }
  }

  function resetForm() {
    setEditingId(null)
    setEmail('')
    setDisplayName('')
    setPublicName('')
    setPassword('')
    setShowPassword(false)
    setRole('game_editor')
    setAllGamesAccess(false)
    setAssignedGameIds([])
    setCustomPermissions([])
    setRevokedPermissions([])
    setCanPublishDirectly(true)
    setRequireApproval(false)
    setIsActive(true)
    setMsg(null)
    setErrorMsg(null)
    setModalOpen(true)
  }

  function loadMemberIntoForm(member: AdminMember) {
    setEditingId(member.id)
    setEmail(member.email)
    setDisplayName(member.displayName)
    setPublicName(member.publicName ?? '')
    setPassword('')
    setShowPassword(false)
    setRole(member.role as AdminRole)
    setAllGamesAccess(Boolean(member.allGamesAccess))
    setAssignedGameIds(member.assignedGameIds ?? [])
    setCustomPermissions(member.customPermissions ?? [])
    setRevokedPermissions(member.revokedPermissions ?? [])
    setCanPublishDirectly(member.canPublishDirectly)
    setRequireApproval(Boolean(member.requireApproval) || member.role === 'contributor')
    setIsActive(member.isActive)
    setMsg(null)
    setErrorMsg(null)
    setModalOpen(true)
  }

  function toggleGame(gameId: string) {
    setAssignedGameIds((prev) =>
      prev.includes(gameId)
        ? prev.filter((id) => id !== gameId)
        : [...prev, gameId]
    )
  }

  function isPermissionEnabled(perm: CmsPermission): boolean {
    if (role === 'super_admin') return true
    const defaults = ROLE_PERMISSIONS[role] ?? []
    const inDefault = defaults.includes(perm)
    if (customPermissions.includes(perm)) return true
    if (revokedPermissions.includes(perm)) return false
    return inDefault
  }

  function togglePermission(perm: CmsPermission) {
    if (role === 'super_admin') return
    const defaults = ROLE_PERMISSIONS[role] ?? []
    const inDefault = defaults.includes(perm)
    const currentlyOn = isPermissionEnabled(perm)

    if (currentlyOn) {
      // Turn OFF
      setCustomPermissions((prev) => prev.filter((p) => p !== perm))
      if (inDefault) {
        setRevokedPermissions((prev) =>
          prev.includes(perm) ? prev : [...prev, perm]
        )
      }
    } else {
      // Turn ON
      setRevokedPermissions((prev) => prev.filter((p) => p !== perm))
      if (!inDefault) {
        setCustomPermissions((prev) =>
          prev.includes(perm) ? prev : [...prev, perm]
        )
      }
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          email,
          displayName,
          publicName: publicName.trim() || null,
          ...(password.trim().length > 0 ? { password } : {}),
          role,
          assignedGameIds:
            isGameScopedRole(role) && !allGamesAccess
              ? assignedGameIds
              : [],
          allGamesAccess:
            isGameScopedRole(role)
              ? allGamesAccess
              : false,
          customPermissions: role === 'super_admin' ? [] : customPermissions,
          revokedPermissions: role === 'super_admin' ? [] : revokedPermissions,
          canPublishDirectly: role === 'contributor' ? false : canPublishDirectly,
          requireApproval: role === 'contributor' ? true : requireApproval,
          isActive,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        member?: AdminMember
      }
      if (!res.ok || !data.member) {
        setErrorMsg(data.error ?? 'Failed to save admin member')
        return
      }
      const savedMember = data.member
      setMembers((prev) => {
        const exists = prev.some(
          (m) => m.id === savedMember.id || m.email === savedMember.email
        )
        if (exists) {
          return prev.map((m) =>
            m.id === savedMember.id || m.email === savedMember.email
              ? savedMember
              : m
          )
        }
        return [...prev, savedMember]
      })
      setMsg(
        editingId
          ? `Updated ${savedMember.displayName} (${savedMember.email}).`
          : `Created ${savedMember.displayName} (${savedMember.email}).`
      )
      setPassword('')
      if (!editingId) {
        resetForm()
        setMsg(`Created ${savedMember.displayName} (${savedMember.email}).`)
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDeleteMember() {
    if (!deleteTarget) return
    setDeleting(true)
    setErrorMsg(null)
    setMsg(null)
    try {
      const res = await fetch(
        `/api/team?id=${encodeURIComponent(deleteTarget.id)}`,
        {
          method: 'DELETE',
        }
      )
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to delete member')
        return
      }
      setMembers((prev) => prev.filter((m) => m.id !== deleteTarget.id))
      if (editingId === deleteTarget.id) resetForm()
      setMsg(`Removed ${deleteTarget.email} from CMS team.`)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* 3-Tab Header: Members | Permission Matrix | Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'members' as const, label: `Members (${members.length})` },
            { id: 'matrix' as const, label: 'Permission Matrix' },
            { id: 'presets' as const, label: 'Quick Presets' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-[#6B2CD9] text-white'
                  : 'text-[#9A96A8] hover:bg-[#16161F] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="hidden px-2 font-mono text-[10px] font-semibold text-[#8E84AE] sm:inline">
          5-Tier Hierarchy · Your Level: {getRoleLevel(currentActorRole)}
        </span>
      </div>

      {activeTab === 'matrix' && (
        <div className="overflow-x-auto rounded-xl border border-[#24242F] bg-[#0F0F15]">
          <table className="w-full min-w-[960px] border-collapse text-left text-[11px]">
            <thead className="border-b border-[#24242F] bg-[#16161F]">
              <tr>
                <th className="sticky left-0 z-10 min-w-[210px] bg-[#16161F] px-3 py-2.5 font-bold uppercase tracking-wider text-[#C4B5FD]">
                  Permission
                </th>
                {(Object.keys(ROLE_LEVELS) as AdminRole[])
                  .sort((a, b) => ROLE_LEVELS[b] - ROLE_LEVELS[a])
                  .map((rKey) => (
                    <th key={rKey} className="px-2 py-2.5 text-center font-bold text-[#F4F1FA]">
                      <div className="whitespace-nowrap text-[10px]">
                        {rKey.replace(/_/g, ' ')}
                      </div>
                      <div className="mt-0.5 font-mono text-[9px] text-[#9A96A8]">
                        L{ROLE_LEVELS[rKey]}
                      </div>
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2C2449]">
              {ALL_CMS_PERMISSIONS.map((perm) => (
                <tr key={perm} className="hover:bg-[#16161F]/60">
                  <td className="sticky left-0 z-10 bg-[#0F0F15] px-3 py-2">
                    <div className="font-semibold text-[#F4F1FA]">
                      {PERMISSION_METADATA[perm].label}
                    </div>
                    <div className="font-mono text-[9px] text-[#8E84AE]">
                      {PERMISSION_METADATA[perm].group} · {perm}
                    </div>
                  </td>
                  {(Object.keys(ROLE_LEVELS) as AdminRole[])
                    .sort((a, b) => ROLE_LEVELS[b] - ROLE_LEVELS[a])
                    .map((rKey) => {
                      const granted = ROLE_PERMISSIONS[rKey].includes(perm)
                      return (
                        <td key={`${perm}-${rKey}`} className="px-2 py-2 text-center">
                          {granted ? (
                            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#34D399]" title="Granted" />
                          ) : (
                            <span className="text-[#24242F]">·</span>
                          )}
                        </td>
                      )
                    })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'presets' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Matchday Scorer (Game-Scoped)',
              role: 'tournament_scorer' as AdminRole,
              desc: 'Updates live scores, BR lobbies, brackets & streams for assigned games.',
              canPublish: true,
              requireApproval: false,
            },
            {
              title: 'Codex & Meta Curator',
              role: 'codex_editor' as AdminRole,
              desc: 'Manages Weapons, Heroes, Maps, Abilities & Meta Guides in the Game Codex.',
              canPublish: true,
              requireApproval: false,
            },
            {
              title: 'EWC Director (Cross-Game)',
              role: 'ewc_director' as AdminRole,
              desc: 'Tags Esports World Cup tournaments, qualification paths & Club Points overrides.',
              canPublish: true,
              requireApproval: false,
            },
            {
              title: 'Rostermania Specialist',
              role: 'rostermania_editor' as AdminRole,
              desc: 'Tracks org transfers, signings, releases & player career histories.',
              canPublish: true,
              requireApproval: false,
            },
            {
              title: 'Newsroom Writer',
              role: 'writer' as AdminRole,
              desc: 'Drafts articles and transfer reports (can optionally require editorial review).',
              canPublish: false,
              requireApproval: true,
            },
            {
              title: 'Trial Contributor (Safe Queue)',
              role: 'contributor' as AdminRole,
              desc: 'Zero direct publish access — every edit waits in the Review Queue.',
              canPublish: false,
              requireApproval: true,
            },
          ]
            .filter((p) => !isCoordinator || COORDINATOR_MANAGED_ROLES.includes(p.role))
            .map((preset) => (
              <div
                key={preset.title}
                className="flex flex-col justify-between rounded-xl border border-[#24242F] bg-[#0F0F15] p-5"
              >
                <div>
                  <span className="rounded bg-[#2C2449] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#C4A8FF]">
                    L{ROLE_LEVELS[preset.role]} · {preset.role.replace(/_/g, ' ')}
                  </span>
                  <h3 className="mt-2 font-display text-base font-bold text-[#F4F1FA]">
                    {preset.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#9A96A8]">{preset.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetForm()
                    setRole(preset.role)
                    setCanPublishDirectly(preset.canPublish)
                    setRequireApproval(preset.requireApproval)
                    setActiveTab('members')
                    setModalOpen(true)
                  }}
                  className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-lg border border-[#6B2CD9]/60 bg-[#6B2CD9]/25 text-xs font-bold text-white transition hover:bg-[#6B2CD9]/50"
                >
                  Use Template →
                </button>
              </div>
            ))}
        </div>
      )}

      {activeTab === 'members' && (
      <>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="font-display text-base font-bold text-[#F4F1FA]">
            Active Team Accounts ({filteredMembers.length}
            {hasActiveFilters ? ` / ${members.length}` : ''})
          </span>
          {msg && (
            <span className="rounded-md bg-[#123828] px-3 py-1 text-xs font-semibold text-[#6EE7B7]">
              {msg}
            </span>
          )}
          {errorMsg && !modalOpen && (
            <span className="rounded-md bg-[#3A121B] px-3 py-1 text-xs font-semibold text-[#FCA5A5]">
              {errorMsg}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm()
            setModalOpen(true)
          }}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#24242F] bg-[#0F0F15] p-4 sm:px-5">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A96A8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pl-10 pr-3 text-xs text-[#F4F1FA]"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="all">All Roles</option>
          {(Object.keys(ROLE_DESCRIPTIONS) as AdminRole[]).map((rKey) => (
            <option key={rKey} value={rKey}>
              {ROLE_DESCRIPTIONS[rKey].label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
          }
          className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Disabled</option>
        </select>

        <select
          value={authFilter}
          onChange={(e) =>
            setAuthFilter(e.target.value as 'all' | 'custom' | 'env')
          }
          className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
        >
          <option value="all">All Password Types</option>
          <option value="custom">Custom Password</option>
          <option value="env">Env Fallback</option>
        </select>

        <div className="w-full sm:w-48">
          <SearchableSelect
            value={gameFilter}
            onChange={setGameFilter}
            ariaLabel="Filter team members by game scope"
            searchPlaceholder="Search game scope..."
            className="h-10 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            options={[
              { value: 'all', label: 'All Game Scopes' },
              ...games.map((g) => ({
                value: g.id,
                label: `${g.shortName} Editors`,
                subtitle: g.name,
                keywords: `${g.shortName} ${g.name}`,
              })),
            ]}
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setRoleFilter('all')
              setStatusFilter('all')
              setAuthFilter('all')
              setGameFilter('all')
            }}
            className="h-10 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {/* Member Directory */}
      <div className="space-y-3">
        {filteredMembers.length === 0 ? (
          <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-10 text-center text-xs text-[#9A96A8]">
            No team accounts match the selected filters.
          </div>
        ) : (
          filteredMembers.map((m) => (
          <div
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 transition hover:border-[#6B2CD9]"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-base font-bold text-[#F4F1FA]">
                  {m.publicName || m.displayName}
                </p>
                {m.publicName && (
                  <span className="rounded bg-[#2C2449] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF]">
                    @{m.displayName.toLowerCase()}
                  </span>
                )}
                <span className="text-xs text-[#9A96A8]">({m.email})</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                    m.role === 'game_lead'
                      ? 'border border-amber-400/40 bg-amber-500/20 text-amber-200'
                      : 'bg-[#6B2CD9] text-white'
                  }`}
                >
                  {m.role === 'game_lead'
                    ? m.assignedGameIds.length > 0
                      ? `Game Lead · ${m.assignedGameIds
                          .map((id) => games.find((g) => g.id === id)?.shortName)
                          .filter(Boolean)
                          .join(', ')}`
                      : 'Game Lead (Unassigned)'
                    : (ROLE_DESCRIPTIONS[m.role as AdminRole]?.label ?? m.role)}
                </span>
                {m.hasPassword ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#123828] px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                    <KeyRound className="h-3 w-3" />
                    Custom Password
                  </span>
                ) : (
                  <span className="rounded-md bg-[#3B2A0C] px-2 py-0.5 text-[10px] font-bold text-[#FCD34D]">
                    Env Fallback Password
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9A96A8]">
                {isGameScopedRole(m.role) && (
                  <span>
                    Games:{' '}
                    {m.allGamesAccess ? (
                      <strong className="text-[#C4B5FD]">
                        All Games (Global)
                      </strong>
                    ) : m.assignedGameIds.length > 0 ? (
                      m.assignedGameIds
                        .map((id) => games.find((g) => g.id === id)?.shortName)
                        .filter(Boolean)
                        .join(', ')
                    ) : (
                      'None assigned (Orgs & Creators only)'
                    )}
                  </span>
                )}
                {m.customPermissions?.length > 0 && (
                  <span className="text-[#6EE7B7]">
                    +{m.customPermissions.length} custom permission(s)
                  </span>
                )}
                {m.revokedPermissions?.length > 0 && (
                  <span className="text-[#FCA5A5]">
                    -{m.revokedPermissions.length} revoked permission(s)
                  </span>
                )}
                {(m.requireApproval || m.role === 'contributor') && (
                  <span className="rounded bg-[#422006] px-1.5 py-0.5 text-[10px] font-bold text-[#FDE68A]">
                    Requires Review Approval
                  </span>
                )}
                <span>
                  · Status: {m.isActive ? 'Active' : 'Disabled'} · Publish:{' '}
                  {m.canPublishDirectly ? 'Direct' : 'Needs Review'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(!isCoordinator ||
                COORDINATOR_MANAGED_ROLES.includes(m.role as AdminRole)) &&
              (!isGameLead ||
                GAME_LEAD_MANAGED_ROLES.includes(m.role as AdminRole)) ? (
                <>
                  {!m.hasPassword && (
                    <button
                      type="button"
                      onClick={() => handleCopyInviteLink(m)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#34D399]/40 bg-[#123828] px-3 text-xs font-semibold text-[#6EE7B7] transition hover:bg-[#165038]"
                    >
                      {copiedInviteId === m.id ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedInviteId === m.id ? 'Copied!' : 'Setup Link'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => loadMemberIntoForm(m)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#C4B5FD]" />
                    <span>Edit / Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#3A121B] text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white"
                    title="Remove Admin"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <span className="rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-2 text-[11px] font-semibold text-[#9A96A8]">
                  Protected Lead
                </span>
              )}
            </div>
          </div>
          ))
        )}
      </div>
      </>
      )}

      {/* Create / Edit Admin Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingId
            ? `Edit Admin: ${email}`
            : 'Create Admin Account & Set Permissions'
        }
        subtitle="Assign login password, role, game coverage, and per-feature capabilities."
        maxWidth="max-w-4xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="team-member-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Save Admin Changes'
                  : 'Create Admin Account'}
            </button>
          </>
        }
      >
        <form id="team-member-form" onSubmit={onSubmit} className="space-y-5">

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Email Address
            </label>
            <input
              required
              type="email"
              placeholder="editor@esportstalks.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-2 text-xs text-[#F4F1FA] focus:border-[#6B2CD9] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Username (handle · locked for contributor)
            </label>
            <input
              required
              placeholder="e.g. dracula"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-2 text-xs text-[#F4F1FA] focus:border-[#6B2CD9] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Display Name (public · editable by contributor)
            </label>
            <input
              maxLength={80}
              placeholder="e.g. Pranav Rathore"
              value={publicName}
              onChange={(e) => setPublicName(e.target.value)}
              className="w-full rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-2 text-xs text-[#F4F1FA] focus:border-[#6B2CD9] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              {editingId ? 'Reset Password (optional)' : 'Password (optional · or send Setup Link)'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                minLength={6}
                placeholder={
                  editingId
                    ? 'Leave blank to keep existing'
                    : 'Leave blank to use 1-time Setup Link'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#24242F] bg-[#0F0F15] py-2 pl-3 pr-9 text-xs text-[#F4F1FA] focus:border-[#6B2CD9] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-2 text-[#9A96A8] hover:text-[#FFFFFF]"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#9A96A8]">
              Base Role
            </label>
            <select
              value={role}
              onChange={(e) => {
                const nextRole = e.target.value as AdminRole
                setRole(nextRole)
                setCustomPermissions([])
                setRevokedPermissions([])
                if (nextRole === 'game_lead') {
                  setAllGamesAccess(false)
                  setRequireApproval(false)
                  setCanPublishDirectly(true)
                } else if (nextRole === 'contributor') {
                  setRequireApproval(true)
                  setCanPublishDirectly(false)
                } else if (role === 'contributor') {
                  setRequireApproval(false)
                  setCanPublishDirectly(true)
                }
              }}
              className="w-full rounded-lg border border-[#24242F] bg-[#0F0F15] px-3 py-2 text-xs font-semibold text-[#F4F1FA] focus:border-[#6B2CD9] focus:outline-none"
            >
              {assignableRoles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_DESCRIPTIONS[r].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-2 text-xs text-[#9A96A8]">
          <strong className="text-[#F4F1FA]">
            {ROLE_DESCRIPTIONS[role].label}:
          </strong>{' '}
          {ROLE_DESCRIPTIONS[role].summary}
        </p>

        {/* Game Scope Selector for Game-Scoped Roles */}
        {isGameScopedRole(role) && (
          <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#171228] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#F4F1FA]">
                {role === 'game_lead'
                  ? 'Allocated Game (Required for Game Lead)'
                  : 'Game Write Scope'}
              </p>
              {!isGameLead && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAllGamesAccess(true)}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                      allGamesAccess
                        ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                        : 'border-[#24242F] bg-[#0F0F15] text-[#9A96A8]'
                    }`}
                  >
                    All Games (Global Write Access)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllGamesAccess(false)}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                      !allGamesAccess
                        ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                        : 'border-[#24242F] bg-[#0F0F15] text-[#9A96A8]'
                    }`}
                  >
                    Specific Assigned Games Only
                  </button>
                </div>
              )}
            </div>
            {role === 'game_lead' && !allGamesAccess && assignedGameIds.length === 0 && (
              <p className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
                Select at least one game below. This Game Lead will have full control over that game and its sub-team.
              </p>
            )}

            {allGamesAccess ? (
              <p className="text-xs text-[#C4B5FD]">
                This Game Data Editor can create and edit Orgs, Rosters,
                Content Creators, Tournaments, Rankings, and Stats across{' '}
                <strong>every existing and future game</strong>.
              </p>
            ) : (
              <div>
                <p className="mb-2 text-xs font-semibold text-[#9A96A8]">
                  Select games this Game Editor can write to (plus Org Content
                  Creators):
                </p>
                <div className="flex flex-wrap gap-2">
                  {games.map((g) => {
                    const active = assignedGameIds.includes(g.id)
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGame(g.id)}
                        className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                            : 'border-[#24242F] bg-[#0F0F15] text-[#9A96A8]'
                        }`}
                      >
                        {g.shortName}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Granular Permission Overrides */}
        <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#171228] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#F4F1FA]">
                <Shield className="h-3.5 w-3.5 text-[#C4B5FD]" />
                Granular Capabilities &amp; Future Feature Overrides
              </p>
              <p className="text-[11px] text-[#9A96A8]">
                Grant extra permissions or revoke defaults individually for this
                admin.
              </p>
            </div>
            {role !== 'super_admin' &&
              (customPermissions.length > 0 ||
                revokedPermissions.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomPermissions([])
                    setRevokedPermissions([])
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#24242F] bg-[#0F0F15] px-2.5 py-1 text-[11px] font-semibold text-[#9A96A8] hover:text-[#FFFFFF]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset to Role Defaults
                </button>
              )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PERMISSION_GROUPS.map((group) => {
              const perms = ALL_CMS_PERMISSIONS.filter(
                (p) => PERMISSION_METADATA[p].group === group
              )
              return (
                <div
                  key={group}
                  className="space-y-2 rounded-lg border border-[#24242F] bg-[#0F0F15] p-3"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                    {group}
                  </p>
                  <div className="space-y-1.5">
                    {perms.map((perm) => {
                      const meta = PERMISSION_METADATA[perm]
                      const checked = isPermissionEnabled(perm)
                      const isCustomAdded = customPermissions.includes(perm)
                      const isRevoked = revokedPermissions.includes(perm)
                      return (
                        <label
                          key={perm}
                          className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-[#1B1B26]"
                        >
                          <input
                            type="checkbox"
                            disabled={
                              role === 'super_admin' ||
                              (isCoordinator &&
                                COORDINATOR_FORBIDDEN_PERMISSIONS.includes(perm))
                            }
                            checked={checked}
                            onChange={() => togglePermission(perm)}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F1FA]">
                              <span>{meta.label}</span>
                              {isCustomAdded && (
                                <span className="rounded bg-[#123828] px-1.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                                  +Extra
                                </span>
                              )}
                              {isRevoked && (
                                <span className="rounded bg-[#3A121B] px-1.5 py-0.5 text-[10px] font-bold text-[#FCA5A5]">
                                  Revoked
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#9A96A8]">
                              {meta.description}
                            </p>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#F4F1FA]">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={role === 'contributor' ? true : requireApproval}
              disabled={role === 'contributor'}
              onChange={(e) => setRequireApproval(e.target.checked)}
            />
            Require Review Queue approval before Players, Orgs, Games &amp;
            Tournaments go live
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={role === 'contributor' ? false : canPublishDirectly}
              disabled={role === 'contributor'}
              onChange={(e) => setCanPublishDirectly(e.target.checked)}
            />
            Can publish articles directly
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Account active
          </label>
        </div>

          {errorMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {errorMsg}
            </p>
          )}
        </form>
      </ModalDialog>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Team Member"
        subtitle="Revokes CMS access for this account."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={confirmDeleteMember}
              className="h-11 rounded-lg bg-[#B3223A] px-5 text-sm font-semibold text-white hover:bg-[#991B30] disabled:opacity-60"
            >
              {deleting ? 'Removing...' : 'Confirm Remove'}
            </button>
          </>
        }
      >
        <p className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-4 text-sm text-[#9A96A8]">
          Remove CMS access for{' '}
          <strong className="text-[#F4F1FA]">
            {deleteTarget?.displayName}
          </strong>{' '}
          ({deleteTarget?.email})?
        </p>
      </ModalDialog>
    </div>
  )
}
