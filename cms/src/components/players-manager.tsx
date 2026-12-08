'use client'

import { useState } from 'react'
import Link from 'next/link'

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
        className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5"
      >
        <h2 className="text-sm font-bold text-white">+ Create Player Profile</h2>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-purple-300">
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
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-purple-300">
              Role (from Game)
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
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
          <label className="mb-1 block text-[11px] font-semibold text-purple-300">
            Current Organization (Optional)
          </label>
          <select
            value={currentOrgId}
            onChange={(e) => setCurrentOrgId(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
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
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <input
            placeholder="Real Name"
            value={realName}
            onChange={(e) => setRealName(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Nationality"
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          >
            <option value="active">Active</option>
            <option value="benched">Benched</option>
            <option value="loaned">Loaned</option>
            <option value="free_agent">Free Agent</option>
            <option value="retired">Retired</option>
          </select>
        </div>

        <div className="space-y-2 rounded-xl border border-purple-500/20 bg-[#080412] p-3">
          <p className="text-[11px] font-bold text-purple-300">
            Optional Direct Finishes Baseline (Requires Proof if &gt; 0)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="Total Finishes"
              value={baselineElims}
              onChange={(e) => setBaselineElims(Number(e.target.value))}
              className="rounded-lg border border-purple-500/25 bg-[#100822] px-2.5 py-1.5 text-xs text-white"
            />
            <input
              type="number"
              min={0}
              placeholder="Matches Played"
              value={baselineMatches}
              onChange={(e) => setBaselineMatches(Number(e.target.value))}
              className="rounded-lg border border-purple-500/25 bg-[#100822] px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <input
            placeholder="Source justification note (e.g. KRAFTON BMPS + Liquipedia)"
            value={statsSourceNote}
            onChange={(e) => setStatsSourceNote(e.target.value)}
            className="w-full rounded-lg border border-purple-500/25 bg-[#100822] px-2.5 py-1.5 text-xs text-white"
          />
          <input
            placeholder="Proof URLs (https://..., comma-separated)"
            value={statsSourceUrl}
            onChange={(e) => setStatsSourceUrl(e.target.value)}
            className="w-full rounded-lg border border-purple-500/25 bg-[#100822] px-2.5 py-1.5 text-xs text-white"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-purple-600 py-2.5 text-xs font-bold text-white hover:bg-purple-500"
        >
          Create Player
        </button>
        {msg && <p className="text-xs text-purple-300">{msg}</p>}
      </form>

      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player IGN, real name, or org..."
            className="flex-1 rounded-xl border border-purple-500/25 bg-[#100822] px-3 py-2 text-xs text-white"
          />
          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="rounded-xl border border-purple-500/25 bg-[#100822] px-3 py-2 text-xs text-white"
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
            <Link
              key={p.id}
              href={`/players/${p.id}`}
              className="block rounded-2xl border border-purple-500/20 bg-[#100822] p-4 transition hover:border-purple-400/55"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="rounded bg-purple-600/30 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                  {p.gameName} · {p.role}
                </span>
                <span className="font-mono text-xs font-bold text-white">
                  {p.totalElims} finishes
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-white">{p.ign}</h3>
              <p className="text-xs text-purple-200/70">
                {p.realName ?? '—'} · {p.orgName ?? 'Free Agent'}
              </p>
              <p className="mt-2 text-[11px] text-purple-300/70">
                Open Career Lab, Org Switcher &amp; Stats →
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
