'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ImageUploadField } from '@/components/image-upload-field'

interface GameItem {
  id: string
  slug: string
  name: string
  shortName: string
  description: string | null
  engineType: string
  regionFocus: string
  accentColor: string
  logoUrl?: string | null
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
  const [logoUrl, setLogoUrl] = useState('')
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
    setLogoUrl(g.logoUrl ?? '')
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
        logoUrl: logoUrl || null,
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
    setLogoUrl('')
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
          className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1A1233]">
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
                className="text-[11px] text-[#6B2CD9] underline"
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
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Short (e.g. VAL)"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1A1233]"
            />
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={engineType}
              onChange={(e) =>
                setEngineType(e.target.value as 'battle_royale' | 'series_bracket')
              }
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="battle_royale">Battle Royale (Lobby)</option>
              <option value="series_bracket">5v5 Series / Bracket</option>
            </select>
            <select
              value={regionFocus}
              onChange={(e) =>
                setRegionFocus(e.target.value as 'IN' | 'GLOBAL' | 'BOTH')
              }
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="IN">India Focus</option>
              <option value="BOTH">India + Global</option>
              <option value="GLOBAL">Global</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6B2CD9]">
              Valid Player Roles (comma-separated)
            </label>
            <input
              required
              value={rolesText}
              onChange={(e) => setRolesText(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>
          <ImageUploadField
            label="Game Icon (R2)"
            value={logoUrl}
            onChange={setLogoUrl}
            folder="games"
          />
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6B2CD9]">
              Map Pool (comma-separated)
            </label>
            <input
              value={mapsText}
              onChange={(e) => setMapsText(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#6B2CD9] py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Save Game
          </button>
          {gameMsg && <p className="text-xs text-[#6B2CD9]">{gameMsg}</p>}
        </form>

        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-bold text-[#1A1233]">
            Active Games ({games.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {games.map((g) => (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="rounded px-2 py-0.5 font-bold text-[#1A1233]"
                      style={{ backgroundColor: g.accentColor }}
                    >
                      {g.shortName}
                    </span>
                    <span className="text-[11px] text-[#5C5575]">
                      {g.engineType === 'battle_royale' ? 'BR Lobby' : '5v5 Bracket'} · {g.regionFocus}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    {g.logoUrl && (
                      <img
                        src={g.logoUrl}
                        alt={g.name}
                        className="h-9 w-9 shrink-0 rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] object-cover"
                      />
                    )}
                    <h3 className="text-base font-bold text-[#1A1233]">{g.name}</h3>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5C5575]">
                    Roles: {(g.rolesSchema ?? []).join(', ')}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5C5575]">
                    {g.teamCount} teams · {g.playerCount} players · {g.tournamentCount} tournaments
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => loadGameForEdit(g)}
                    className="rounded-lg border border-[#DCD6EC] px-2.5 py-1.5 text-[11px] font-semibold text-[#1A1233] hover:border-[#6B2CD9]"
                  >
                    Edit Game
                  </button>
                  <Link
                    href={`/players?gameId=${g.id}`}
                    className="rounded-lg border border-[#6B2CD9] bg-[#6B2CD9] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#6B2CD9]"
                  >
                    + Add Player to {g.shortName}
                  </Link>
                  <Link
                    href={`/tournaments?gameId=${g.id}`}
                    className="rounded-lg border border-[#DCD6EC] px-2.5 py-1.5 text-[11px] font-semibold text-[#1A1233] hover:border-[#6B2CD9]"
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
          className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
        >
          <h2 className="text-sm font-bold text-[#1A1233]">
            + Add Tournament Tier
          </h2>
          <p className="text-[11px] text-[#5C5575]">
            Tiers are stored in PostgreSQL (never hardcoded).
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Name (e.g. Tier 1)"
              value={tierName}
              onChange={(e) => setTierName(e.target.value)}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
            <input
              placeholder="Badge (e.g. T1)"
              value={tierShort}
              onChange={(e) => setTierShort(e.target.value)}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>
          <input
            placeholder="Description"
            value={tierDesc}
            onChange={(e) => setTierDesc(e.target.value)}
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="color"
              value={tierColor}
              onChange={(e) => setTierColor(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-1"
            />
            <input
              type="number"
              value={tierOrder}
              onChange={(e) => setTierOrder(Number(e.target.value))}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#6B2CD9] py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Save Tier
          </button>
          {tierMsg && <p className="text-xs text-[#6B2CD9]">{tierMsg}</p>}
        </form>

        <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold text-[#1A1233]">
            Configured Tournament Tiers ({tiers.length})
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {tiers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] p-3"
              >
                <div>
                  <span
                    className="inline-block rounded px-2 py-0.5 text-[11px] font-bold text-[#1A1233]"
                    style={{ backgroundColor: t.badgeColor }}
                  >
                    {t.shortLabel}
                  </span>
                  <p className="mt-1 text-xs text-[#5C5575]">
                    {t.description}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#5C5575]">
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
