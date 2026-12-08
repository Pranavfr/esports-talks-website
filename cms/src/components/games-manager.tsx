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
  defaultScoringRules?: {
    elimPoints: number
    placementPoints: Record<string, number>
  }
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
  const [elimPoints, setElimPoints] = useState(1)
  const [placementPtsText, setPlacementPtsText] = useState(
    '1:10, 2:6, 3:5, 4:4, 5:3, 6:2, 7:1, 8:1'
  )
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
    if (g.defaultScoringRules) {
      setElimPoints(g.defaultScoringRules.elimPoints ?? 1)
      const pairs = Object.entries(g.defaultScoringRules.placementPoints ?? {})
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([k, v]) => `${k}:${v}`)
        .join(', ')
      if (pairs) setPlacementPtsText(pairs)
    }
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

    const placementPoints: Record<string, number> = {}
    for (const pair of placementPtsText.split(',')) {
      const [rankStr, ptsStr] = pair.split(':').map((x) => x.trim())
      const rankNum = Number(rankStr)
      const ptsNum = Number(ptsStr)
      if (Number.isInteger(rankNum) && rankNum >= 1 && !Number.isNaN(ptsNum) && ptsNum >= 0) {
        placementPoints[String(rankNum)] = ptsNum
      }
    }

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
        elimPoints: Number(elimPoints) || 0,
        placementPoints:
          Object.keys(placementPoints).length > 0
            ? placementPoints
            : { '1': 10, '2': 6, '3': 5, '4': 4, '5': 3, '6': 2, '7': 1, '8': 1 },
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <form
          onSubmit={submitGame}
          className="space-y-4 rounded-xl border border-[#2A2244] bg-[#130F21] p-6"
        >
          <div className="flex items-center justify-between border-b border-[#2A2244] pb-3">
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              {editingGameId ? 'Edit Game' : 'Add New Game'}
            </h2>
            {editingGameId && (
              <button
                type="button"
                onClick={() => {
                  setEditingGameId(undefined)
                  setName('')
                  setShortName('')
                  setLogoUrl('')
                }}
                className="text-xs font-semibold text-[#C4B5FD] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Full Game Name
            </label>
            <input
              required
              placeholder="e.g. Valorant"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA] placeholder-[#8B82A8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Short Tag
              </label>
              <input
                required
                placeholder="e.g. VAL"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA] placeholder-[#8B82A8]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Accent Color
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-11 w-full cursor-pointer rounded-lg border border-[#3B305E] bg-[#130F21] p-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Engine
              </label>
              <select
                value={engineType}
                onChange={(e) =>
                  setEngineType(
                    e.target.value as 'battle_royale' | 'series_bracket'
                  )
                }
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="battle_royale">Battle Royale</option>
                <option value="series_bracket">5v5 Bracket</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Region
              </label>
              <select
                value={regionFocus}
                onChange={(e) =>
                  setRegionFocus(e.target.value as 'IN' | 'GLOBAL' | 'BOTH')
                }
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="IN">India Focus</option>
                <option value="BOTH">India + Global</option>
                <option value="GLOBAL">Global</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Valid Player Roles (comma-separated)
            </label>
            <input
              required
              value={rolesText}
              onChange={(e) => setRolesText(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <ImageUploadField
            label="Game Icon (R2)"
            value={logoUrl}
            onChange={setLogoUrl}
            folder="games"
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Map Pool (comma-separated)
            </label>
            <input
              value={mapsText}
              onChange={(e) => setMapsText(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          {engineType === 'battle_royale' && (
            <div className="space-y-2 rounded-lg border border-[#2A2244] bg-[#1A142D] p-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#C4B5FD]">
                Default BR Points System
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-[#A79EC2]">
                    Pts / Kill
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={elimPoints}
                    onChange={(e) => setElimPoints(Number(e.target.value))}
                    className="h-9 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-2.5 text-xs text-[#F4F1FA]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-[10px] font-semibold text-[#A79EC2]">
                    Placement Pts (rank:pts)
                  </label>
                  <input
                    value={placementPtsText}
                    onChange={(e) => setPlacementPtsText(e.target.value)}
                    placeholder="1:10, 2:6, 3:5..."
                    className="h-9 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-2.5 text-xs text-[#F4F1FA]"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="h-11 w-full rounded-lg bg-[#6B2CD9] text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            {editingGameId ? 'Update Game' : 'Save Game'}
          </button>
          {gameMsg && (
            <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
              {gameMsg}
            </p>
          )}
        </form>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              Active Games ({games.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {games.map((g) => (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-xl border border-[#2A2244] bg-[#130F21] p-5 transition hover:border-[#6B2CD9]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#231B3B] px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: g.accentColor }}
                      />
                      {g.shortName}
                    </span>
                    <span className="text-xs font-medium text-[#A79EC2]">
                      {g.engineType === 'battle_royale'
                        ? 'BR Lobby'
                        : '5v5 Bracket'}{' '}
                      · {g.regionFocus}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    {g.logoUrl && (
                      <img
                        src={g.logoUrl}
                        alt={g.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-[#2A2244] bg-[#1A142D] object-cover"
                      />
                    )}
                    <h3 className="font-display text-lg font-bold text-[#F4F1FA]">
                      {g.name}
                    </h3>
                  </div>

                  <p className="mt-2 text-xs text-[#A79EC2]">
                    Roles: {(g.rolesSchema ?? []).join(', ')}
                  </p>
                  <p className="mt-1.5 font-mono text-xs font-medium text-[#F4F1FA]">
                    {g.teamCount} teams · {g.playerCount} players ·{' '}
                    {g.tournamentCount} tournaments
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#2A2244] pt-4">
                  <button
                    type="button"
                    onClick={() => loadGameForEdit(g)}
                    className="inline-flex h-10 items-center rounded-lg border border-[#2A2244] bg-[#130F21] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
                  >
                    Edit
                  </button>
                  <Link
                    href={`/players?gameId=${g.id}`}
                    className="inline-flex h-10 items-center rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
                  >
                    + Add Player
                  </Link>
                  <Link
                    href={`/tournaments?gameId=${g.id}`}
                    className="inline-flex h-10 items-center rounded-lg border border-[#2A2244] bg-[#130F21] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:bg-[#2A2146]"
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <form
          onSubmit={submitTier}
          className="space-y-4 rounded-xl border border-[#2A2244] bg-[#130F21] p-6"
        >
          <div className="border-b border-[#2A2244] pb-3">
            <h2 className="font-display text-lg font-bold text-[#F4F1FA]">
              Add Tournament Tier
            </h2>
            <p className="mt-0.5 text-xs text-[#A79EC2]">
              Tiers are stored in PostgreSQL.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Tier Name
              </label>
              <input
                required
                placeholder="e.g. Tier 1"
                value={tierName}
                onChange={(e) => setTierName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Badge
              </label>
              <input
                placeholder="e.g. T1"
                value={tierShort}
                onChange={(e) => setTierShort(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Description
            </label>
            <input
              placeholder="Official circuit or prize tier details"
              value={tierDesc}
              onChange={(e) => setTierDesc(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Badge Color
              </label>
              <input
                type="color"
                value={tierColor}
                onChange={(e) => setTierColor(e.target.value)}
                className="h-11 w-full cursor-pointer rounded-lg border border-[#3B305E] bg-[#130F21] p-1"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Sort Order
              </label>
              <input
                type="number"
                value={tierOrder}
                onChange={(e) => setTierOrder(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-lg bg-[#6B2CD9] text-sm font-semibold text-white transition hover:bg-[#5A22BD]"
          >
            Save Tier
          </button>
          {tierMsg && (
            <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
              {tierMsg}
            </p>
          )}
        </form>

        <div className="rounded-xl border border-[#2A2244] bg-[#130F21] p-6 lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-bold text-[#F4F1FA]">
            Configured Tournament Tiers ({tiers.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tiers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#2A2244] bg-[#1A142D] p-4"
              >
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#231B3B] px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: t.badgeColor }}
                    />
                    {t.shortLabel}
                  </span>
                  <p className="mt-2 text-xs text-[#A79EC2]">
                    {t.description || t.name}
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-[#2A2244] bg-[#130F21] px-2.5 py-1 font-mono text-xs font-semibold text-[#F4F1FA]">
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
