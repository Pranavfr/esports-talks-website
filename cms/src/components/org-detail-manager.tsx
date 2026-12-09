'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Archive, Building2, Pencil, Search, Sparkles, Trash2 } from 'lucide-react'
import type { SocialProfiles } from '@esportstalks/backend'
import { ImageUploadField } from './image-upload-field'
import { SocialIconsRow, SocialLinksFields } from './social-links-fields'
import { ModalDialog } from '@/components/ui/modal-dialog'

const CREATOR_CATEGORIES = [
  'Content Creator',
  'Streamer',
  'YouTuber',
  'Coach / Analyst',
  'Caster',
] as const

interface GameOption {
  id: string
  shortName: string
  name: string
  rolesSchema: string[]
}

interface ExistingPlayer {
  id: string
  ign: string
  gameId: string
  gameName: string
  role: string
  orgName: string | null
  currentOrgId?: string | null
}

interface OrgPlayer {
  id: string
  ign: string
  role: string
  gameName: string
  status: string
}

interface OrgCreatorItem {
  id: string
  primaryGameId: string | null
  gameName: string
  name: string
  realName: string | null
  category: string
  nationality: string
  photoUrl: string | null
  bio: string | null
  socials: SocialProfiles
  status: string
  sourceUrl: string | null
}

interface OrgDetail {
  id: string
  name: string
  shortCode: string
  region: string
  country: string
  foundedYear: number | null
  logoUrl: string | null
  websiteUrl: string | null
  bio: string | null
  socials: SocialProfiles
  status: string
  aliases: { id: string; aliasName: string }[]
  teams: { id: string; name: string; tag: string; gameId: string; gameName: string }[]
  players: OrgPlayer[]
  creators: OrgCreatorItem[]
}

export function OrgDetailManager({
  org,
  games,
  allPlayers,
  canDelete = false,
}: {
  org: OrgDetail
  games: GameOption[]
  allPlayers: ExistingPlayer[]
  canDelete?: boolean
}) {
  const router = useRouter()
  // Edit Organization Profile
  const [showOrgEdit, setShowOrgEdit] = useState(false)
  const [orgName, setOrgName] = useState(org.name)
  const [orgShortCode, setOrgShortCode] = useState(org.shortCode)
  const [orgCountry, setOrgCountry] = useState(org.country)
  const [orgRegion, setOrgRegion] = useState(org.region)
  const [orgFoundedYear, setOrgFoundedYear] = useState(
    org.foundedYear ? String(org.foundedYear) : ''
  )
  const [orgStatus, setOrgStatus] = useState(org.status || 'active')
  const [orgLogoUrl, setOrgLogoUrl] = useState(org.logoUrl ?? '')
  const [orgWebsiteUrl, setOrgWebsiteUrl] = useState(org.websiteUrl ?? '')
  const [orgBio, setOrgBio] = useState(org.bio ?? '')
  const [orgAliasesText, setOrgAliasesText] = useState(
    org.aliases.map((a) => a.aliasName).join(', ')
  )
  const [orgSocials, setOrgSocials] = useState<SocialProfiles>(org.socials ?? {})
  const [orgSaveMsg, setOrgSaveMsg] = useState<string | null>(null)

  // Add Team under Org
  const [teamGameId, setTeamGameId] = useState(games[0]?.id ?? '')
  const [teamName, setTeamName] = useState(org.name)
  const [teamTag, setTeamTag] = useState(org.shortCode)
  const [teamMsg, setTeamMsg] = useState<string | null>(null)

  // Add New Player directly under Org
  const [playerGameId, setPlayerGameId] = useState(games[0]?.id ?? '')
  const selectedGame = games.find((g) => g.id === playerGameId)
  const gameRoles = selectedGame?.rolesSchema ?? ['Player']
  const [ign, setIgn] = useState('')
  const [realName, setRealName] = useState('')
  const [role, setRole] = useState(gameRoles[0] ?? 'Assaulter')
  const [playerMsg, setPlayerMsg] = useState<string | null>(null)

  // Sign existing player to this Org (with search)
  const [playerSearch, setPlayerSearch] = useState('')
  const assignablePlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase()
    return allPlayers.filter((p) => {
      if (p.currentOrgId === org.id) return false
      if (!q) return true
      return (
        p.ign.toLowerCase().includes(q) ||
        p.gameName.toLowerCase().includes(q) ||
        (p.orgName ?? 'free agent').toLowerCase().includes(q)
      )
    })
  }, [allPlayers, org.id, playerSearch])

  const [assignPlayerId, setAssignPlayerId] = useState(
    assignablePlayers[0]?.id ?? ''
  )
  const [assignRole, setAssignRole] = useState('Assaulter')
  const [assignSummary, setAssignSummary] = useState('')
  const [assignSourceUrl, setAssignSourceUrl] = useState('')
  const [assignMsg, setAssignMsg] = useState<string | null>(null)

  // Add / Edit Content Creator under Org
  const [creatorEditId, setCreatorEditId] = useState<string | null>(null)
  const [creatorName, setCreatorName] = useState('')
  const [creatorRealName, setCreatorRealName] = useState('')
  const [creatorCategory, setCreatorCategory] = useState<string>('Content Creator')
  const [creatorGameId, setCreatorGameId] = useState<string>('')
  const [creatorPhotoUrl, setCreatorPhotoUrl] = useState('')
  const [creatorSourceUrl, setCreatorSourceUrl] = useState('')
  const [creatorSocials, setCreatorSocials] = useState<SocialProfiles>({})
  const [creatorMsg, setCreatorMsg] = useState<string | null>(null)

  // Remove / Release player modal state
  const [removeTarget, setRemoveTarget] = useState<OrgPlayer | null>(null)
  const [removeSourceUrl, setRemoveSourceUrl] = useState('')
  const [removeSummary, setRemoveSummary] = useState('')
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | null>(null)

  // Delete game roster state
  const [deletingTeamId, setDeletingTeamId] = useState<string | null>(null)

  async function onDeleteTeam(teamId: string) {
    setDeletingTeamId(teamId)
    setTeamMsg(null)
    try {
      const res = await fetch('/api/teams', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: teamId }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setTeamMsg(data.error ?? 'Failed to delete roster')
        return
      }
      window.location.reload()
    } finally {
      setDeletingTeamId(null)
    }
  }

  async function onSaveOrgDetails(e: React.FormEvent) {
    e.preventDefault()
    setOrgSaveMsg(null)
    const aliases = orgAliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const res = await fetch('/api/orgs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: org.id,
        name: orgName,
        shortCode: orgShortCode,
        country: orgCountry,
        region: orgRegion,
        foundedYear: orgFoundedYear ? Number(orgFoundedYear) : null,
        status: orgStatus,
        logoUrl: orgLogoUrl || null,
        websiteUrl: orgWebsiteUrl || null,
        bio: orgBio || null,
        aliases,
        socials: orgSocials,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setOrgSaveMsg(res.ok ? 'Organization updated! Reloading...' : data.error ?? 'Failed')
    if (res.ok) window.location.reload()
  }

  async function onArchiveEntity(
    entityType: 'org' | 'team' | 'player' | 'creator',
    id: string,
    label: string
  ) {
    if (!confirm(`Archive ${label}?`)) return
    const res = await fetch('/api/archive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType, id }),
    })
    if (res.ok) {
      window.location.href = entityType === 'org' ? '/orgs' : window.location.href
      if (entityType !== 'org') window.location.reload()
    }
  }

  async function onCreateTeam(e: React.FormEvent) {
    e.preventDefault()
    setTeamMsg(null)
    const res = await fetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orgId: org.id,
        gameId: teamGameId,
        name: teamName,
        tag: teamTag,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setTeamMsg(
      res.ok ? 'Team linked to org! Refreshing...' : data.error ?? 'Failed'
    )
    if (res.ok) window.location.reload()
  }

  async function onCreatePlayerUnderOrg(e: React.FormEvent) {
    e.preventDefault()
    setPlayerMsg(null)
    const matchingTeam = org.teams.find((t) => t.gameId === playerGameId)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: playerGameId,
        currentOrgId: org.id,
        currentTeamId: matchingTeam?.id ?? null,
        ign,
        realName,
        role,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setPlayerMsg(res.ok ? 'Player created under org!' : data.error ?? 'Failed')
    if (res.ok) window.location.reload()
  }

  async function onAssignExisting(e: React.FormEvent) {
    e.preventDefault()
    setAssignMsg(null)
    const targetId = assignPlayerId || assignablePlayers[0]?.id
    if (!targetId) {
      setAssignMsg('Select a player to add.')
      return
    }
    const res = await fetch('/api/players/switch-org', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: targetId,
        toOrgId: org.id,
        role: assignRole,
        credibility: 'official',
        summary: assignSummary || `Signed by ${org.name}`,
        sourceUrl: assignSourceUrl,
        postToTransfers: true,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setAssignMsg(
      res.ok
        ? 'Player signed to org & previous org moved to history!'
        : data.error ?? 'Failed'
    )
    if (res.ok) window.location.reload()
  }

  async function onSaveCreator(e: React.FormEvent) {
    e.preventDefault()
    setCreatorMsg(null)
    const res = await fetch('/api/creators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(creatorEditId ? { id: creatorEditId } : {}),
        orgId: org.id,
        primaryGameId: creatorGameId || null,
        name: creatorName,
        realName: creatorRealName || null,
        category: creatorCategory,
        photoUrl: creatorPhotoUrl || null,
        sourceUrl: creatorSourceUrl || null,
        socials: creatorSocials,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setCreatorMsg(
      res.ok
        ? creatorEditId
          ? 'Creator updated! Refreshing...'
          : 'Content creator added under org! Refreshing...'
        : data.error ?? 'Failed'
    )
    if (res.ok) window.location.reload()
  }

  async function onConfirmRemove(e: React.FormEvent) {
    e.preventDefault()
    if (!removeTarget) return
    setRemoving(true)
    setRemoveError(null)
    try {
      const res = await fetch('/api/players/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: removeTarget.id,
          toOrgId: null,
          toTeamId: null,
          role: removeTarget.role,
          credibility: 'official',
          summary:
            removeSummary || `Released from ${org.name} to Free Agency`,
          sourceUrl: removeSourceUrl,
          postToTransfers: true,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setRemoveError(data.error ?? 'Failed to remove player')
        return
      }
      setRemoveTarget(null)
      window.location.reload()
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Org Profile Edit Header Bar */}
      <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {org.logoUrl ? (
              <img
                src={org.logoUrl}
                alt={org.name}
                className="h-11 w-11 rounded-lg border border-[#3B315E] object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#231B3B] text-[#C4B5FD]">
                <Building2 className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#F4F1FA]">
                  Organization Profile &amp; Branding
                </span>
                <span className="rounded bg-[#231B3B] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                  {org.status}
                </span>
              </div>
              <p className="text-xs text-[#A79EC2]">
                {org.region} · {org.country}
                {org.aliases.length > 0
                  ? ` · Aliases: ${org.aliases.map((a) => a.aliasName).join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SocialIconsRow socials={org.socials} />
            <button
              type="button"
              onClick={() => setShowOrgEdit((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 py-1.5 text-xs font-bold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              <Pencil className="h-3.5 w-3.5" />
              {showOrgEdit ? 'Hide Org Editor' : 'Edit Org Details'}
            </button>
            <button
              type="button"
              onClick={() => onArchiveEntity('org', org.id, org.name)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-3 py-1.5 text-xs font-bold text-[#FCA5A5]"
            >
              <Archive className="h-3.5 w-3.5" />
              Archive Org
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (!confirm(`Permanently delete organization "${org.name}"? This cannot be undone.`)) return
                  const res = await fetch(`/api/orgs?id=${encodeURIComponent(org.id)}`, { method: 'DELETE' })
                  if (res.ok) {
                    router.push('/orgs')
                    router.refresh()
                  } else {
                    const data = (await res.json().catch(() => ({}))) as { error?: string }
                    alert(data.error ?? 'Failed to delete organization')
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 py-1.5 text-xs font-bold text-[#FCA5A5] hover:bg-[#5B1A29]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Org
              </button>
            )}
          </div>
        </div>

        {showOrgEdit && (
          <form
            onSubmit={onSaveOrgDetails}
            className="mt-4 space-y-4 border-t border-[#231B3B] pt-4"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <input
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Organization Name"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                required
                value={orgShortCode}
                onChange={(e) => setOrgShortCode(e.target.value)}
                placeholder="Tag (e.g. SOUL)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <select
                value={orgStatus}
                onChange={(e) => setOrgStatus(e.target.value)}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="disbanded">Disbanded</option>
              </select>
              <input
                value={orgCountry}
                onChange={(e) => setOrgCountry(e.target.value)}
                placeholder="Country"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                value={orgRegion}
                onChange={(e) => setOrgRegion(e.target.value)}
                placeholder="Region (IN / GLOBAL)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                type="number"
                value={orgFoundedYear}
                onChange={(e) => setOrgFoundedYear(e.target.value)}
                placeholder="Founded Year (e.g. 2019)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                type="url"
                value={orgWebsiteUrl}
                onChange={(e) => setOrgWebsiteUrl(e.target.value)}
                placeholder="Website URL (https://...)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                value={orgAliasesText}
                onChange={(e) => setOrgAliasesText(e.target.value)}
                placeholder="Aliases (comma separated)"
                className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <ImageUploadField
                  label="Organization Logo"
                  value={orgLogoUrl}
                  onChange={setOrgLogoUrl}
                  folder="orgs"
                />
                <textarea
                  rows={3}
                  value={orgBio}
                  onChange={(e) => setOrgBio(e.target.value)}
                  placeholder="Organization bio & history..."
                  className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
                />
              </div>
              <SocialLinksFields socials={orgSocials} onChange={setOrgSocials} />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
              >
                Save Organization Details
              </button>
              {orgSaveMsg && (
                <span className="text-xs text-[#C4B5FD]">{orgSaveMsg}</span>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Org Game Teams + Players Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            Game Rosters / Teams ({org.teams.length})
          </h2>
          <div className="space-y-2 text-xs">
            {org.teams.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2.5"
              >
                <span className="font-bold text-[#F4F1FA]">
                  {t.name} [{t.tag}]
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white">
                    {t.gameName}
                  </span>
                  <button
                    type="button"
                    disabled={deletingTeamId === t.id}
                    onClick={() => onDeleteTeam(t.id)}
                    className="rounded-md bg-[#3A121B] px-2.5 py-1 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white disabled:opacity-50"
                  >
                    {deletingTeamId === t.id ? '...' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={onCreateTeam}
            className="space-y-2 border-t border-[#3B315E] pt-4"
          >
            <p className="text-xs font-bold text-[#C4B5FD]">
              + Add Roster in a Game
            </p>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={teamGameId}
                onChange={(e) => setTeamGameId(e.target.value)}
                className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-2.5 text-xs text-[#F4F1FA]"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName}
                  </option>
                ))}
              </select>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team Name"
                className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-2.5 text-xs text-[#F4F1FA]"
              />
              <input
                required
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value)}
                placeholder="Tag"
                className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-2.5 text-xs text-[#F4F1FA]"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              Add Game Roster
            </button>
            {teamMsg && <p className="text-xs text-[#C4B5FD]">{teamMsg}</p>}
          </form>
        </div>

        <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            Players Under {org.name} ({org.players.length})
          </h2>
          {org.players.length === 0 ? (
            <p className="rounded-lg border border-[#3B315E] bg-[#1A142D] p-4 text-xs text-[#A79EC2]">
              No active players under {org.name}. Add or sign players below.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {org.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2.5"
                >
                  <Link
                    href={`/players/${p.id}`}
                    className="min-w-0 flex-1 hover:text-[#D8B4FE]"
                  >
                    <span className="font-bold text-[#F4F1FA]">{p.ign}</span>
                    <span className="ml-2 text-[#A79EC2]">
                      {p.gameName} · {p.role}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setRemoveTarget(p)
                      setRemoveSummary(`Released from ${org.name}`)
                      setRemoveSourceUrl('')
                      setRemoveError(null)
                    }}
                    className="shrink-0 rounded-lg bg-[#3A121B] px-3 py-1.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content Creators & Streamers Under Org */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#F4F1FA]">
              <Sparkles className="h-4 w-4 text-[#C4B5FD]" />
              Content Creators &amp; Streamers ({org.creators.length})
            </h2>
            <Link
              href="/creators"
              className="text-xs font-semibold text-[#C4B5FD] hover:underline"
            >
              Open Full Creators Hub →
            </Link>
          </div>
          {org.creators.length === 0 ? (
            <p className="text-xs text-[#A79EC2]">
              No creators or streamers linked to {org.name} yet. Add one on the
              right — Game Data Editors can add creators even when scoped.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {org.creators.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#3B315E] bg-[#171228] px-3 py-2.5"
                >
                  <div>
                    <p className="font-bold text-[#F4F1FA]">{c.name}</p>
                    <p className="text-[11px] text-[#A79EC2]">
                      {c.category} · {c.gameName} · {c.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <SocialIconsRow socials={c.socials} />
                    <button
                      type="button"
                      onClick={() => {
                        setCreatorEditId(c.id)
                        setCreatorName(c.name)
                        setCreatorRealName(c.realName ?? '')
                        setCreatorCategory(c.category)
                        setCreatorGameId(c.primaryGameId ?? '')
                        setCreatorPhotoUrl(c.photoUrl ?? '')
                        setCreatorSourceUrl(c.sourceUrl ?? '')
                        setCreatorSocials(c.socials ?? {})
                      }}
                      className="rounded border border-[#3B315E] bg-[#130F21] p-1 text-[#F4F1FA]"
                      title="Edit creator"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchiveEntity('creator', c.id, c.name)}
                      className="rounded border border-[#5C1D2B] bg-[#3A121B] p-1 text-[#FCA5A5]"
                      title="Archive creator"
                    >
                      <Archive className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={onSaveCreator}
          className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F4F1FA]">
              {creatorEditId
                ? `Edit Creator (${creatorName})`
                : `+ Add Content Creator / Streamer Under ${org.name}`}
            </h3>
            {creatorEditId && (
              <button
                type="button"
                onClick={() => {
                  setCreatorEditId(null)
                  setCreatorName('')
                  setCreatorRealName('')
                  setCreatorSocials({})
                }}
                className="text-xs font-semibold text-[#C4B5FD]"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Creator / Streamer Name"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Real Name (optional)"
              value={creatorRealName}
              onChange={(e) => setCreatorRealName(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={creatorCategory}
              onChange={(e) => setCreatorCategory(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              {CREATOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={creatorGameId}
              onChange={(e) => setCreatorGameId(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              <option value="">All / Variety / IRL</option>
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName}
                </option>
              ))}
            </select>
          </div>
          <ImageUploadField
            label="Creator Avatar"
            value={creatorPhotoUrl}
            onChange={setCreatorPhotoUrl}
            folder="creators"
          />
          <input
            type="url"
            placeholder="Official Signing / Proof URL (https://...)"
            value={creatorSourceUrl}
            onChange={(e) => setCreatorSourceUrl(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <SocialLinksFields socials={creatorSocials} onChange={setCreatorSocials} />
          <button
            type="submit"
            className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            {creatorEditId ? 'Save Creator Changes' : 'Add Creator to Org'}
          </button>
          {creatorMsg && <p className="text-xs text-[#C4B5FD]">{creatorMsg}</p>}
        </form>
      </div>

      {/* Bidirectional Player Addition Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={onCreatePlayerUnderOrg}
          className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
        >
          <h3 className="text-sm font-bold text-[#F4F1FA]">
            + Create New Player Directly Under {org.name}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={playerGameId}
              onChange={(e) => {
                const gid = e.target.value
                setPlayerGameId(gid)
                const g = games.find((x) => x.id === gid)
                if (g?.rolesSchema?.[0]) setRole(g.rolesSchema[0])
              }}
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
            >
              {gameRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Player IGN"
              value={ign}
              onChange={(e) => setIgn(e.target.value)}
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Real Name"
              value={realName}
              onChange={(e) => setRealName(e.target.value)}
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Create Player &amp; Link to Org
          </button>
          {playerMsg && <p className="text-xs text-[#C4B5FD]">{playerMsg}</p>}
        </form>

        <form
          onSubmit={onAssignExisting}
          className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
        >
          <h3 className="text-sm font-bold text-[#F4F1FA]">
            + Search &amp; Sign Existing Player to {org.name}
          </h3>
          <p className="text-[11px] text-[#A79EC2]">
            Search players from other orgs or Free Agency. Signing updates the
            player&apos;s org and moves their previous org into career history.
          </p>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A79EC2]" />
            <input
              type="search"
              value={playerSearch}
              onChange={(e) => {
                setPlayerSearch(e.target.value)
                setAssignPlayerId('')
              }}
              placeholder="Search player IGN, game, or current org..."
              className="h-10 w-full rounded-lg border border-[#3B305E] bg-[#130F21] pl-9 pr-3 text-xs text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={assignPlayerId || assignablePlayers[0]?.id || ''}
              onChange={(e) => setAssignPlayerId(e.target.value)}
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
            >
              {assignablePlayers.length === 0 ? (
                <option value="">No matching players</option>
              ) : (
                assignablePlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.ign} ({p.gameName} · {p.orgName ?? 'Free Agent'})
                  </option>
                ))
              )}
            </select>
            <input
              required
              value={assignRole}
              onChange={(e) => setAssignRole(e.target.value)}
              placeholder="Role in Org"
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
            />
          </div>
          <input
            required
            value={assignSourceUrl}
            onChange={(e) => setAssignSourceUrl(e.target.value)}
            placeholder="Proof URL (https://x.com/... or official post) — REQUIRED"
            className="h-10 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
          />
          <input
            required
            value={assignSummary}
            onChange={(e) => setAssignSummary(e.target.value)}
            placeholder="Signing summary note"
            className="h-10 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-xs text-[#F4F1FA]"
          />
          <button
            type="submit"
            disabled={assignablePlayers.length === 0}
            className="h-10 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-50"
          >
            Sign Player &amp; Update History
          </button>
          {assignMsg && <p className="text-xs text-[#C4B5FD]">{assignMsg}</p>}
        </form>
      </div>

      <ModalDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title={`Remove ${removeTarget?.ign ?? 'Player'} from ${org.name}`}
        subtitle="Moves this org into the player's career history and sets them to Free Agent."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRemoveTarget(null)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#130F21] px-5 text-sm font-semibold text-[#F4F1FA] hover:bg-[#2A2146]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="remove-player-form"
              disabled={removing}
              className="h-11 rounded-lg bg-[#B3223A] px-5 text-sm font-semibold text-white hover:bg-[#991B30] disabled:opacity-60"
            >
              {removing ? 'Removing...' : 'Confirm Remove'}
            </button>
          </>
        }
      >
        <form
          id="remove-player-form"
          onSubmit={onConfirmRemove}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Proof / Announcement URL
            </label>
            <input
              required
              value={removeSourceUrl}
              onChange={(e) => setRemoveSourceUrl(e.target.value)}
              placeholder="https://x.com/... or official release link"
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Release Summary
            </label>
            <input
              required
              value={removeSummary}
              onChange={(e) => setRemoveSummary(e.target.value)}
              placeholder={`Released from ${org.name}`}
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>
          {removeError && (
            <p className="rounded-lg bg-[#3A121B] px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
              {removeError}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
