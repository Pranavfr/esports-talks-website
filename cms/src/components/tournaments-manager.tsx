'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MatchEntryEditor } from './match-entry-editor'
import { ImageUploadField } from '@/components/image-upload-field'
import type { DemoTournament, DemoTeam } from '@esportstalks/backend'

interface GameOption {
  id: string
  name: string
  shortName: string
  slug: string
  engineType: string
  mapPool: string[]
}

interface TierOption {
  id: string
  name: string
  shortLabel: string
  badgeColor: string
}

interface TournamentSummary {
  id: string
  gameId: string
  gameName: string
  name: string
  shortName: string
  tier: string
  status: string
  organizer: string | null
  venue: string | null
  prizePoolInr: number
  bannerUrl?: string | null
  editionYear: number | null
  participantCount: number
}

export function TournamentsManager({
  initialTournaments,
  games,
  tiers,
  teams,
  matchEntryTournaments,
  defaultGameId,
  allowedGameIds = null,
}: {
  initialTournaments: TournamentSummary[]
  games: GameOption[]
  tiers: TierOption[]
  teams: DemoTeam[]
  matchEntryTournaments: DemoTournament[]
  defaultGameId?: string
  allowedGameIds?: string[] | null
}) {
  const router = useRouter()
  const [tournaments, setTournaments] = useState(initialTournaments)
  const editableGames = allowedGameIds
    ? games.filter((g) => allowedGameIds.includes(g.id))
    : games

  const [gameId, setGameId] = useState(defaultGameId || editableGames[0]?.id || games[0]?.id || '')
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [tier, setTier] = useState(tiers[0]?.name ?? 'S-Tier')
  const [status, setStatus] = useState<'upcoming' | 'live' | 'completed'>('completed')
  const [seriesSlug, setSeriesSlug] = useState('')
  const [editionYear, setEditionYear] = useState(2026)
  const [organizer, setOrganizer] = useState('')
  const [venue, setVenue] = useState('Online')
  const [prizePoolInr, setPrizePoolInr] = useState(0)
  const [prizePoolUsd, setPrizePoolUsd] = useState(0)
  const [isLan, setIsLan] = useState(false)
  const [isOfficialCircuit, setIsOfficialCircuit] = useState(false)
  const [bannerUrl, setBannerUrl] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  // Past tournament final placement form
  const scopedTournaments = allowedGameIds
    ? tournaments.filter((t) => allowedGameIds.includes(t.gameId))
    : tournaments
  const [plTournamentId, setPlTournamentId] = useState(
    scopedTournaments[0]?.id ?? tournaments[0]?.id ?? ''
  )
  const selectedPlTournament = tournaments.find((t) => t.id === plTournamentId)
  const plGameTeams = teams.filter(
    (tm) => !selectedPlTournament || tm.gameId === selectedPlTournament.gameId
  )
  const [plTeamId, setPlTeamId] = useState(plGameTeams[0]?.id ?? '')
  const [plRank, setPlRank] = useState(1)
  const [plPrizeInr, setPlPrizeInr] = useState(0)
  const [plCircuitPts, setPlCircuitPts] = useState(0)
  const [plSourceUrl, setPlSourceUrl] = useState('')
  const [plMsg, setPlMsg] = useState<string | null>(null)

  async function onCreateTournament(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    const res = await fetch('/api/tournaments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId,
        name,
        shortName,
        tier,
        status,
        seriesSlug: seriesSlug || null,
        editionYear,
        organizer,
        venue,
        prizePoolInr,
        prizePoolUsd,
        isLan,
        isOfficialCircuit,
        bannerUrl: bannerUrl || null,
        sourceUrl,
      }),
    })
    const data = (await res.json()) as {
      error?: string
      tournament?: TournamentSummary
    }
    if (!res.ok || !data.tournament) {
      setMsg(data.error ?? 'Failed to save tournament')
      return
    }
    const g = games.find((x) => x.id === gameId)
    setTournaments((prev) => [
      {
        ...data.tournament!,
        gameName: g?.shortName ?? 'Game',
        participantCount: 0,
      },
      ...prev,
    ])
    setName('')
    setShortName('')
    setSourceUrl('')
    setMsg(`Created "${data.tournament.name}"! Opening Mass Desk...`)
    router.push(`/tournaments/${data.tournament.id}`)
  }

  async function onAddPlacement(e: React.FormEvent) {
    e.preventDefault()
    setPlMsg(null)
    const res = await fetch('/api/tournaments/placement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: plTournamentId,
        teamId: plTeamId,
        finalPlacement: plRank,
        prizeWonInr: plPrizeInr,
        circuitPointsEarned: plCircuitPts,
        sourceUrl: plSourceUrl,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setPlMsg(
      res.ok ? 'Final placement saved!' : data.error ?? 'Failed to save'
    )
  }

  return (
    <div className="space-y-8">
      {/* Create Past / Live / Upcoming Tournament */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={onCreateTournament}
          className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
        >
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            + Create Tournament (Past / Live / Upcoming)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              {editableGames.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName}
                </option>
              ))}
            </select>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              {tiers.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <input
            required
            placeholder="Full Tournament Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Short (e.g. BMPS 2024)"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'upcoming' | 'live' | 'completed')
              }
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            >
              <option value="completed">Past (Completed)</option>
              <option value="live">Live (Ongoing)</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Series (e.g. bmps)"
              value={seriesSlug}
              onChange={(e) => setSeriesSlug(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            <input
              type="number"
              placeholder="Edition Year"
              value={editionYear}
              onChange={(e) => setEditionYear(Number(e.target.value))}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Organizer"
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Venue / City"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="Prize Pool (INR)"
              value={prizePoolInr}
              onChange={(e) => setPrizePoolInr(Number(e.target.value))}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
            <input
              type="number"
              min={0}
              placeholder="Prize Pool (USD)"
              value={prizePoolUsd}
              onChange={(e) => setPrizePoolUsd(Number(e.target.value))}
              className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
            />
          </div>

          <div className="flex gap-4 text-xs text-[#F4F1FA]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isLan}
                onChange={(e) => setIsLan(e.target.checked)}
              />
              LAN Event
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isOfficialCircuit}
                onChange={(e) => setIsOfficialCircuit(e.target.checked)}
              />
              Official Circuit
            </label>
          </div>

          <ImageUploadField
            label="Tournament Poster (R2)"
            value={bannerUrl}
            onChange={setBannerUrl}
            folder="tournaments"
          />

          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Verification URL (Required for Past/Completed)"
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-[#6B2CD9] py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Create Tournament
          </button>
          {msg && <p className="text-xs text-[#C4B5FD]">{msg}</p>}
        </form>

        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            All Tournaments ({tournaments.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tournaments.map((t) => (
              <Link
                key={t.id}
                href={`/tournaments/${t.id}`}
                className="block overflow-hidden rounded-xl border border-[#3B315E] bg-[#130F21] p-4 text-xs transition hover:border-[#6B2CD9]"
              >
                {t.bannerUrl && (
                  <img
                    src={t.bannerUrl}
                    alt={t.name}
                    className="mb-3 h-28 w-full rounded-lg border border-[#3B315E] bg-[#1A142D] object-cover"
                  />
                )}
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#C4B5FD]">
                    {t.gameName} · {t.tier}
                  </span>
                  <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#F4F1FA]">{t.name}</p>
                <p className="mt-1 text-[#A79EC2]">
                  {t.organizer ?? 'Organizer'} · {t.venue ?? 'Online'}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono text-[#C4B5FD]">
                    ₹{t.prizePoolInr.toLocaleString('en-IN')} ·{' '}
                    {t.participantCount} teams
                  </span>
                  <span className="font-bold text-[#C4B5FD]">
                    Open Mass Desk →
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Past Tournament Placements Recorder */}
          <form
            onSubmit={onAddPlacement}
            className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
          >
            <h3 className="text-sm font-bold text-[#F4F1FA]">
              Record Past Tournament Team Placement &amp; Prize (Requires Proof)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={plTournamentId}
                onChange={(e) => {
                  const nextTid = e.target.value
                  setPlTournamentId(nextTid)
                  const nextT = tournaments.find((t) => t.id === nextTid)
                  const matching = teams.filter(
                    (tm) => !nextT || tm.gameId === nextT.gameId
                  )
                  setPlTeamId(matching[0]?.id ?? '')
                }}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                {scopedTournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName} ({t.gameName})
                  </option>
                ))}
              </select>
              <select
                value={plTeamId}
                onChange={(e) => setPlTeamId(e.target.value)}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                {plGameTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} [{t.tag}]
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                placeholder="Final Rank #"
                value={plRank}
                onChange={(e) => setPlRank(Number(e.target.value))}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="number"
                min={0}
                placeholder="Prize Won (INR)"
                value={plPrizeInr}
                onChange={(e) => setPlPrizeInr(Number(e.target.value))}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                type="number"
                min={0}
                placeholder="Circuit Points"
                value={plCircuitPts}
                onChange={(e) => setPlCircuitPts(Number(e.target.value))}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                required
                placeholder="Proof URL (https://...)"
                value={plSourceUrl}
                onChange={(e) => setPlSourceUrl(e.target.value)}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              Save Final Placement
            </button>
            {plMsg && <p className="text-xs text-[#C4B5FD]">{plMsg}</p>}
          </form>
        </div>
      </div>

      {/* Live BR Match Entry */}
      <div className="space-y-3 border-t border-[#3B315E] pt-6">
        <h2 className="text-lg font-bold text-[#F4F1FA]">
          Live Battle Royale Match Scorer
        </h2>
        <MatchEntryEditor
          tournaments={matchEntryTournaments}
          teams={teams}
          games={games}
        />
      </div>
    </div>
  )
}
