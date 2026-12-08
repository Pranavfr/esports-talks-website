'use client'

import { useState } from 'react'
import { Eye, EyeOff, KeyRound, Pencil, Plus, RotateCcw, Shield, Trash2 } from 'lucide-react'
import {
  ALL_CMS_PERMISSIONS,
  PERMISSION_METADATA,
  ROLE_DESCRIPTIONS,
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
  role: string
  assignedGameIds: string[]
  allGamesAccess: boolean
  customPermissions: CmsPermission[]
  revokedPermissions: CmsPermission[]
  canPublishDirectly: boolean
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
}: {
  initialMembers: AdminMember[]
  games: GameOption[]
}) {
  const [members, setMembers] = useState(initialMembers)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<AdminRole>('game_editor')
  const [allGamesAccess, setAllGamesAccess] = useState(false)
  const [assignedGameIds, setAssignedGameIds] = useState<string[]>([])
  const [customPermissions, setCustomPermissions] = useState<CmsPermission[]>([])
  const [revokedPermissions, setRevokedPermissions] = useState<CmsPermission[]>([])
  const [canPublishDirectly, setCanPublishDirectly] = useState(true)
  const [isActive, setIsActive] = useState(true)
  const [msg, setMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function resetForm() {
    setEditingId(null)
    setEmail('')
    setDisplayName('')
    setPassword('')
    setShowPassword(false)
    setRole('game_editor')
    setAllGamesAccess(false)
    setAssignedGameIds([])
    setCustomPermissions([])
    setRevokedPermissions([])
    setCanPublishDirectly(true)
    setIsActive(true)
    setMsg(null)
    setErrorMsg(null)
  }

  function loadMemberIntoForm(member: AdminMember) {
    setEditingId(member.id)
    setEmail(member.email)
    setDisplayName(member.displayName)
    setPassword('')
    setShowPassword(false)
    setRole(member.role as AdminRole)
    setAllGamesAccess(Boolean(member.allGamesAccess))
    setAssignedGameIds(member.assignedGameIds ?? [])
    setCustomPermissions(member.customPermissions ?? [])
    setRevokedPermissions(member.revokedPermissions ?? [])
    setCanPublishDirectly(member.canPublishDirectly)
    setIsActive(member.isActive)
    setMsg(null)
    setErrorMsg(null)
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
          ...(password.trim().length > 0 ? { password } : {}),
          role,
          assignedGameIds:
            role === 'game_editor' && !allGamesAccess ? assignedGameIds : [],
          allGamesAccess: role === 'game_editor' ? allGamesAccess : false,
          customPermissions: role === 'super_admin' ? [] : customPermissions,
          revokedPermissions: role === 'super_admin' ? [] : revokedPermissions,
          canPublishDirectly,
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
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteMember(member: AdminMember) {
    if (!confirm(`Remove CMS access for ${member.displayName} (${member.email})?`)) {
      return
    }
    setErrorMsg(null)
    setMsg(null)
    const res = await fetch(`/api/team?id=${encodeURIComponent(member.id)}`, {
      method: 'DELETE',
    })
    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      setErrorMsg(data.error ?? 'Failed to delete member')
      return
    }
    setMembers((prev) => prev.filter((m) => m.id !== member.id))
    if (editingId === member.id) resetForm()
    setMsg(`Removed ${member.email} from CMS team.`)
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={onSubmit}
        className="space-y-5 rounded-2xl border border-[#DCD6EC] bg-[#FFFFFF] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEBF9] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#1A1233]">
              {editingId
                ? `Editing Admin: ${email}`
                : '+ Create Admin Account & Set Permissions'}
            </h2>
            <p className="text-xs text-[#5C5575]">
              Assign an individual login password, role, game coverage, and
              granular per-feature capabilities.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] px-3 py-1.5 text-xs font-semibold text-[#1A1233] hover:border-[#6B2CD9]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Admin
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Email Address
            </label>
            <input
              required
              type="email"
              placeholder="editor@esportstalks.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233] focus:border-[#6B2CD9] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Display Name
            </label>
            <input
              required
              placeholder="e.g. Aryan (BGMI Lead)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233] focus:border-[#6B2CD9] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              {editingId ? 'Reset Password (optional)' : 'Admin Password'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required={!editingId}
                minLength={6}
                placeholder={
                  editingId
                    ? 'Leave blank to keep existing'
                    : 'Min 6 characters'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] py-2 pl-3 pr-9 text-xs text-[#1A1233] focus:border-[#6B2CD9] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-2 text-[#5C5575] hover:text-[#1A1233]"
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
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Base Role
            </label>
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as AdminRole)
                setCustomPermissions([])
                setRevokedPermissions([])
              }}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1A1233] focus:border-[#6B2CD9] focus:outline-none"
            >
              {(Object.keys(ROLE_DESCRIPTIONS) as AdminRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_DESCRIPTIONS[r].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="rounded-lg border border-[#EFEBF9] bg-[#F5F3FA] px-3 py-2 text-xs text-[#5C5575]">
          <strong className="text-[#1A1233]">
            {ROLE_DESCRIPTIONS[role].label}:
          </strong>{' '}
          {ROLE_DESCRIPTIONS[role].summary}
        </p>

        {/* Game Scope Selector for Game Data Editor */}
        {role === 'game_editor' && (
          <div className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#F9F8FD] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1A1233]">
                Game Write Scope
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAllGamesAccess(true)}
                  className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                    allGamesAccess
                      ? 'border-[#6B2CD9] bg-[#6B2CD9] text-white'
                      : 'border-[#DCD6EC] bg-[#FFFFFF] text-[#5C5575]'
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
                      : 'border-[#DCD6EC] bg-[#FFFFFF] text-[#5C5575]'
                  }`}
                >
                  Specific Assigned Games Only
                </button>
              </div>
            </div>

            {allGamesAccess ? (
              <p className="text-xs text-[#6B2CD9]">
                This Game Data Editor can create and edit Orgs, Rosters,
                Content Creators, Tournaments, Rankings, and Stats across{' '}
                <strong>every existing and future game</strong>.
              </p>
            ) : (
              <div>
                <p className="mb-2 text-xs font-semibold text-[#5C5575]">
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
                            : 'border-[#DCD6EC] bg-[#FFFFFF] text-[#5C5575]'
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
        <div className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#F9F8FD] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#1A1233]">
                <Shield className="h-3.5 w-3.5 text-[#6B2CD9]" />
                Granular Capabilities &amp; Future Feature Overrides
              </p>
              <p className="text-[11px] text-[#5C5575]">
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
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#5C5575] hover:text-[#1A1233]"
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
                  className="space-y-2 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-3"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B2CD9]">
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
                          className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-[#F5F3FA]"
                        >
                          <input
                            type="checkbox"
                            disabled={role === 'super_admin'}
                            checked={checked}
                            onChange={() => togglePermission(perm)}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1233]">
                              <span>{meta.label}</span>
                              {isCustomAdded && (
                                <span className="rounded bg-[#DDF5E8] px-1.5 py-0.5 text-[10px] font-bold text-[#146B3E]">
                                  +Extra
                                </span>
                              )}
                              {isRevoked && (
                                <span className="rounded bg-[#FBE0E4] px-1.5 py-0.5 text-[10px] font-bold text-[#B3223A]">
                                  Revoked
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5C5575]">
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

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#1A1233]">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={canPublishDirectly}
              onChange={(e) => setCanPublishDirectly(e.target.checked)}
            />
            Can publish articles directly (uncheck to require Managing Editor
            review)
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

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : editingId
                ? 'Save Admin Changes'
                : 'Create Admin Account'}
          </button>
          {msg && <span className="text-xs font-semibold text-[#146B3E]">{msg}</span>}
          {errorMsg && (
            <span className="text-xs font-semibold text-[#B3223A]">
              {errorMsg}
            </span>
          )}
        </div>
      </form>

      {/* Member Directory */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#1A1233]">
          Active Team Accounts ({members.length})
        </h3>
        {members.map((m) => (
          <div
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4 shadow-sm"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-[#1A1233]">{m.displayName}</p>
                <span className="text-xs text-[#5C5575]">({m.email})</span>
                <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  {ROLE_DESCRIPTIONS[m.role as AdminRole]?.label ?? m.role}
                </span>
                {m.hasPassword ? (
                  <span className="inline-flex items-center gap-1 rounded bg-[#DDF5E8] px-2 py-0.5 text-[10px] font-bold text-[#146B3E]">
                    <KeyRound className="h-3 w-3" />
                    Custom Password
                  </span>
                ) : (
                  <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                    Env Fallback Password
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C5575]">
                {m.role === 'game_editor' && (
                  <span>
                    Games:{' '}
                    {m.allGamesAccess ? (
                      <strong className="text-[#6B2CD9]">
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
                  <span className="text-[#146B3E]">
                    +{m.customPermissions.length} custom permission(s)
                  </span>
                )}
                {m.revokedPermissions?.length > 0 && (
                  <span className="text-[#B3223A]">
                    -{m.revokedPermissions.length} revoked permission(s)
                  </span>
                )}
                <span>
                  · Status: {m.isActive ? 'Active' : 'Disabled'} · Publish:{' '}
                  {m.canPublishDirectly ? 'Direct' : 'Needs Review'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadMemberIntoForm(m)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] px-3 py-1.5 text-xs font-semibold text-[#1A1233] hover:border-[#6B2CD9]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit / Password
              </button>
              <button
                type="button"
                onClick={() => onDeleteMember(m)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#F2C6CE] bg-[#FBE0E4] px-2.5 py-1.5 text-xs font-semibold text-[#B3223A] hover:bg-[#F5C6CE]"
                title="Remove Admin"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
