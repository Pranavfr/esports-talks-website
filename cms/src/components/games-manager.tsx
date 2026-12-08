'use client'

import { useState } from 'react'
import Link from 'next/link'

interface GameItem {
  id: string
  slug: string
  name: string
  shortName: string
  description: string | null
  engineType: string
  regionFocus: string
  accentColor: string
  rolesSchema: string[]
  mapPool: string[]
  teamCount: number
  playerCount: number
  tournamentCount: number
}

interface TierItem {
  id: string
  slug: string
  name: string
  shortLabel: string
  description: string | null
  badgeColor: string
  sortOrder: number
}

export function GamesManager({
  initialGames,
  initialTiers,
}: {
  initialGames: GameItem[]
  initialTiers: TierItem[]
}) {
  const [games, setGames] = useState(initialGames)
  const [tiers, setTiers] = useState(initialTiers)

  // Game form state
  const [editingGameId, setEditingGameId] = useState<string | undefined>(undefined)
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [engineType, setEngineType] = useState<'battle_royale' | 'series_bracket'>('battle_royale')
  const [regionFocus, setRegionFocus] = useState<'IN' | 'GLOBAL' | 'BOTH'>('IN')
  const [accentColor, setAccentColor] = useState('#8B5CF6')
  const [rolesText, setRolesText] = useState('IGL, Assaulter, Entry Fragger, Support, Sniper')
  const [mapsText, setMapsText] = useState('Erangel, Miramar, Sanhok, Rondo')
  const [gameMsg, setGameMsg] = useState<string | null>(null)

  function loadGameForEdit(g: GameItem) {
    setEditingGameId(g.id)
    setName(g.name)
    setShortName(g.shortName)
    setEngineType(g.engineType === 'series_bracket' ? 'series_bracket' : 'battle_royale')
    setRegionFocus(g.regionFocus === 'GLOBAL' || g.regionFocus === 'BOTH' ? g.regionFocus : 'IN')
    setAccentColor(g.accentColor)
    setRolesText((g.rolesSchema ?? []).join(', '))
    setMapsText((g.mapPool ?? []).join(', '))
    setGameMsg(null)
  }

  // Tier form state
  const [tierName, setTierName] = useState('')
  const [tierShort, setTierShort] = useState('')
  const [tierDesc, setTierDesc] = useState('')
  const [tierColor, setTierColor] = useState('#A855F7')
  const [tierOrder, setTierOrder] = useState(tiers.length + 1)
  const [tierMsg, setTierMsg] = useState<string | null>(null)

  async function submitGame(e: React.FormEvent) {
    e.preventDefault()
    setGameMsg(null)
    const rolesSchema = rolesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const mapPool = mapsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const res = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingGameId,
        name,
        shortName,
        engineType,
        regionFocus,
        accentColor,
        rolesSchema,
        mapPool,
      }),
    })
    const data = (await res.json()) as { ok?: boolean; error?: string; game?: GameItem }
    if (!res.ok || !data.game) {
      setGameMsg(data.error ?? 'Failed to save game')
      return
    }
    setGames((prev) => [
      ...prev.filter((g) => g.id !== data.game!.id),
      { ...data.game!, teamCount: 0, playerCount: 0, tournamentCount: 0 },
    ])
    setEditingGameId(undefined)
    setName('')
    setShortName('')
    setGameMsg(`Saved game "${data.game.name}"!`)
  }

  async function submitTier(e: React.FormEvent) {
    e.preventDefault()
    setTierMsg(null)
    const res = await fetch('/api/tiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: tierName,
        shortLabel: tierShort || tierName,
        description: tierDesc,
        badgeColor: tierColor,
        sortOrder: tierOrder,
      }),
    })
    const data = (await res.json()) as { error?: string; tier?: TierItem }
    if (!res.ok || !data.tier) {
      setTierMsg(data.error ?? 'Failed to save tier')
      return
    }
    setTiers((prev) => [...prev.filter((t) => t.id !== data.tier!.id), data.tier!])
    setTierName('')
    setTierShort('')
    setTierDesc('')
    setTierMsg(`Saved tier "${data.tier.name}"!`)
  }

  return (
    <div className="space-y-8">
      {/* Standalone Games Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={submitGame}
          className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              {editingGameId ? 'Edit Game' : '+ Add New Game'}
            </h2>
            {editingGameId && (
              <button
                type="button"
                onClick={() => {
                  setEditingGameId(undefined)
                  setName('')
                  setShortName('')
                }}
                className="text-[11px] text-purple-300 underline"
              >
                New Game
              </button>
            )}
          </div>
          <input
            required
            placeholder="Full Game Name (e.g. Valorant)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Short (e.g. VAL)"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
            />
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="h-10 w-full rounded-xl border border-purple-500/30 bg-[#080412] p-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={engineType}
              onChange={(e) =>
                setEngineType(e.target.value as 'battle_royale' | 'series_bracket')
              }
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            >
              <option value="battle_royale">Battle Royale (Lobby)</option>
              <option value="series_bracket">5v5 Series / Bracket</option>
            </select>
            <select
              value={regionFocus}
              onChange={(e) =>
                setRegionFocus(e.target.value as 'IN' | 'GLOBAL' | 'BOTH')
              }
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            >
              <option value="IN">India Focus</option>
              <option value="BOTH">India + Global</option>
              <option value="GLOBAL">Global</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-purple-300">
              Valid Player Roles (comma-separated)
            </label>
            <input
              required
              value={rolesText}
              onChange={(e) => setRolesText(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-purple-300">
              Map Pool (comma-separated)
            </label>
            <input
              value={mapsText}
              onChange={(e) => setMapsText(e.target.value)}
              className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-purple-600 py-2.5 text-xs font-bold text-white hover:bg-purple-500"
          >
            Save Game
          </button>
          {gameMsg && <p className="text-xs text-purple-300">{gameMsg}</p>}
        </form>

        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-bold text-white">
            Active Games ({games.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {games.map((g) => (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-purple-500/20 bg-[#100822] p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="rounded px-2 py-0.5 font-bold text-white"
                      style={{ backgroundColor: g.accentColor }}
                    >
                      {g.shortName}
                    </span>
                    <span className="text-[11px] text-purple-300/70">
                      {g.engineType === 'battle_royale' ? 'BR Lobby' : '5v5 Bracket'} · {g.regionFocus}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-white">{g.name}</h3>
                  <p className="mt-1 text-[11px] text-purple-200/70">
                    Roles: {(g.rolesSchema ?? []).join(', ')}
                  </p>
                  <p className="mt-1 text-[11px] text-purple-300/60">
                    {g.teamCount} teams · {g.playerCount} players · {g.tournamentCount} tournaments
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => loadGameForEdit(g)}
                    className="rounded-lg border border-purple-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-purple-200 hover:border-purple-400"
                  >
                    Edit Game
                  </button>
                  <Link
                    href={`/players?gameId=${g.id}`}
                    className="rounded-lg border border-purple-400/35 bg-purple-600/20 px-2.5 py-1.5 text-[11px] font-bold text-purple-200 hover:bg-purple-600/35"
                  >
                    + Add Player to {g.shortName}
                  </Link>
                  <Link
                    href={`/tournaments?gameId=${g.id}`}
                    className="rounded-lg border border-purple-500/25 px-2.5 py-1.5 text-[11px] font-semibold text-purple-200 hover:border-purple-400/60"
                  >
                    + Tournament
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CMS-Controlled Tournament Tiers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={submitTier}
          className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5"
        >
          <h2 className="text-sm font-bold text-white">
            + Add Tournament Tier
          </h2>
          <p className="text-[11px] text-purple-200/65">
            Tiers are stored in PostgreSQL (never hardcoded).
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Name (e.g. Tier 1)"
              value={tierName}
              onChange={(e) => setTierName(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Badge (e.g. T1)"
              value={tierShort}
              onChange={(e) => setTierShort(e.target.value)}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <input
            placeholder="Description"
            value={tierDesc}
            onChange={(e) => setTierDesc(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="color"
              value={tierColor}
              onChange={(e) => setTierColor(e.target.value)}
              className="h-9 w-full rounded-xl border border-purple-500/30 bg-[#080412] p-1"
            />
            <input
              type="number"
              value={tierOrder}
              onChange={(e) => setTierOrder(Number(e.target.value))}
              className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-purple-600 py-2 text-xs font-bold text-white hover:bg-purple-500"
          >
            Save Tier
          </button>
          {tierMsg && <p className="text-xs text-purple-300">{tierMsg}</p>}
        </form>

        <div className="rounded-2xl border border-purple-500/20 bg-[#100822] p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold text-white">
            Configured Tournament Tiers ({tiers.length})
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {tiers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-[#080412] p-3"
              >
                <div>
                  <span
                    className="inline-block rounded px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: t.badgeColor }}
                  >
                    {t.shortLabel}
                  </span>
                  <p className="mt-1 text-xs text-purple-200/75">
                    {t.description}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-purple-300/60">
                  #{t.sortOrder}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
