'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Crown,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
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

interface EwcHubResponse {
  hub: {
    seasonYear: number
    availableYears: number[]
    totals: { games: number; prizeUsd: number; prizeInr: number; orgs: number; liveCount: number }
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
}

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
  const [tagYear, setTagYear] = useState<number>(new Date().getUTCFullYear())
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    load(year, search)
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
      await load(year, search)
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
      await load(year, search)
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
              Esports World Cup
            </p>
            <h1 className="font-heading text-2xl font-extrabold text-white">
              EWC Hub Command
            </h1>
            <p className="mt-0.5 text-xs text-[#A79EC2]">
              Tag tournaments into EWC seasons, manage Club Championship standings, and sync with MCP tools.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hub?.availableYears && hub.availableYears.length > 0 && (
            <select
              value={year ?? hub.seasonYear}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-10 rounded-xl border border-[#4C4075] bg-[#0B0816] px-3 font-mono text-xs font-bold text-white"
            >
              {hub.availableYears.map((y) => (
                <option key={y} value={y}>
                  Season {y}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => load(year, search)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#4C4075] bg-[#1A1330] px-3.5 text-xs font-bold text-white hover:border-[#8B5CF6]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <a
            href="https://esportstalks.com/ewc"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-extrabold text-[#120D04] hover:bg-amber-300"
          >
            View Live /ewc
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {msg && (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200">
          {msg}
        </div>
      )}

      {/* KPI STRIP */}
      {hub && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Tagged Events', value: hub.totals.games },
            { label: 'Total Prize Pool', value: fmtUsd(hub.totals.prizeUsd) },
            { label: 'Clubs Tracked', value: hub.totals.orgs },
            { label: 'Live Events', value: hub.totals.liveCount },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-xl border border-[#3B315E] bg-[#130F21] p-4"
            >
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#A79EC2] uppercase">
                {k.label}
              </p>
              <p className="mt-1 font-heading text-2xl font-black text-white tabular-nums">
                {k.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* TAG TOURNAMENT INTO EWC */}
      <section className="rounded-2xl border border-[#3B315E] bg-[#130F21] p-5">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Tag Tournaments into EWC
            </h2>
            <p className="text-xs text-[#A79EC2]">
              Search any tournament below and attach it to an EWC season year with 1 click.
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A79EC2]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tournament..."
                className="h-9 w-52 rounded-lg border border-[#4C4075] bg-[#0B0816] pr-3 pl-9 text-xs text-white"
              />
            </div>
            <input
              type="number"
              min={2024}
              max={2035}
              value={tagYear}
              onChange={(e) => setTagYear(Number(e.target.value))}
              className="h-9 w-20 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2 font-mono text-xs text-white"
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
          <p className="rounded-xl border border-dashed border-[#3B315E] px-4 py-6 text-center text-xs text-[#A79EC2]">
            No untagged EWC candidate tournaments found. Try searching by name above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#3B315E] bg-[#0B0816] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{t.name}</p>
                  <p className="font-mono text-[10px] text-[#A79EC2] uppercase">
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
      <section className="rounded-2xl border border-[#3B315E] bg-[#130F21] p-5">
        <h2 className="mb-3 font-heading text-base font-bold text-white">
          Tagged Events ({hub?.gameCards.length ?? 0})
        </h2>
        {!hub || hub.gameCards.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#A79EC2]">
            No tournaments tagged for this season yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {hub.gameCards.map((ev) => (
              <div
                key={ev.tournamentId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#0B0816] p-4"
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
                <div className="flex items-center justify-between gap-2 border-t border-[#3B315E]/60 pt-2.5 text-[11px] text-[#A79EC2]">
                  <span>
                    {fmtUsd(ev.prizePoolUsd)} · {ev.teamsCount} teams
                  </span>
                  <div className="flex items-center gap-1.5">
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
      </section>

      {/* PARTNER CLUBS MANAGER (Existing orgs only — zero duplicates) */}
      <section className="rounded-2xl border border-[#3B315E] bg-[#130F21] p-5">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Partner Clubs ({hub?.partnerClubs?.length ?? 0} / 40)
            </h2>
            <p className="text-xs text-[#A79EC2]">
              Search any existing organization to flag it as an official EWC Partner Club — zero duplicates created.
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
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A79EC2]" />
              <input
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                placeholder="Search existing org..."
                className="h-9 w-52 rounded-lg border border-[#4C4075] bg-[#0B0816] pr-3 pl-9 text-xs text-white"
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
                className="flex items-center justify-between gap-2 rounded-xl border border-[#4C4075]/60 bg-[#0B0816] px-3 py-2"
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
          <p className="rounded-xl border border-dashed border-[#3B315E] px-4 py-4 text-center text-xs text-[#A79EC2]">
            No Partner Clubs flagged yet. Search an org above or use MCP <code className="text-amber-300">bulk_set_ewc_partner_clubs</code>.
          </p>
        )}
      </section>

      {/* CLUB CHAMPIONSHIP LEADERBOARD */}
      <section className="overflow-hidden rounded-2xl border border-[#3B315E] bg-[#130F21]">
        <div className="border-b border-[#3B315E] px-5 py-3.5">
          <h2 className="font-heading text-base font-bold text-white">
            Club Championship Leaderboard
          </h2>
          <p className="text-xs text-[#A79EC2]">
            Computed automatically from participant placements (override via MCP <code className="text-amber-300">set_ewc_club_points</code>).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#3B315E] bg-[#0B0816] font-mono text-[10px] text-[#A79EC2] uppercase">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Organization</th>
                <th className="px-4 py-2.5 text-right">Club Pts</th>
                <th className="px-4 py-2.5 text-right">Titles</th>
                <th className="px-4 py-2.5 text-right">Wins</th>
                <th className="px-4 py-2.5 text-right">Prize USD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3B315E]/50">
              {!hub || hub.clubLeaderboard.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#A79EC2]">
                    No club standings yet for this season.
                  </td>
                </tr>
              ) : (
                hub.clubLeaderboard.slice(0, 25).map((row) => (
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
                    <td className="px-4 py-2.5 text-right font-mono text-[#A79EC2]">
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
    </div>
  )
}
