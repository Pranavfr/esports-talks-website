'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { SocialProfiles } from '@esportstalks/backend'
import { ImageUploadField } from '@/components/image-upload-field'
import {
  SocialIconsRow,
  SocialLinksFields,
} from '@/components/social-links-fields'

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
}: {
  initialPlayers: PlayerSummary[]
  games: GameOption[]
  orgs: OrgOption[]
  defaultGameId?: string
}) {
  const [players, setPlayers] = useState(initialPlayers)
  const [filterGame, setFilterGame] = useState(defaultGameId ?? 'all')
  const [search, setSearch] = useState('')

  const initialGame =
    games.find((g) => g.id === defaultGameId) ?? games[0]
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
    setMsg(null)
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
    setMsg(`Created player "${data.player.ign}"! Click them to manage career & stats.`)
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
      >
        <h2 className="text-sm font-bold text-[#1A1233]">+ Create Player Profile</h2>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6B2CD9]">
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
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6B2CD9]">
              Role (from Game)
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#6B2CD9]">
            Current Organization (Optional)
          </label>
          <select
            value={currentOrgId}
            onChange={(e) => setCurrentOrgId(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          >
            <option value="">Free Agent / No Org</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} [{o.shortCode}]
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            required
            placeholder="IGN (In-Game Name)"
            value={ign}
            onChange={(e) => setIgn(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Real Name"
            value={realName}
            onChange={(e) => setRealName(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Nationality"
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          >
            <option value="active">Active</option>
            <option value="benched">Benched</option>
            <option value="loaned">Loaned</option>
            <option value="free_agent">Free Agent</option>
            <option value="retired">Retired</option>
          </select>
        </div>

        <ImageUploadField
          label="Player Profile Photo (R2)"
          value={photoUrl}
          onChange={setPhotoUrl}
          folder="players"
        />
        <SocialLinksFields socials={socials} onChange={setSocials} />

        <div className="space-y-2 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-3">
          <p className="text-[11px] font-bold text-[#6B2CD9]">
            Optional Direct Finishes Baseline (Requires Proof if &gt; 0)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="Total Finishes"
              value={baselineElims}
              onChange={(e) => setBaselineElims(Number(e.target.value))}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
            />
            <input
              type="number"
              min={0}
              placeholder="Matches Played"
              value={baselineMatches}
              onChange={(e) => setBaselineMatches(Number(e.target.value))}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
            />
          </div>
          <input
            placeholder="Source justification note (e.g. KRAFTON BMPS + Liquipedia)"
            value={statsSourceNote}
            onChange={(e) => setStatsSourceNote(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Proof URLs (https://..., comma-separated)"
            value={statsSourceUrl}
            onChange={(e) => setStatsSourceUrl(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-[#6B2CD9] py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
        >
          Create Player
        </button>
        {msg && <p className="text-xs text-[#6B2CD9]">{msg}</p>}
      </form>

      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player IGN, real name, or org..."
            className="flex-1 rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          >
            <option value="all">All Games</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4 transition hover:border-[#6B2CD9]"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white">
                    {p.gameName} · {p.role}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#1A1233]">
                    {p.totalElims} finishes
                  </span>
                </div>
                <Link
                  href={`/players/${p.id}`}
                  className="group mt-2.5 flex items-center gap-3"
                >
                  {p.photoUrl && (
                    <img
                      src={p.photoUrl}
                      alt={p.ign}
                      className="h-10 w-10 shrink-0 rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-[#1A1233] group-hover:text-[#6B2CD9]">
                      {p.ign}
                    </h3>
                    <p className="truncate text-xs text-[#5C5575]">
                      {p.realName ?? '—'} · {p.orgName ?? 'Free Agent'}
                    </p>
                  </div>
                </Link>
              </div>
              <div className="mt-3 space-y-2">
                <SocialIconsRow socials={p.socials} />
                <Link
                  href={`/players/${p.id}`}
                  className="inline-block text-[11px] font-semibold text-[#6B2CD9] hover:underline"
                >
                  Open Career Lab, Org Switcher &amp; Stats →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
