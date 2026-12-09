'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Search, Trash2 } from 'lucide-react'
import type { SocialProfiles } from '@esportstalks/backend'
import { ImageUploadField } from '@/components/image-upload-field'
import {
  SocialIconsRow,
  SocialLinksFields,
} from '@/components/social-links-fields'
import { ModalDialog } from '@/components/ui/modal-dialog'

interface GameOption {
  id: string
  name: string
  shortName: string
  rolesSchema: string[]
}

interface OrgOption {
  id: string
  name: string
  shortCode: string
}

interface PlayerSummary {
  id: string
  ign: string
  realName: string | null
  gameId: string
  gameName: string
  orgName: string | null
  role: string
  status: string
  photoUrl?: string | null
  socials?: SocialProfiles
  totalElims: number
  matchesPlayed: number
  baselineElims: number
}

export function PlayersManager({
  initialPlayers,
  games,
  orgs,
  defaultGameId,
  allowedGameIds = null,
  canDelete = false,
}: {
  initialPlayers: PlayerSummary[]
  games: GameOption[]
  orgs: OrgOption[]
  defaultGameId?: string
  allowedGameIds?: string[] | null
  canDelete?: boolean
}) {
  const router = useRouter()
  const editableGames = allowedGameIds
    ? games.filter((g) => allowedGameIds.includes(g.id))
    : games
  const [players, setPlayers] = useState(initialPlayers)
  const [filterGame, setFilterGame] = useState(
    defaultGameId ?? (allowedGameIds ? (editableGames[0]?.id ?? 'all') : 'all')
  )
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const initialGame =
    editableGames.find((g) => g.id === defaultGameId) ??
    editableGames[0] ??
    games[0]
  const [gameId, setGameId] = useState(initialGame?.id ?? '')
  const selectedGame = games.find((g) => g.id === gameId)
  const roles = selectedGame?.rolesSchema ?? ['Assaulter', 'IGL', 'Support']

  const [currentOrgId, setCurrentOrgId] = useState('')
  const [ign, setIgn] = useState('')
  const [realName, setRealName] = useState('')
  const [nationality, setNationality] = useState('India')
  const [role, setRole] = useState(roles[0] ?? 'Assaulter')
  const [status, setStatus] = useState('active')
  const [photoUrl, setPhotoUrl] = useState('')
  const [socials, setSocials] = useState<SocialProfiles>({})
  const [baselineElims, setBaselineElims] = useState(0)
  const [baselineMatches, setBaselineMatches] = useState(0)
  const [statsSourceNote, setStatsSourceNote] = useState('')
  const [statsSourceUrl, setStatsSourceUrl] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      const urls = statsSourceUrl
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const res = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId,
          currentOrgId: currentOrgId || null,
          ign,
          realName,
          nationality,
          role,
          status,
          photoUrl: photoUrl || null,
          socials,
          baselineElims,
          baselineMatches,
          statsSourceNote: statsSourceNote || null,
          statsSourceUrls: urls,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        player?: PlayerSummary
      }
      if (!res.ok || !data.player) {
        setMsg(data.error ?? 'Validation error')
        return
      }
      const g = games.find((x) => x.id === gameId)
      const o = orgs.find((x) => x.id === currentOrgId)
      setPlayers((prev) => [
        {
          ...data.player!,
          gameName: g?.shortName ?? 'Game',
          orgName: o?.name ?? null,
          photoUrl: photoUrl || null,
          socials,
        },
        ...prev,
      ])
      setIgn('')
      setRealName('')
      setPhotoUrl('')
      setSocials({})
      setBaselineElims(0)
      setBaselineMatches(0)
      setStatsSourceNote('')
      setStatsSourceUrl('')
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const filtered = players.filter((p) => {
    const matchesGame = filterGame === 'all' || p.gameId === filterGame
    const q = search.trim().toLowerCase()
    const matchesQuery =
      !q ||
      p.ign.toLowerCase().includes(q) ||
      (p.realName ?? '').toLowerCase().includes(q) ||
      (p.orgName ?? '').toLowerCase().includes(q)
    return matchesGame && matchesQuery
  })

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-4 sm:px-5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player IGN, real name, or org..."
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] pl-10 pr-4 text-sm text-[#F4F1FA]"
            />
          </div>

          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
          >
            {!allowedGameIds && <option value="all">All Games</option>}
            {editableGames.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-md bg-[#1A142D] px-3 py-2 font-mono text-xs font-semibold text-[#A79EC2]">
            {filtered.length} players
          </span>
          <button
            type="button"
            onClick={() => {
              setMsg(null)
              setModalOpen(true)
            }}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Player</span>
          </button>
        </div>
      </div>

      {/* Full-width 3-col Players Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-xl border border-[#3B315E] bg-[#130F21] p-5 transition hover:border-[#6B2CD9]"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-md bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white">
                  {p.gameName} · {p.role}
                </span>
                <span className="font-mono text-xs font-bold text-[#F4F1FA]">
                  {p.totalElims} finishes
                </span>
              </div>

              <Link
                href={`/players/${p.id}`}
                className="group mt-3 flex items-center gap-3"
              >
                {p.photoUrl ? (
                  <img
                    src={p.photoUrl}
                    alt={p.ign}
                    className="h-12 w-12 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] font-display text-sm font-bold text-[#C4B5FD]">
                    {p.ign.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-bold text-[#F4F1FA] group-hover:text-[#D8B4FE]">
                    {p.ign}
                  </h2>
                  <p className="truncate text-xs text-[#A79EC2]">
                    {p.realName ?? '—'} · {p.orgName ?? 'Free Agent'}
                  </p>
                </div>
              </Link>
            </div>

            <div className="mt-4 space-y-3 border-t border-[#3B315E] pt-3.5">
              <SocialIconsRow socials={p.socials} />
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-[#3B315E] bg-[#1A142D] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#A79EC2]">
                  {p.status.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/players/${p.id}`}
                    className="text-xs font-semibold text-[#C4B5FD] hover:text-white"
                  >
                    Open Career Lab →
                  </Link>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Permanently delete player "${p.ign}"?`)) return
                        const res = await fetch(`/api/players?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
                        if (res.ok) {
                          setPlayers((prev) => prev.filter((item) => item.id !== p.id))
                          router.refresh()
                        } else {
                          const data = (await res.json().catch(() => ({}))) as { error?: string }
                          alert(data.error ?? 'Failed to delete player')
                        }
                      }}
                      aria-label={`Delete ${p.ign}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-2.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Player Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Player Profile"
        subtitle="Add player details, R2 profile photo, social channels, and optional baseline finishes."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-player-form"
              disabled={saving}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Player'}
            </button>
          </>
        }
      >
        <form
          id="create-player-form"
          onSubmit={onSubmit}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Game
              </label>
              <select
                value={gameId}
                onChange={(e) => {
                  const gid = e.target.value
                  setGameId(gid)
                  const g = games.find((x) => x.id === gid)
                  if (g?.rolesSchema?.[0]) setRole(g.rolesSchema[0])
                }}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                {editableGames.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Organization
              </label>
              <select
                value={currentOrgId}
                onChange={(e) => setCurrentOrgId(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="">Free Agent</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} [{o.shortCode}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Player IGN
              </label>
              <input
                required
                placeholder="e.g. Jonathan"
                value={ign}
                onChange={(e) => setIgn(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Real Name
              </label>
              <input
                placeholder="Full name"
                value={realName}
                onChange={(e) => setRealName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Nationality
              </label>
              <input
                placeholder="India"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="active">Active</option>
                <option value="benched">Benched</option>
                <option value="loaned">Loaned</option>
                <option value="free_agent">Free Agent</option>
                <option value="retired">Retired</option>
              </select>
            </div>
          </div>

          <ImageUploadField
            label="Player Profile Photo (R2)"
            value={photoUrl}
            onChange={setPhotoUrl}
            folder="players"
          />

          <SocialLinksFields socials={socials} onChange={setSocials} />

          <div className="space-y-3 rounded-lg border border-[#3B315E] bg-[#1A142D] p-4">
            <p className="text-xs font-semibold text-[#C4B5FD]">
              Optional Direct Finishes Baseline (Requires Proof if &gt; 0)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                placeholder="Total Finishes"
                value={baselineElims}
                onChange={(e) => setBaselineElims(Number(e.target.value))}
                className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
              />
              <input
                type="number"
                min={0}
                placeholder="Matches Played"
                value={baselineMatches}
                onChange={(e) => setBaselineMatches(Number(e.target.value))}
                className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
              />
            </div>
            <input
              placeholder="Source justification note (e.g. KRAFTON BMPS + Liquipedia)"
              value={statsSourceNote}
              onChange={(e) => setStatsSourceNote(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Proof URLs (https://..., comma-separated)"
              value={statsSourceUrl}
              onChange={(e) => setStatsSourceUrl(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
            />
          </div>

          {msg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {msg}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
