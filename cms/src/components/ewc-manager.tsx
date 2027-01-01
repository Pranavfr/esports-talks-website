'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  ExternalLink,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Trash2,
  Trophy,
  X,
} from 'lucide-react'

interface EwcClubRow {
  rank: number
  orgId: string
  orgName: string
  orgSlug: string
  orgShortCode: string
  orgLogoUrl: string | null
  country: string
  clubPoints: number
  prizeWonUsd: number
  prizeWonInr: number
  titlesEntered: number
  podiums: number
  wins: number
  bestGames: string[]
}

interface EwcGameCard {
  gameId: string
  gameSlug: string
  gameName: string
  gameShortName: string
  gameLogoUrl: string | null
  tournamentId: string
  tournamentSlug: string
  tournamentName: string
  status: string
  startsAt: string | null
  endsAt: string | null
  prizePoolUsd: number
  prizePoolInr: number
  teamsCount: number
  seasonYear: number
}

interface EwcParticipantRow {
  id: string
  teamId: string
  teamName: string
  teamTag: string
  orgId: string | null
  orgName: string
  isEwcPartner: boolean
  finalPlacement: number | null
  prizeWonUsd: number
  prizeWonInr: number
  clubPointsOverride: number | null
  qualificationPath: string | null
}

interface EwcHubResponse {
  hub: {
    seasonYear: number
    availableYears: number[]
    seasonNote?: string | null
    totals: {
      games: number
      gamesPrizeUsd: number
      gamesPrizeInr: number
      clubChampionshipPrizeUsd: number
      clubChampionshipPrizeInr: number
      prizeUsd: number
      prizeInr: number
      orgs: number
      liveCount: number
      partnerClubs: number
    }
    clubLeaderboard: EwcClubRow[]
    partnerClubs: Array<{
      id: string
      name: string
      slug: string
      shortCode: string
      logoUrl: string | null
      country: string
      region: string
      partnerYear: number | null
    }>
    gameCards: EwcGameCard[]
  }
  orgCandidates?: Array<{
    id: string
    name: string
    slug: string
    shortCode: string
    logoUrl: string | null
    isEwcPartner: boolean
  }>
  candidates: Array<{
    id: string
    name: string
    slug: string
    seriesSlug: string | null
    seasonYear: number | null
    status: string
    tier: string
  }>
  isSuperAdmin?: boolean
}

const EWC_MCP_TOOLS = [
  { tool: 'get_ewc_hub', desc: 'Inspect full EWC season standings, partner clubs, and game cards.' },
  { tool: 'list_ewc_candidates', desc: 'Find untagged tournaments that belong to EWC.' },
  { tool: 'list_ewc_participants', desc: 'List teams, placements, qualification paths, and club points in an EWC event.' },
  { tool: 'tag_ewc_tournament', desc: 'Tag a tournament into an EWC season year.' },
  { tool: 'bulk_tag_ewc_tournaments', desc: 'Tag multiple EWC tournaments in one call.' },
  { tool: 'untag_ewc_tournament', desc: 'Remove/exclude a tournament from EWC Hub (sets ewc-excluded).' },
  { tool: 'set_ewc_partner_club', desc: 'Flag or unflag an existing org as an EWC Partner Club.' },
  { tool: 'bulk_set_ewc_partner_clubs', desc: 'Bulk flag official Club Program orgs.' },
  { tool: 'set_ewc_club_points', desc: 'Override clubPointsOverride, finalPlacement, qualificationPath, and prize money.' },
  { tool: 'set_ewc_season_settings', desc: 'Set separate Club Championship prize pool (USD/INR) for an EWC season.' },
]

function fmtUsd(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toLocaleString()}`
}

export function EwcManager() {
  const [data, setData] = useState<EwcHubResponse | null>(null)
  const [year, setYear] = useState<number | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [orgSearch, setOrgSearch] = useState('')
  const [leaderboardSearch, setLeaderboardSearch] = useState('')
  const [tagYear, setTagYear] = useState<number>(new Date().getUTCFullYear())
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [showMcp, setShowMcp] = useState(false)
  const [clubPoolUsd, setClubPoolUsd] = useState('')
  const [clubPoolInr, setClubPoolInr] = useState('')
  const [seasonNote, setSeasonNote] = useState('')

  // Inline Participants & Manual Club Points Override Drawer
  const [activeEvent, setActiveEvent] = useState<EwcGameCard | null>(null)
  const [participants, setParticipants] = useState<EwcParticipantRow[]>([])
  const [participantsLoading, setParticipantsLoading] = useState(false)
  const [drafts, setDrafts] = useState<
    Record<string, { finalPlacement: string; clubPointsOverride: string; qualificationPath: string; prizeWonUsd: string }>
  >({})

  const load = useCallback(async (yr?: number, q?: string, oq?: string) => {
    setLoading(true)
    try {
      const sp = new URLSearchParams()
      if (yr) sp.set('year', String(yr))
      if (q && q.trim()) sp.set('q', q.trim())
      if (oq && oq.trim()) sp.set('orgQ', oq.trim())
      const res = await fetch(`/api/ewc?${sp.toString()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load EWC Hub')
      const json = (await res.json()) as EwcHubResponse
      setData(json)
      setClubPoolUsd(String(json.hub.totals.clubChampionshipPrizeUsd ?? 0))
      setClubPoolInr(String(json.hub.totals.clubChampionshipPrizeInr ?? 0))
      setSeasonNote(json.hub.seasonNote ?? '')
      if (!yr && json.hub.seasonYear) {
        setYear(json.hub.seasonYear)
        setTagYear(json.hub.seasonYear)
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to load EWC Hub')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(year, search)
  }, [year, load])

  const openParticipants = async (ev: EwcGameCard) => {
    setActiveEvent(ev)
    setParticipantsLoading(true)
    setMsg(null)
    try {
      const res = await fetch(`/api/ewc?participantsFor=${encodeURIComponent(ev.tournamentId)}`, {
        cache: 'no-store',
      })
      if (!res.ok) throw new Error('Failed to load event participants')
      const json = (await res.json()) as { participants: EwcParticipantRow[] }
      const rows = json.participants ?? []
      setParticipants(rows)
      const nextDrafts: typeof drafts = {}
      for (const p of rows) {
        nextDrafts[p.id] = {
          finalPlacement: p.finalPlacement !== null ? String(p.finalPlacement) : '',
          clubPointsOverride: p.clubPointsOverride !== null ? String(p.clubPointsOverride) : '',
          qualificationPath: p.qualificationPath ?? '',
          prizeWonUsd: String(p.prizeWonUsd ?? 0),
        }
      }
      setDrafts(nextDrafts)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to load participants')
    } finally {
      setParticipantsLoading(false)
    }
  }

  const saveParticipantOverride = async (participantId: string, teamName: string) => {
    const d = drafts[participantId]
    if (!d) return
    setBusyId(participantId)
    setMsg(null)
    try {
      const res = await fetch('/api/ewc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'participant_override',
          participantId,
          finalPlacement: d.finalPlacement.trim() === '' ? null : Number(d.finalPlacement),
          clubPointsOverride: d.clubPointsOverride.trim() === '' ? null : Number(d.clubPointsOverride),
          qualificationPath: d.qualificationPath.trim() === '' ? null : d.qualificationPath.trim(),
          prizeWonUsd: d.prizeWonUsd.trim() === '' ? 0 : Number(d.prizeWonUsd),
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Failed to save override')
      setMsg(`Saved manual overrides for ${teamName}!`)
      await load(year, search, orgSearch)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to save override')
    } finally {
      setBusyId(null)
    }
  }

  const saveSeasonPrizePool = async (e: React.FormEvent) => {
    e.preventDefault()
    const targetYear = year ?? hub?.seasonYear ?? new Date().getUTCFullYear()
    setBusyId('season-settings')
    setMsg(null)
    try {
      const res = await fetch('/api/ewc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'season_settings',
          seasonYear: targetYear,
          clubChampionshipPrizeUsd: Number(clubPoolUsd) || 0,
          clubChampionshipPrizeInr: Number(clubPoolInr) || 0,
          note: seasonNote.trim() || null,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Failed to save Club Championship prize pool')
      setMsg(`Saved EWC ${targetYear} Club Championship prize pool! Combined total updated live.`)
      await load(targetYear, search, orgSearch)
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to save prize pool')
    } finally {
      setBusyId(null)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    load(year, search, orgSearch)
  }

  const handleTag = async (tournamentId: string, name: string) => {
    setBusyId(tournamentId)
    setMsg(null)
    try {
      const res = await fetch('/api/ewc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tag', tournamentId, seasonYear: tagYear }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Failed to tag tournament')
      setMsg(`Tagged "${name}" into EWC ${tagYear}!`)
      await load(year, search, orgSearch)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to tag')
    } finally {
      setBusyId(null)
    }
  }

  const handleUntag = async (tournamentId: string, name: string) => {
    setBusyId(tournamentId)
    setMsg(null)
    try {
      const res = await fetch('/api/ewc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'untag', tournamentId }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Failed to untag tournament')
      setMsg(`Removed "${name}" from EWC Hub.`)
      await load(year, search, orgSearch)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to untag')
    } finally {
      setBusyId(null)
    }
  }

  const handlePartnerToggle = async (orgId: string, name: string, isPartner: boolean) => {
    setBusyId(orgId)
    setMsg(null)
    try {
      const res = await fetch('/api/ewc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'partner_club', orgId, isPartner, seasonYear: tagYear }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Failed to update partner club')
      setMsg(isPartner ? `Marked "${name}" as EWC Partner Club!` : `Removed Partner Club status from "${name}".`)
      await load(year, search, orgSearch)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to update partner club')
    } finally {
      setBusyId(null)
    }
  }

  const hub = data?.hub
  const candidates = data?.candidates ?? []
  const orgCandidates = data?.orgCandidates ?? []

  const seasonOptions = useMemo(() => {
    const set = new Set<number>([2025, 2026, 2027, 2028])
    for (const y of hub?.availableYears ?? []) set.add(y)
    if (year) set.add(year)
    return Array.from(set).sort((a, b) => b - a)
  }, [hub?.availableYears, year])

  const filteredLeaderboard = useMemo(() => {
    const rows = hub?.clubLeaderboard ?? []
    const q = leaderboardSearch.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        r.orgName.toLowerCase().includes(q) ||
        r.orgShortCode.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q)
    )
  }, [hub?.clubLeaderboard, leaderboardSearch])

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header className="flex flex-col gap-4 rounded-2xl border border-amber-400/25 bg-[#120E1D] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <Crown className="h-5 w-5" />
          </span>
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              Esports World Cup {data?.isSuperAdmin ? '· Super Admin Full Control' : ''}
            </p>
            <h1 className="font-heading text-2xl font-extrabold text-white">
              EWC Hub Command
            </h1>
            <p className="mt-0.5 text-xs text-[#9A96A8]">
              Full manual control over seasons, tagged events, partner clubs, placements, qualification paths, and Club Championship points.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={year ?? hub?.seasonYear ?? new Date().getUTCFullYear()}
            onChange={(e) => {
              const y = Number(e.target.value)
              setYear(y)
              setTagYear(y)
            }}
            className="h-10 rounded-xl border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-xs font-bold text-white"
          >
            {seasonOptions.map((y) => (
              <option key={y} value={y}>
                Season {y}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => load(year, search, orgSearch)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#2E2E3D] bg-[#1A1330] px-3.5 text-xs font-bold text-white hover:border-[#8B5CF6]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <a
            href="/ewc"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-extrabold text-[#120D04] hover:bg-amber-300"
          >
            Live /ewc
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {msg && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg(null)} className="text-emerald-200/70 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI STRIP */}
      {hub && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Tagged Events', value: hub.totals.games },
              { label: 'Games Prize Pool', value: fmtUsd(hub.totals.gamesPrizeUsd) },
              { label: 'Club Championship', value: fmtUsd(hub.totals.clubChampionshipPrizeUsd) },
              { label: 'Combined Total', value: fmtUsd(hub.totals.prizeUsd) },
              { label: 'Clubs Tracked', value: hub.totals.orgs },
              { label: 'Partner Clubs', value: hub.partnerClubs.length },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-4">
                <p className="font-mono text-[10px] font-bold tracking-wider text-[#9A96A8] uppercase">
                  {k.label}
                </p>
                <p className="mt-1 font-heading text-xl font-black text-white tabular-nums">
                  {k.value}
                </p>
              </div>
            ))}
          </div>

          {/* Prize Pool Reconciliation Bar */}
          {(() => {
            const totalPool = Math.max(1, hub.totals.prizeUsd)
            const gamesPct = Math.round((hub.totals.gamesPrizeUsd / totalPool) * 100)
            const clubPct = Math.max(0, 100 - gamesPct)
            const zeroPrizeEvents = hub.gameCards.filter((g) => !g.prizePoolUsd || g.prizePoolUsd <= 0)
            return (
              <div className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#9A96A8]">
                    Prize Pool Reconciliation · Season {hub.seasonYear}
                  </span>
                  <span className="font-mono font-bold text-white">
                    {fmtUsd(hub.totals.gamesPrizeUsd)} ({gamesPct}%) + {fmtUsd(hub.totals.clubChampionshipPrizeUsd)} ({clubPct}%) ={' '}
                    <span className="text-amber-300">{fmtUsd(hub.totals.prizeUsd)}</span>
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#1C1C26]">
                  <div className="h-full bg-[#7C3AED]" style={{ width: `${gamesPct}%` }} />
                  <div className="h-full bg-amber-400" style={{ width: `${clubPct}%` }} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A96A8]">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#7C3AED]" /> Games Prize Pools
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-400" /> Club Championship Pool
                    </span>
                  </div>
                  {zeroPrizeEvents.length > 0 && (
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                      {zeroPrizeEvents.length} tagged event{zeroPrizeEvents.length === 1 ? '' : 's'} with $0 prize pool
                    </span>
                  )}
                </div>
              </div>
            )
          })()}
        </>
      )}

      {/* CLUB CHAMPIONSHIP SEPARATE PRIZE POOL EDITOR */}
      <section className="rounded-2xl border border-amber-400/25 bg-[#0F0F15] p-5">
        <div className="mb-3">
          <h2 className="font-heading text-base font-bold text-white">
            Season {year ?? hub?.seasonYear} Club Championship Prize Pool (Separate from Games)
          </h2>
          <p className="text-xs text-[#9A96A8]">
            Combined Total = Sum of all tagged Games Prize Pools + Club Championship Prize Pool below.
          </p>
        </div>
        <form onSubmit={saveSeasonPrizePool} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <div>
            <label className="mb-1 block font-mono text-[10px] font-bold text-[#9A96A8] uppercase">
              Club Pool (USD)
            </label>
            <input
              type="number"
              min={0}
              value={clubPoolUsd}
              onChange={(e) => setClubPoolUsd(e.target.value)}
              placeholder="e.g. 27000000"
              className="h-9 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] font-bold text-[#9A96A8] uppercase">
              Club Pool (INR, optional)
            </label>
            <input
              type="number"
              min={0}
              value={clubPoolInr}
              onChange={(e) => setClubPoolInr(e.target.value)}
              placeholder="0"
              className="h-9 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 font-mono text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] font-bold text-[#9A96A8] uppercase">
              Note (optional)
            </label>
            <input
              type="text"
              value={seasonNote}
              onChange={(e) => setSeasonNote(e.target.value)}
              placeholder="e.g. Official EWC announcement"
              className="h-9 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            disabled={busyId === 'season-settings'}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-4 text-xs font-extrabold text-[#120D04] hover:bg-amber-300 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            Save Club Pool
          </button>
        </form>
      </section>

      {/* TAG TOURNAMENT INTO EWC (Searches ALL tournaments in DB) */}
      <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Tag Tournaments into EWC
            </h2>
            <p className="text-xs text-[#9A96A8]">
              Searches across every tournament in the database — attach any event to an EWC season with 1 click.
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9A96A8]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any tournament..."
                className="h-9 w-56 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pr-3 pl-9 text-xs text-white"
              />
            </div>
            <input
              type="number"
              min={2024}
              max={2035}
              value={tagYear}
              onChange={(e) => setTagYear(Number(e.target.value))}
              className="h-9 w-20 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-2 font-mono text-xs text-white"
              title="Season year"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#6D28D9] px-3 text-xs font-bold text-white hover:bg-[#7C3AED]"
            >
              Find
            </button>
          </form>
        </div>

        {candidates.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#24242F] px-4 py-6 text-center text-xs text-[#9A96A8]">
            No untagged EWC candidate tournaments found. Try searching by name above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#24242F] bg-[#0A0A0F] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{t.name}</p>
                  <p className="font-mono text-[10px] text-[#9A96A8] uppercase">
                    {t.tier} · {t.status}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === t.id}
                  onClick={() => handleTag(t.id, t.name)}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/35 disabled:opacity-50"
                >
                  <Plus className="h-3 w-3" />
                  Tag {tagYear}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* TAGGED EWC EVENTS */}
      <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
        <h2 className="mb-3 font-heading text-base font-bold text-white">
          Tagged Events ({hub?.gameCards.length ?? 0})
        </h2>
        {!hub || hub.gameCards.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#9A96A8]">
            No tournaments tagged for this season yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {hub.gameCards.map((ev) => (
              <div
                key={ev.tournamentId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                      {ev.gameShortName} · {ev.seasonYear} · {ev.status}
                    </p>
                    <h3 className="mt-0.5 truncate text-sm font-bold text-white">
                      {ev.tournamentName}
                    </h3>
                  </div>
                  <Trophy className="h-4 w-4 shrink-0 text-amber-300/70" />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#24242F]/60 pt-2.5 text-[11px] text-[#9A96A8]">
                  <span>
                    {fmtUsd(ev.prizePoolUsd)} · {ev.teamsCount} teams
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openParticipants(ev)}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-1 font-semibold text-amber-200 hover:bg-amber-500/30"
                      title="Manually edit placements, qualification paths & club points"
                    >
                      <Settings2 className="h-3 w-3" />
                      Pts &amp; Teams
                    </button>
                    <Link
                      href={`/tournaments/${ev.tournamentId}`}
                      className="rounded-md bg-[#1A1330] px-2 py-1 font-semibold text-white hover:bg-[#6D28D9]"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === ev.tournamentId}
                      onClick={() => handleUntag(ev.tournamentId, ev.tournamentName)}
                      className="inline-flex items-center rounded-md bg-rose-500/15 p-1 text-rose-300 hover:bg-rose-500/30"
                      title="Remove from EWC Hub"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* INLINE PARTICIPANTS & CLUB POINTS MANUAL OVERRIDE PANEL */}
        {activeEvent && (
          <div className="mt-5 rounded-xl border border-amber-400/35 bg-[#0A0A0F] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                  Manual Override Editor
                </p>
                <h3 className="text-sm font-bold text-white">
                  {activeEvent.tournamentName} — Placements, Qualification &amp; Club Points
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveEvent(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>

            {participantsLoading ? (
              <p className="py-6 text-center text-xs text-[#9A96A8]">Loading participants…</p>
            ) : participants.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#9A96A8]">
                No teams added yet. Open the tournament page or use MCP <code className="text-amber-300">add_tournament_teams</code>.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-y border-[#24242F] bg-[#0F0F15] font-mono text-[10px] text-[#9A96A8] uppercase">
                    <tr>
                      <th className="px-3 py-2">Team / Org</th>
                      <th className="w-20 px-2 py-2">Place</th>
                      <th className="w-28 px-2 py-2">Club Pts Override</th>
                      <th className="w-44 px-2 py-2">Qualification Path</th>
                      <th className="w-28 px-2 py-2">Prize USD</th>
                      <th className="w-20 px-3 py-2 text-right">Save</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#24242F]/50">
                    {participants.map((p) => {
                      const d = drafts[p.id] ?? {
                        finalPlacement: '',
                        clubPointsOverride: '',
                        qualificationPath: '',
                        prizeWonUsd: '0',
                      }
                      const setField = (k: keyof typeof d, val: string) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...d, [k]: val },
                        }))
                      return (
                        <tr key={p.id}>
                          <td className="px-3 py-2">
                            <p className="font-bold text-white">{p.teamName}</p>
                            <p className="text-[10px] text-[#9A96A8]">
                              {p.orgName}
                              {p.isEwcPartner ? ' · Partner' : ''}
                            </p>
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="number"
                              min={1}
                              value={d.finalPlacement}
                              onChange={(e) => setField('finalPlacement', e.target.value)}
                              placeholder="—"
                              className="h-8 w-full rounded border border-[#2E2E3D] bg-[#0F0F15] px-2 font-mono text-xs text-white"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="number"
                              min={0}
                              value={d.clubPointsOverride}
                              onChange={(e) => setField('clubPointsOverride', e.target.value)}
                              placeholder="Auto"
                              className="h-8 w-full rounded border border-[#2E2E3D] bg-[#0F0F15] px-2 font-mono text-xs text-amber-200 placeholder:text-slate-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="text"
                              value={d.qualificationPath}
                              onChange={(e) => setField('qualificationPath', e.target.value)}
                              placeholder="e.g. Partner Invite"
                              className="h-8 w-full rounded border border-[#2E2E3D] bg-[#0F0F15] px-2 text-xs text-white placeholder:text-slate-500"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <input
                              type="number"
                              min={0}
                              value={d.prizeWonUsd}
                              onChange={(e) => setField('prizeWonUsd', e.target.value)}
                              className="h-8 w-full rounded border border-[#2E2E3D] bg-[#0F0F15] px-2 font-mono text-xs text-white"
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => saveParticipantOverride(p.id, p.teamName)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-400 px-2.5 text-[11px] font-bold text-[#120D04] hover:bg-amber-300 disabled:opacity-50"
                            >
                              <Save className="h-3 w-3" />
                              Save
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* PARTNER CLUBS MANAGER (Searches ALL 2,400+ orgs in DB — no hardcoded 40 cap) */}
      <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15] p-5">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Partner Clubs ({hub?.partnerClubs?.length ?? 0} Active)
            </h2>
            <p className="text-xs text-[#9A96A8]">
              Searches all organizations in D1 (no 40-club cap — ready for the 2027 expansion).
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              load(year, search, orgSearch)
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9A96A8]" />
              <input
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                placeholder="Search any org..."
                className="h-9 w-56 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pr-3 pl-9 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#6D28D9] px-3 text-xs font-bold text-white hover:bg-[#7C3AED]"
            >
              Search
            </button>
          </form>
        </div>

        {orgCandidates.length > 0 && (
          <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {orgCandidates.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#2E2E3D]/60 bg-[#0A0A0F] px-3 py-2"
              >
                <span className="truncate text-xs font-bold text-white">{o.name}</span>
                <button
                  type="button"
                  disabled={busyId === o.id}
                  onClick={() => handlePartnerToggle(o.id, o.name, !o.isEwcPartner)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                    o.isEwcPartner
                      ? 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
                      : 'bg-amber-400/20 text-amber-200 hover:bg-amber-400/35'
                  }`}
                >
                  {o.isEwcPartner ? 'Remove' : 'Mark Partner'}
                </button>
              </div>
            ))}
          </div>
        )}

        {hub?.partnerClubs && hub.partnerClubs.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {hub.partnerClubs.map((pc) => (
              <div
                key={pc.id}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-100"
              >
                <span>{pc.name}</span>
                <button
                  type="button"
                  disabled={busyId === pc.id}
                  onClick={() => handlePartnerToggle(pc.id, pc.name, false)}
                  className="text-amber-300/70 hover:text-rose-300"
                  title="Remove Partner status"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#24242F] px-4 py-4 text-center text-xs text-[#9A96A8]">
            No Partner Clubs flagged yet. Search an org above or use MCP <code className="text-amber-300">bulk_set_ewc_partner_clubs</code>.
          </p>
        )}
      </section>

      {/* FULL CLUB CHAMPIONSHIP LEADERBOARD (No hardcoded 25-row cap) */}
      <section className="overflow-hidden rounded-2xl border border-[#24242F] bg-[#0F0F15]">
        <div className="flex flex-col gap-3 border-b border-[#24242F] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Club Championship Leaderboard ({filteredLeaderboard.length})
            </h2>
            <p className="text-xs text-[#9A96A8]">
              Auto-computed from placements &amp; manual overrides above. Click <strong>Pts &amp; Teams</strong> on any event to override points directly.
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9A96A8]" />
            <input
              value={leaderboardSearch}
              onChange={(e) => setLeaderboardSearch(e.target.value)}
              placeholder="Filter club or country..."
              className="h-9 w-52 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] pr-3 pl-9 text-xs text-white"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#24242F] bg-[#0A0A0F] font-mono text-[10px] text-[#9A96A8] uppercase">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Organization</th>
                <th className="px-4 py-2.5 text-right">Club Pts</th>
                <th className="px-4 py-2.5 text-right">Titles</th>
                <th className="px-4 py-2.5 text-right">Wins</th>
                <th className="px-4 py-2.5 text-right">Prize USD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24242F]/50">
              {filteredLeaderboard.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#9A96A8]">
                    No club standings yet for this season.
                  </td>
                </tr>
              ) : (
                filteredLeaderboard.map((row) => (
                  <tr key={row.orgId} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 font-mono font-bold text-amber-300">
                      {row.rank}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-white">
                      {row.orgName}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-extrabold text-white">
                      {row.clubPoints.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[#9A96A8]">
                      {row.titlesEntered}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-emerald-300">
                      {row.wins}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[#DDD6FE]">
                      {fmtUsd(row.prizeWonUsd)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* MCP QUICK COMMANDS CHEAT SHEET */}
      <section className="rounded-2xl border border-[#24242F] bg-[#0F0F15]">
        <button
          type="button"
          onClick={() => setShowMcp((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left"
        >
          <div>
            <h2 className="font-heading text-sm font-bold text-white">
              Connected MCP Tools ({EWC_MCP_TOOLS.length})
            </h2>
            <p className="text-xs text-[#9A96A8]">
              Every EWC CMS action is also wired to MCP for Super Admins &amp; Game Leads.
            </p>
          </div>
          {showMcp ? (
            <ChevronUp className="h-4 w-4 text-[#9A96A8]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#9A96A8]" />
          )}
        </button>
        {showMcp && (
          <div className="grid grid-cols-1 gap-2 border-t border-[#24242F] p-4 sm:grid-cols-2 lg:grid-cols-3">
            {EWC_MCP_TOOLS.map((item) => (
              <div
                key={item.tool}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#24242F]/70 bg-[#0A0A0F] p-3"
              >
                <div className="min-w-0">
                  <code className="text-[11px] font-bold text-amber-300">{item.tool}</code>
                  <p className="mt-1 text-[11px] leading-snug text-[#9A96A8]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(item.tool)}
                  className="shrink-0 rounded p-1 text-[#9A96A8] hover:bg-white/10 hover:text-white"
                  title="Copy tool name"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
