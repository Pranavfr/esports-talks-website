'use client'

import { useState } from 'react'
import { ROLE_DESCRIPTIONS, type AdminRole } from '@esportstalks/backend/rbac'

interface AdminMember {
  id: string
  email: string
  displayName: string
  role: string
  assignedGameIds: string[]
  canPublishDirectly: boolean
  isActive: boolean
}

interface GameOption {
  id: string
  shortName: string
}

export function TeamManager({
  initialMembers,
  games,
}: {
  initialMembers: AdminMember[]
  games: GameOption[]
}) {
  const [members, setMembers] = useState(initialMembers)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState<AdminRole>('game_editor')
  const [assignedGameIds, setAssignedGameIds] = useState<string[]>([])
  const [canPublishDirectly, setCanPublishDirectly] = useState(true)
  const [isActive, setIsActive] = useState(true)
  const [msg, setMsg] = useState<string | null>(null)

  function toggleGame(gid: string) {
    setAssignedGameIds((prev) =>
      prev.includes(gid) ? prev.filter((x) => x !== gid) : [...prev, gid]
    )
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    const res = await fetch('/api/team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        displayName,
        role,
        assignedGameIds,
        canPublishDirectly,
        isActive,
      }),
    })
    const data = (await res.json()) as {
      error?: string
      member?: AdminMember
    }
    if (!res.ok || !data.member) {
      setMsg(data.error ?? 'Permission denied or invalid input')
      return
    }
    setMembers((prev) => [
      ...prev.filter((m) => m.id !== data.member!.id),
      data.member!,
    ])
    setEmail('')
    setDisplayName('')
    setMsg(`Saved team member "${data.member.email}" (${data.member.role})!`)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={onSubmit}
          className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
        >
          <h2 className="text-sm font-bold text-[#1A1233]">
            + Add / Update Team Member
          </h2>
          <input
            required
            type="email"
            placeholder="Member Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            required
            placeholder="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          >
            {Object.entries(ROLE_DESCRIPTIONS).map(([key, info]) => (
              <option key={key} value={key}>
                {info.label}
              </option>
            ))}
          </select>

          {role === 'game_editor' && (
            <div className="space-y-1.5 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-3">
              <p className="text-[11px] font-bold text-[#6B2CD9]">
                Assign Games (Game-Scoped Editor)
              </p>
              <div className="flex flex-wrap gap-2">
                {games.map((g) => (
                  <label
                    key={g.id}
                    className="flex items-center gap-1 text-xs text-[#1A1233]"
                  >
                    <input
                      type="checkbox"
                      checked={assignedGameIds.includes(g.id)}
                      onChange={() => toggleGame(g.id)}
                    />
                    {g.shortName}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-4 text-xs text-[#1A1233]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={canPublishDirectly}
                onChange={(e) => setCanPublishDirectly(e.target.checked)}
              />
              Publish Directly
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active Account
            </label>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#6B2CD9] py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Save Team Member
          </button>
          {msg && <p className="text-xs text-[#6B2CD9]">{msg}</p>}
        </form>

        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5">
            <h2 className="mb-3 text-sm font-bold text-[#1A1233]">
              Active CMS Team ({members.length})
            </h2>
            <div className="divide-y divide-[#DCD6EC] text-xs">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-bold text-[#1A1233]">
                      {m.displayName}{' '}
                      <span className="font-normal text-[#5C5575]">
                        ({m.email})
                      </span>
                    </p>
                    <p className="text-[11px] text-[#6B2CD9]">
                      {m.role.replace('_', ' ').toUpperCase()}
                      {m.assignedGameIds.length > 0 &&
                        ` · Scoped to ${m.assignedGameIds.length} game(s)`}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      m.isActive
                        ? 'bg-[#DDF3E8] text-[#12694A]'
                        : 'border border-[#B3223A] bg-[#FBE0E4] text-[#B3223A]'
                    }`}
                  >
                    {m.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5">
            <h2 className="mb-3 text-sm font-bold text-[#1A1233]">
              RBAC Roles &amp; Rules
            </h2>
            <div className="space-y-2 text-xs">
              {Object.entries(ROLE_DESCRIPTIONS).map(([key, info]) => (
                <div
                  key={key}
                  className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-3"
                >
                  <p className="font-bold text-[#6B2CD9]">{info.label}</p>
                  <p className="mt-0.5 text-[#1A1233]">{info.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
