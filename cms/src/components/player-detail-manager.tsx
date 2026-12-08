'use client'

import { useState } from 'react'
import type { SocialProfiles } from '@esportstalks/backend'
import { ImageUploadField } from '@/components/image-upload-field'
import { SocialLinksFields } from '@/components/social-links-fields'

interface PlayerDetail {
  id: string
  gameId: string
  currentOrgId: string | null
  currentTeamId: string | null
  ign: string
  realName: string | null
  nationality: string
  dateOfBirth: string | null
  photoUrl: string | null
  bio: string | null
  socials?: SocialProfiles
  gearConfig: {
    device?: string
    mouse?: string
    dpi?: string
    sensitivityCode?: string
    gyroSensitivity?: string
    crosshairCode?: string
    controlLayout?: string
    resolution?: string
  }
  role: string
  status: string
  statsMode: string
  baselineElims: number
  baselineMatches: number
  baselineCutoffDate: string | null
  statsSourceNote: string | null
  statsSourceUrls: string[]
  totalElims: number
  matchesPlayed: number
  game: { id: string; name: string; rolesSchema: string[] } | null
  currentOrg: { id: string; name: string; shortCode: string } | null
  tenures: {
    id: string
    orgName: string
    role: string
    tenureType: string
    joinedAt: Date | string
    leftAt: Date | string | null
    isCurrent: boolean
    sourceUrl: string | null
  }[]
  tournamentStats: {
    id: string
    tournamentName: string
    tournamentShortName: string
    tournamentTier: string
    matchesPlayed: number
    elims: number
    teamPlacement: number | null
    sourceUrl: string | null
  }[]
}

interface OrgOption {
  id: string
  name: string
  shortCode: string
}

interface TournamentOption {
  id: string
  name: string
  shortName: string
  gameId: string
}

export function PlayerDetailManager({
  player,
  orgs,
  tournaments,
}: {
  player: PlayerDetail
  orgs: OrgOption[]
  tournaments: TournamentOption[]
}) {
  const roles = player.game?.rolesSchema ?? ['Assaulter', 'IGL', 'Support']
  const sameGameTournaments = tournaments.filter(
    (t) => t.gameId === player.gameId
  )

  // 1. Switch Org state
  const [toOrgId, setToOrgId] = useState(player.currentOrgId ?? '')
  const [switchRole, setSwitchRole] = useState(player.role)
  const [tenureType, setTenureType] = useState<'permanent' | 'loan' | 'stand_in' | 'trial'>('permanent')
  const [credibility, setCredibility] = useState<'official' | 'confirmed' | 'rumor'>('official')
  const [switchSourceUrl, setSwitchSourceUrl] = useState('')
  const [switchSummary, setSwitchSummary] = useState('')
  const [switchMsg, setSwitchMsg] = useState<string | null>(null)

  // 2. Manual Past Stint state
  const [pastOrgName, setPastOrgName] = useState('')
  const [pastRole, setPastRole] = useState(player.role)
  const [joinedAt, setJoinedAt] = useState('')
  const [leftAt, setLeftAt] = useState('')
  const [pastSourceUrl, setPastSourceUrl] = useState('')
  const [pastMsg, setPastMsg] = useState<string | null>(null)

  // 3. Add Tournament Stat state
  const [statTournamentId, setStatTournamentId] = useState(
    sameGameTournaments[0]?.id ?? tournaments[0]?.id ?? ''
  )
  const [statMatches, setStatMatches] = useState(12)
  const [statElims, setStatElims] = useState(0)
  const [statPlacement, setStatPlacement] = useState<string>('')
  const [statSourceUrl, setStatSourceUrl] = useState('')
  const [statMsg, setStatMsg] = useState<string | null>(null)

  // 4. Direct Baseline & Justification state
  const [statsMode, setStatsMode] = useState<'hybrid' | 'tracked_only' | 'manual_override'>(
    (player.statsMode as 'hybrid' | 'tracked_only' | 'manual_override') ?? 'hybrid'
  )
  const [baselineElims, setBaselineElims] = useState(player.baselineElims)
  const [baselineMatches, setBaselineMatches] = useState(player.baselineMatches)
  const [statsSourceNote, setStatsSourceNote] = useState(
    player.statsSourceNote ?? ''
  )
  const [statsSourceUrlsText, setStatsSourceUrlsText] = useState(
    (player.statsSourceUrls ?? []).join(', ')
  )
  const [baselineMsg, setBaselineMsg] = useState<string | null>(null)

  // 5. Profile & Gear Config state
  const [editIgn, setEditIgn] = useState(player.ign)
  const [editRealName, setEditRealName] = useState(player.realName ?? '')
  const [editNationality, setEditNationality] = useState(player.nationality)
  const [editDob, setEditDob] = useState(player.dateOfBirth ?? '')
  const [editPhotoUrl, setEditPhotoUrl] = useState(player.photoUrl ?? '')
  const [editSocials, setEditSocials] = useState<SocialProfiles>(player.socials ?? {})
  const [editBio, setEditBio] = useState(player.bio ?? '')
  const [editDevice, setEditDevice] = useState(player.gearConfig?.device ?? '')
  const [editLayout, setEditLayout] = useState(player.gearConfig?.controlLayout ?? '')
  const [editGyro, setEditGyro] = useState(player.gearConfig?.gyroSensitivity ?? '')
  const [editSensCode, setEditSensCode] = useState(player.gearConfig?.sensitivityCode ?? '')
  const [editCrosshair, setEditCrosshair] = useState(player.gearConfig?.crosshairCode ?? '')
  const [editDpi, setEditDpi] = useState(player.gearConfig?.dpi ?? '')
  const [profileMsg, setProfileMsg] = useState<string | null>(null)

  async function onSaveProfileAndGear(e: React.FormEvent) {
    e.preventDefault()
    setProfileMsg(null)
    const urls = statsSourceUrlsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: player.id,
        gameId: player.gameId,
        currentOrgId: player.currentOrgId,
        currentTeamId: player.currentTeamId,
        ign: editIgn,
        realName: editRealName || null,
        nationality: editNationality,
        dateOfBirth: editDob || null,
        photoUrl: editPhotoUrl || null,
        socials: editSocials,
        bio: editBio || null,
        role: player.role,
        status: player.status,
        statsMode,
        baselineElims,
        baselineMatches,
        statsSourceNote: statsSourceNote || null,
        statsSourceUrls: urls,
        gearConfig: {
          device: editDevice || undefined,
          controlLayout: editLayout || undefined,
          gyroSensitivity: editGyro || undefined,
          sensitivityCode: editSensCode || undefined,
          crosshairCode: editCrosshair || undefined,
          dpi: editDpi || undefined,
        },
      }),
    })
    const data = (await res.json()) as { error?: string }
    setProfileMsg(res.ok ? 'Profile & gear settings updated!' : data.error ?? 'Error')
    if (res.ok) window.location.reload()
  }

  async function onSwitchOrg(e: React.FormEvent) {
    e.preventDefault()
    setSwitchMsg(null)
    const res = await fetch('/api/players/switch-org', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: player.id,
        toOrgId: toOrgId || null,
        role: switchRole,
        tenureType,
        credibility,
        summary: switchSummary,
        sourceUrl: switchSourceUrl,
        postToTransfers: true,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setSwitchMsg(res.ok ? 'Organization switched & history updated!' : data.error ?? 'Error')
    if (res.ok) window.location.reload()
  }

  async function onAddManualTenure(e: React.FormEvent) {
    e.preventDefault()
    setPastMsg(null)
    const res = await fetch('/api/players/tenure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: player.id,
        orgNameSnapshot: pastOrgName,
        role: pastRole,
        joinedAt,
        leftAt: leftAt || null,
        sourceUrl: pastSourceUrl,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setPastMsg(res.ok ? 'Historical stint added!' : data.error ?? 'Error')
    if (res.ok) window.location.reload()
  }

  async function onAddTournamentStat(e: React.FormEvent) {
    e.preventDefault()
    setStatMsg(null)
    const res = await fetch('/api/players/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: player.id,
        tournamentId: statTournamentId,
        matchesPlayed: statMatches,
        elims: statElims,
        teamPlacement: statPlacement ? Number(statPlacement) : null,
        sourceUrl: statSourceUrl,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setStatMsg(res.ok ? 'Tournament stat saved & total recalculated!' : data.error ?? 'Error')
    if (res.ok) window.location.reload()
  }

  async function onUpdateBaseline(e: React.FormEvent) {
    e.preventDefault()
    setBaselineMsg(null)
    const urls = statsSourceUrlsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const res = await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: player.id,
        gameId: player.gameId,
        currentOrgId: player.currentOrgId,
        currentTeamId: player.currentTeamId,
        ign: player.ign,
        realName: player.realName,
        nationality: player.nationality,
        role: player.role,
        status: player.status,
        statsMode,
        baselineElims,
        baselineMatches,
        statsSourceNote,
        statsSourceUrls: urls,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setBaselineMsg(res.ok ? 'Verified baseline & sources saved!' : data.error ?? 'Error')
    if (res.ok) window.location.reload()
  }

  const trackedTournamentElims = player.tournamentStats.reduce(
    (s, r) => s + r.elims,
    0
  )

  return (
    <div className="space-y-6">
      {/* Career Totals Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4">
          <p className="text-[11px] font-bold uppercase text-[#5C5575]">
            Total Career Finishes
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-[#1A1233]">
            {player.totalElims}
          </p>
        </div>
        <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4">
          <p className="text-[11px] font-bold uppercase text-[#5C5575]">
            Tracked Tournament Kills
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-[#6B2CD9]">
            {trackedTournamentElims}
          </p>
        </div>
        <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4">
          <p className="text-[11px] font-bold uppercase text-[#5C5575]">
            Verified Baseline Kills
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-[#231048]">
            {player.baselineElims}
          </p>
        </div>
        <div className="rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4">
          <p className="text-[11px] font-bold uppercase text-[#5C5575]">
            Current Org
          </p>
          <p className="mt-1 text-base font-bold text-[#1A1233]">
            {player.currentOrg?.name ?? 'Free Agent'}
          </p>
        </div>
      </div>

      {/* Switch Org + Manual Historical Tenure */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={onSwitchOrg}
          className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
        >
          <h2 className="text-sm font-bold text-[#1A1233]">
            Switch Organization (Auto-Tracks Career History)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={toOrgId}
              onChange={(e) => setToOrgId(e.target.value)}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="">Release to Free Agency</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} [{o.shortCode}]
                </option>
              ))}
            </select>
            <select
              value={switchRole}
              onChange={(e) => setSwitchRole(e.target.value)}
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={tenureType}
              onChange={(e) =>
                setTenureType(
                  e.target.value as 'permanent' | 'loan' | 'stand_in' | 'trial'
                )
              }
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="permanent">Permanent</option>
              <option value="loan">Loan</option>
              <option value="stand_in">Stand-in</option>
              <option value="trial">Trial</option>
            </select>
            <select
              value={credibility}
              onChange={(e) =>
                setCredibility(
                  e.target.value as 'official' | 'confirmed' | 'rumor'
                )
              }
              className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="official">Official Announcement</option>
              <option value="confirmed">Confirmed</option>
              <option value="rumor">Rumor (Feed Only)</option>
            </select>
          </div>
          <input
            value={switchSourceUrl}
            onChange={(e) => setSwitchSourceUrl(e.target.value)}
            placeholder="Proof URL (Required for Official/Confirmed)"
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            required
            value={switchSummary}
            onChange={(e) => setSwitchSummary(e.target.value)}
            placeholder="Transfer summary note"
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Execute Roster Move
          </button>
          {switchMsg && <p className="text-xs text-[#6B2CD9]">{switchMsg}</p>}
        </form>

        <div className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5">
          <h2 className="text-sm font-bold text-[#1A1233]">
            Career History ({player.tenures.length})
          </h2>
          <div className="max-h-44 space-y-2 overflow-y-auto text-xs">
            {player.tenures.map((tn) => (
              <div
                key={tn.id}
                className="flex items-center justify-between rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2"
              >
                <div>
                  <p className="font-bold text-[#1A1233]">
                    {tn.orgName} ({tn.role})
                  </p>
                  <p className="text-[11px] text-[#5C5575]">
                    {new Date(tn.joinedAt).toLocaleDateString('en-IN')} –{' '}
                    {tn.isCurrent
                      ? 'Present'
                      : tn.leftAt
                        ? new Date(tn.leftAt).toLocaleDateString('en-IN')
                        : 'Ended'}
                  </p>
                </div>
                {tn.sourceUrl && (
                  <a
                    href={tn.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#6B2CD9] underline"
                  >
                    Proof
                  </a>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={onAddManualTenure}
            className="space-y-2 border-t border-[#DCD6EC] pt-3"
          >
            <p className="text-xs font-bold text-[#6B2CD9]">
              + Add Past Organization Manually (Requires Proof)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Past Org Name (e.g. TSM Entity)"
                value={pastOrgName}
                onChange={(e) => setPastOrgName(e.target.value)}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
              <input
                required
                placeholder="Role"
                value={pastRole}
                onChange={(e) => setPastRole(e.target.value)}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
              <input
                required
                type="date"
                value={joinedAt}
                onChange={(e) => setJoinedAt(e.target.value)}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
              <input
                type="date"
                value={leftAt}
                onChange={(e) => setLeftAt(e.target.value)}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
            </div>
            <input
              required
              placeholder="Proof URL (https://...)"
              value={pastSourceUrl}
              onChange={(e) => setPastSourceUrl(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#6B2CD9] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              Add Historical Stint
            </button>
            {pastMsg && <p className="text-xs text-[#6B2CD9]">{pastMsg}</p>}
          </form>
        </div>
      </div>

      {/* Tournament Career Stats + Direct Finishes Baseline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5">
          <h2 className="text-sm font-bold text-[#1A1233]">
            Tournament Career Stats ({player.tournamentStats.length})
          </h2>
          <div className="max-h-48 space-y-2 overflow-y-auto text-xs">
            {player.tournamentStats.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2"
              >
                <div>
                  <p className="font-bold text-[#1A1233]">
                    {st.tournamentShortName} ({st.tournamentTier})
                  </p>
                  <p className="text-[11px] text-[#5C5575]">
                    {st.elims} kills in {st.matchesPlayed} matches
                    {st.teamPlacement ? ` · Placed #${st.teamPlacement}` : ''}
                  </p>
                </div>
                {st.sourceUrl && (
                  <a
                    href={st.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#6B2CD9] underline"
                  >
                    Proof
                  </a>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={onAddTournamentStat}
            className="space-y-2 border-t border-[#DCD6EC] pt-3"
          >
            <p className="text-xs font-bold text-[#6B2CD9]">
              + Log Kills &amp; Placement for a Tournament (Requires Proof)
            </p>
            <select
              value={statTournamentId}
              onChange={(e) => setStatTournamentId(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                type="number"
                min={1}
                placeholder="Matches"
                value={statMatches}
                onChange={(e) => setStatMatches(Number(e.target.value))}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
              <input
                required
                type="number"
                min={0}
                placeholder="Finishes"
                value={statElims}
                onChange={(e) => setStatElims(Number(e.target.value))}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
              <input
                type="number"
                min={1}
                placeholder="Team Rank #"
                value={statPlacement}
                onChange={(e) => setStatPlacement(e.target.value)}
                className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
              />
            </div>
            <input
              required
              placeholder="Proof URL (Broadcast / Liquipedia / Scoreboard)"
              value={statSourceUrl}
              onChange={(e) => setStatSourceUrl(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1A1233]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#6B2CD9] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              Add Tournament Stat
            </button>
            {statMsg && <p className="text-xs text-[#6B2CD9]">{statMsg}</p>}
          </form>
        </div>

        <form
          onSubmit={onUpdateBaseline}
          className="space-y-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
        >
          <h2 className="text-sm font-bold text-[#1A1233]">
            Direct Career Finishes &amp; Source Justification
          </h2>
          <p className="text-[11px] text-[#5C5575]">
            If full tournament logs aren&apos;t available, enter verified career
            baseline finishes here. Proof note &amp; URLs are mandatory.
          </p>
          <select
            value={statsMode}
            onChange={(e) =>
              setStatsMode(
                e.target.value as 'hybrid' | 'tracked_only' | 'manual_override'
              )
            }
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          >
            <option value="hybrid">
              Hybrid (Baseline + Tracked Tournaments)
            </option>
            <option value="tracked_only">Tracked Tournaments Only</option>
            <option value="manual_override">Direct Manual Total Only</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#6B2CD9]">
                Baseline Finishes
              </label>
              <input
                type="number"
                min={0}
                value={baselineElims}
                onChange={(e) => setBaselineElims(Number(e.target.value))}
                className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#6B2CD9]">
                Baseline Matches
              </label>
              <input
                type="number"
                min={0}
                value={baselineMatches}
                onChange={(e) => setBaselineMatches(Number(e.target.value))}
                className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
              />
            </div>
          </div>
          <textarea
            rows={2}
            value={statsSourceNote}
            onChange={(e) => setStatsSourceNote(e.target.value)}
            placeholder="Exact explanation of where these finishes came from..."
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            value={statsSourceUrlsText}
            onChange={(e) => setStatsSourceUrlsText(e.target.value)}
            placeholder="Proof URLs (comma-separated https://...)"
            className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Save Verified Baseline &amp; Recalculate
          </button>
          {baselineMsg && (
            <p className="text-xs text-[#6B2CD9]">{baselineMsg}</p>
          )}
        </form>
      </div>

      {/* Player Profile & Gear / Sensitivity Config Editor */}
      <form
        onSubmit={onSaveProfileAndGear}
        className="space-y-4 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-5"
      >
        <h2 className="text-sm font-bold text-[#1A1233]">
          Profile, Photo &amp; Gear / Sensitivity Setup
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            required
            placeholder="IGN"
            value={editIgn}
            onChange={(e) => setEditIgn(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Real Name"
            value={editRealName}
            onChange={(e) => setEditRealName(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Nationality"
            value={editNationality}
            onChange={(e) => setEditNationality(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Date of Birth (YYYY-MM-DD)"
            value={editDob}
            onChange={(e) => setEditDob(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <div className="sm:col-span-2">
            <ImageUploadField
              label="Player Profile Photo (R2)"
              value={editPhotoUrl}
              onChange={setEditPhotoUrl}
              folder="players"
            />
          </div>
        </div>

        <SocialLinksFields socials={editSocials} onChange={setEditSocials} />

        <textarea
          rows={2}
          placeholder="Player Bio"
          value={editBio}
          onChange={(e) => setEditBio(e.target.value)}
          className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            placeholder="Device (e.g. iPhone 16 Pro Max)"
            value={editDevice}
            onChange={(e) => setEditDevice(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Control Layout (e.g. 4-Finger Claw)"
            value={editLayout}
            onChange={(e) => setEditLayout(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Gyro Sensitivity"
            value={editGyro}
            onChange={(e) => setEditGyro(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Sensitivity Code"
            value={editSensCode}
            onChange={(e) => setEditSensCode(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="DPI / Mouse Sens"
            value={editDpi}
            onChange={(e) => setEditDpi(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
          <input
            placeholder="Crosshair Code"
            value={editCrosshair}
            onChange={(e) => setEditCrosshair(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
          >
            Save Profile &amp; Gear
          </button>
          {profileMsg && (
            <span className="text-xs text-[#6B2CD9]">{profileMsg}</span>
          )}
        </div>
      </form>
    </div>
  )
}
