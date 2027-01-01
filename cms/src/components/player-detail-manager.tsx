'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftRight,
  Building2,
  Cpu,
  ExternalLink,
  History,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Trophy,
} from 'lucide-react'
import type { GalleryImageItem, SocialProfiles, VideoEmbedItem } from '@esportstalks/backend'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
import { VideoCollectionField } from '@/components/video-upload-field'
import {
  SocialIconsRow,
  SocialLinksFields,
} from '@/components/social-links-fields'
import { formatIstShortDate } from '@/lib/date-format'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'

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
  galleryUrls?: GalleryImageItem[]
  videoUrls?: VideoEmbedItem[]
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
  currentOrg: {
    id: string
    name: string
    shortCode: string
    slug?: string
    logoUrl?: string | null
  } | null
  currentTeam?: {
    id: string
    name: string
    tag: string
    region: string
  } | null
  isVerified?: boolean
  createdByEmail?: string | null
  updatedByEmail?: string | null
  tenures: {
    id: string
    orgId?: string | null
    orgName: string
    orgShortCode?: string | null
    orgLogoUrl?: string | null
    orgSlug?: string | null
    teamName?: string | null
    teamTag?: string | null
    teamRegion?: string | null
    role: string
    tenureType: string
    rosterStatus?: string
    joinedAt: Date | string
    leftAt: Date | string | null
    isCurrent: boolean
    sourceUrl: string | null
    notes?: string | null
  }[]
  activeTenures?: {
    id: string
    orgId?: string | null
    orgName: string
    orgShortCode?: string | null
    orgLogoUrl?: string | null
    orgSlug?: string | null
    teamName?: string | null
    teamTag?: string | null
    teamRegion?: string | null
    role: string
    tenureType: string
    rosterStatus?: string
    joinedAt?: Date | string
    sourceUrl?: string | null
    notes?: string | null
  }[]
  tournamentStats: {
    id: string
    tournamentName: string
    tournamentShortName: string
    tournamentTier: string
    matchesPlayed: number
    elims: number
    assists: number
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
  canDelete = false,
}: {
  player: PlayerDetail
  orgs: OrgOption[]
  tournaments: TournamentOption[]
  canDelete?: boolean
}) {
  const router = useRouter()
  const rawGameRoles = (player.game?.rolesSchema ?? []).filter(Boolean)
  const roles = rawGameRoles.length > 0 ? rawGameRoles : ['Player']
  const defaultGameRole = roles.includes(player.role) ? player.role : roles[0]
  const sameGameTournaments = tournaments.filter(
    (t) => t.gameId === player.gameId
  )

  // Modals
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [switchModalOpen, setSwitchModalOpen] = useState(false)
  const [tenureModalOpen, setTenureModalOpen] = useState(false)
  const [statModalOpen, setStatModalOpen] = useState(false)
  const [baselineModalOpen, setBaselineModalOpen] = useState(false)

  // 1. Switch Org state
  const [toOrgId, setToOrgId] = useState(player.currentOrgId ?? '')
  const [switchRole, setSwitchRole] = useState(defaultGameRole)
  const [tenureType, setTenureType] = useState<
    'permanent' | 'loan' | 'stand_in' | 'trial'
  >('permanent')
  const [moveMode, setMoveMode] = useState<
    'replace' | 'loan_out' | 'benched_secondary' | 'return_to_parent'
  >('replace')
  const [credibility, setCredibility] = useState<
    'official' | 'confirmed' | 'rumor'
  >('official')
  const [switchSourceUrl, setSwitchSourceUrl] = useState('')
  const [switchSummary, setSwitchSummary] = useState('')
  const [switchMsg, setSwitchMsg] = useState<string | null>(null)

  // 2. Manual Past / Concurrent Stint state
  const [pastOrgId, setPastOrgId] = useState('')
  const [pastOrgName, setPastOrgName] = useState('')
  const [pastRole, setPastRole] = useState(defaultGameRole)
  const [pastTenureType, setPastTenureType] = useState<
    'permanent' | 'loan' | 'stand_in' | 'trial'
  >('permanent')
  const [pastRosterStatus, setPastRosterStatus] = useState<
    'active' | 'benched' | 'loaned_out'
  >('active')
  const [joinedAt, setJoinedAt] = useState('')
  const [leftAt, setLeftAt] = useState('')
  const [pastSourceUrl, setPastSourceUrl] = useState('')
  const [pastMsg, setPastMsg] = useState<string | null>(null)
  const [endingTenureId, setEndingTenureId] = useState<string | null>(null)
  const [deletingTenureId, setDeletingTenureId] = useState<string | null>(null)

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
  const [statsMode, setStatsMode] = useState<
    'hybrid' | 'tracked_only' | 'manual_override'
  >(
    (player.statsMode as 'hybrid' | 'tracked_only' | 'manual_override') ??
      'hybrid'
  )
  const [baselineElims, setBaselineElims] = useState(
    player.baselineElims ||
      (player.tournamentStats.length === 0 ? player.totalElims : 0)
  )
  const [baselineMatches, setBaselineMatches] = useState(
    player.baselineMatches ||
      (player.tournamentStats.length === 0 ? player.matchesPlayed : 0)
  )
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
  const [editRole, setEditRole] = useState(defaultGameRole)
  const [editStatus, setEditStatus] = useState(player.status)
  const [editNationality, setEditNationality] = useState(player.nationality)
  const [editDob, setEditDob] = useState(player.dateOfBirth ?? '')
  const [editPhotoUrl, setEditPhotoUrl] = useState(player.photoUrl ?? '')
  const [editGalleryUrls, setEditGalleryUrls] = useState<GalleryImageItem[]>(
    player.galleryUrls ?? []
  )
  const [editVideoUrls, setEditVideoUrls] = useState<VideoEmbedItem[]>(
    player.videoUrls ?? []
  )
  const [editSocials, setEditSocials] = useState<SocialProfiles>(
    player.socials ?? {}
  )
  const [editBio, setEditBio] = useState(player.bio ?? '')
  const [editDevice, setEditDevice] = useState(player.gearConfig?.device ?? '')
  const [editLayout, setEditLayout] = useState(
    player.gearConfig?.controlLayout ?? ''
  )
  const [editGyro, setEditGyro] = useState(
    player.gearConfig?.gyroSensitivity ?? ''
  )
  const [editSensCode, setEditSensCode] = useState(
    player.gearConfig?.sensitivityCode ?? ''
  )
  const [editCrosshair, setEditCrosshair] = useState(
    player.gearConfig?.crosshairCode ?? ''
  )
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
        galleryUrls: editGalleryUrls,
        videoUrls: editVideoUrls,
        socials: editSocials,
        bio: editBio || null,
        role: editRole,
        status: editStatus,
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
    const data = (await res.json()) as {
      error?: string
      queued?: boolean
      message?: string
    }
    if (!res.ok) {
      setProfileMsg(data.error ?? 'Error')
      return
    }
    if (data.queued) {
      setProfileMsg(
        data.message ?? 'Profile changes submitted to Review Queue for Lead Approval!'
      )
      return
    }
    setProfileMsg('Profile & gear settings updated!')
    window.location.reload()
  }

  async function onSwitchOrg(e: React.FormEvent) {
    e.preventDefault()
    setSwitchMsg(null)
    const res = await fetch('/api/players/switch-org', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: player.id,
        toOrgId: moveMode === 'return_to_parent' ? null : toOrgId || null,
        role: switchRole,
        tenureType,
        moveMode,
        credibility,
        summary: switchSummary,
        sourceUrl: switchSourceUrl,
        postToTransfers: true,
      }),
    })
    const data = (await res.json()) as {
      error?: string
      queued?: boolean
      message?: string
    }
    if (!res.ok) {
      setSwitchMsg(data.error ?? 'Error')
      return
    }
    if (data.queued) {
      setSwitchMsg(
        data.message ?? 'Organization switch submitted to Review Queue for Lead Approval!'
      )
      return
    }
    setSwitchMsg('Organization & contract history updated!')
    window.location.reload()
  }

  async function onAddManualTenure(e: React.FormEvent) {
    e.preventDefault()
    setPastMsg(null)
    const res = await fetch('/api/players/tenure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: player.id,
        orgId: pastOrgId || null,
        orgNameSnapshot: pastOrgName,
        role: pastRole,
        tenureType: pastTenureType,
        rosterStatus: leftAt ? 'active' : pastRosterStatus,
        joinedAt,
        leftAt: leftAt || null,
        sourceUrl: pastSourceUrl,
      }),
    })
    const data = (await res.json()) as { error?: string }
    setPastMsg(res.ok ? 'Tenure stint added!' : data.error ?? 'Error')
    if (res.ok) window.location.reload()
  }

  async function onEndActiveTenure(tenureId: string, orgName: string) {
    if (!confirm(`End active stint with ${orgName}? Any parent contract (e.g. loaned out / benched) will automatically return to Active.`)) {
      return
    }
    setEndingTenureId(tenureId)
    try {
      const res = await fetch('/api/players/tenure/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: player.id,
          tenureId,
          summary: `Concluded stint with ${orgName}`,
          postToTransfers: true,
        }),
      })
      if (res.ok) window.location.reload()
    } finally {
      setEndingTenureId(null)
    }
  }

  async function onDeleteTenure(tenureId: string, orgName: string) {
    if (
      !confirm(
        `Request deletion of "${orgName}" from ${player.ign}'s career history? Super Admins delete immediately; Game Editors & Contributors send it to the Delete Requests queue.`
      )
    ) {
      return
    }
    setDeletingTenureId(tenureId)
    try {
      const res = await fetch(
        `/api/players/tenure/${encodeURIComponent(tenureId)}?playerId=${encodeURIComponent(player.id)}`,
        { method: 'DELETE' }
      )
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        if (data.queued) {
          alert(
            'Delete request submitted to the Delete Requests queue for Super Admin approval.'
          )
        } else {
          window.location.reload()
        }
      } else {
        alert(data.error || 'Failed to delete career history entry.')
      }
    } finally {
      setDeletingTenureId(null)
    }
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
    setStatMsg(
      res.ok ? 'Tournament stat saved & total recalculated!' : data.error ?? 'Error'
    )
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
    const data = (await res.json()) as {
      error?: string
      queued?: boolean
      message?: string
    }
    if (!res.ok) {
      setBaselineMsg(data.error ?? 'Error')
      return
    }
    if (data.queued) {
      setBaselineMsg(
        data.message ?? 'Baseline stats update submitted to Review Queue for Lead Approval!'
      )
      return
    }
    setBaselineMsg('Verified baseline & sources saved!')
    window.location.reload()
  }

  const trackedTournamentElims = player.tournamentStats.reduce(
    (s, r) => s + r.elims,
    0
  )

  const gearEntries = Object.entries(player.gearConfig ?? {}).filter(
    ([, v]) => Boolean(v)
  )

  return (
    <div className="space-y-6">
      {/* Player Header Card */}
      <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {player.photoUrl ? (
              <img
                src={player.photoUrl}
                alt={player.ign}
                className="h-16 w-16 shrink-0 rounded-xl border border-[#24242F] bg-[#0A0A0F] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#24242F] bg-[#16161F] font-display text-lg font-extrabold text-[#C4B5FD]">
                {player.ign.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold text-[#F4F1FA]">
                  {player.ign}
                </h2>
                <span className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  {player.role}
                </span>
                <span className="rounded bg-[#16161F] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                  {player.game?.name ?? 'Game'}
                </span>
                <span className="rounded-full bg-[#123828] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6EE7B7]">
                  {player.status.replace(/_/g, ' ')}
                </span>
                {player.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#123828] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6EE7B7]">
                    <Lock className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9A96A8]">
                <span>Real Name: <strong className="text-[#E9E4F5]">{player.realName || '—'}</strong></span>
                <span>·</span>
                <span>Country: <strong className="text-[#E9E4F5]">{player.nationality}</strong></span>
                {player.dateOfBirth && (
                  <>
                    <span>·</span>
                    <span>Born: <strong className="text-[#E9E4F5]">{player.dateOfBirth}</strong></span>
                  </>
                )}
                <span>·</span>
                <span>Stats Mode: <strong className="uppercase text-[#C4B5FD]">{player.statsMode.replace(/_/g, ' ')}</strong></span>
                {(player.galleryUrls?.length ?? 0) > 0 && (
                  <>
                    <span>·</span>
                    <span>Gallery: <strong className="text-[#E9E4F5]">{player.galleryUrls?.length} photos</strong></span>
                  </>
                )}
                {(player.updatedByEmail || player.createdByEmail) && (
                  <>
                    <span>·</span>
                    <span>Updated by <strong className="font-mono text-[#C4B5FD]">{player.updatedByEmail || player.createdByEmail}</strong></span>
                  </>
                )}
              </div>

              {player.bio && (
                <p className="max-w-2xl text-xs leading-relaxed text-[#C9C1E0]">
                  {player.bio}
                </p>
              )}

              <div className="pt-1">
                <SocialIconsRow socials={player.socials} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setProfileMsg(null)
                setProfileModalOpen(true)
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3.5 text-xs font-bold text-white transition hover:bg-[#5A22BD]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Profile &amp; Gear</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSwitchMsg(null)
                setSwitchModalOpen(true)
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#24242F] bg-[#16161F] px-3.5 text-xs font-bold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>Switch Org</span>
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (
                    !confirm(
                      `Permanently delete player "${player.ign}"? This cannot be undone.`
                    )
                  )
                    return
                  const res = await fetch(
                    `/api/players?id=${encodeURIComponent(player.id)}`,
                    { method: 'DELETE' }
                  )
                  if (res.ok) {
                    router.push('/players')
                    router.refresh()
                  } else {
                    const data = (await res
                      .json()
                      .catch(() => ({}))) as { error?: string }
                    alert(data.error ?? 'Failed to delete player')
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3.5 text-xs font-bold text-[#FCA5A5] hover:bg-[#5B1A29]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Contracts & Organization Affiliation Strip */}
        <div className="mt-5 space-y-2.5 border-t border-[#24242F] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
              <Building2 className="h-3.5 w-3.5" />
              <span>
                Active Organization &amp; Contract Status (
                {player.activeTenures && player.activeTenures.length > 0
                  ? `${player.activeTenures.length} Active`
                  : player.currentOrg
                    ? '1 Active'
                    : 'Free Agent'}
                )
              </span>
            </p>
            {(player.activeTenures?.length ?? 0) === 1 && (
              <button
                type="button"
                onClick={() => {
                  setSwitchMsg(null)
                  setMoveMode('loan_out')
                  setTenureType('loan')
                  setSwitchModalOpen(true)
                }}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#2E2E3D] bg-[#16161F] px-2.5 text-[11px] font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
              >
                <Plus className="h-3 w-3" />
                <span>Send on Loan / Bench Dual-Org</span>
              </button>
            )}
          </div>

          {player.activeTenures && player.activeTenures.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {player.activeTenures.map((tn) => (
                <div
                  key={tn.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#24242F] bg-[#0A0A0F] p-3.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {tn.orgLogoUrl ? (
                      <img
                        src={tn.orgLogoUrl}
                        alt={tn.orgName}
                        className="h-10 w-10 shrink-0 rounded-lg border border-[#24242F] bg-[#0F0F15] object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#24242F] bg-[#16161F] font-mono text-xs font-bold text-[#C4B5FD]">
                        {(tn.orgShortCode || tn.orgName).slice(0, 3).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {tn.orgSlug ? (
                          <Link
                            href={`/orgs/${tn.orgSlug}`}
                            className="truncate font-display text-sm font-bold text-[#F4F1FA] hover:text-[#D8B4FE] hover:underline"
                          >
                            {tn.orgName}
                            {tn.orgShortCode ? ` [${tn.orgShortCode}]` : ''}
                          </Link>
                        ) : (
                          <span className="truncate font-display text-sm font-bold text-[#F4F1FA]">
                            {tn.orgName}
                            {tn.orgShortCode ? ` [${tn.orgShortCode}]` : ''}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            tn.rosterStatus === 'loaned_out'
                              ? 'bg-[#422006] text-[#FDE68A]'
                              : tn.rosterStatus === 'benched'
                                ? 'bg-[#2A2146] text-[#C4B5FD]'
                                : tn.tenureType === 'loan' || tn.tenureType === 'stand_in'
                                  ? 'bg-[#123828] text-[#6EE7B7]'
                                  : 'bg-[#6B2CD9]/30 text-[#E9D5FF]'
                          }`}
                        >
                          {tn.rosterStatus === 'loaned_out'
                            ? 'Loaned Out (Parent Contract)'
                            : tn.rosterStatus === 'benched'
                              ? 'Benched (Reserve)'
                              : tn.tenureType === 'loan'
                                ? 'Active · On Loan'
                                : tn.tenureType === 'stand_in'
                                  ? 'Active · Stand-In'
                                  : `Active · ${tn.tenureType}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9A96A8]">
                        Role: <strong className="text-[#E9E4F5]">{tn.role}</strong>
                        {tn.teamName && ` · Roster: ${tn.teamName}`}
                        {tn.teamRegion && ` (${tn.teamRegion})`}
                        {tn.joinedAt &&
                          ` · Since ${formatIstShortDate(tn.joinedAt)}`}
                      </p>
                      {tn.notes && (
                        <p className="line-clamp-1 text-[11px] text-[#C9C1E0]">
                          Note: {tn.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  {tn.sourceUrl && (
                    <a
                      href={tn.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#24242F] bg-[#0F0F15] px-2 py-1 text-[10px] font-semibold text-[#C4B5FD] hover:text-white"
                    >
                      Proof <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#24242F] bg-[#0A0A0F] px-4 py-3 text-xs text-[#9A96A8]">
              {player.currentOrg ? (
                <span>
                  Contracted with <strong className="text-white">{player.currentOrg.name} [{player.currentOrg.shortCode}]</strong>
                  {player.currentTeam ? ` · Roster: ${player.currentTeam.name} (${player.currentTeam.region})` : ''}
                </span>
              ) : (
                <span>Currently a <strong className="text-white">Free Agent</strong> with no active organization contract. Click <strong className="text-[#C4B5FD]">Switch Org</strong> above to assign an org.</span>
              )}
            </div>
          )}
        </div>

        {/* Career Totals KPI Strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#24242F] pt-4 sm:grid-cols-4">
          <div className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase text-[#9A96A8]">
                Total Career Finishes
              </p>
              <button
                type="button"
                onClick={() => {
                  setBaselineMsg(null)
                  setBaselineModalOpen(true)
                }}
                className="text-[10px] font-semibold text-[#C4B5FD] hover:text-white"
              >
                Edit
              </button>
            </div>
            <p className="mt-1 font-mono text-2xl font-black text-[#F4F1FA]">
              {player.totalElims.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3.5">
            <p className="text-[11px] font-bold uppercase text-[#9A96A8]">
              Tracked Tournament Kills
            </p>
            <p className="mt-1 font-mono text-2xl font-black text-[#C4B5FD]">
              {trackedTournamentElims.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase text-[#9A96A8]">
                Verified Baseline Kills
              </p>
              <button
                type="button"
                onClick={() => {
                  setBaselineMsg(null)
                  setBaselineModalOpen(true)
                }}
                className="text-[10px] font-semibold text-[#C4B5FD] hover:text-white"
              >
                Edit
              </button>
            </div>
            <p className="mt-1 font-mono text-2xl font-black text-[#E9E4F5]">
              {player.baselineElims.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase text-[#9A96A8]">
                Matches Played
              </p>
              <button
                type="button"
                onClick={() => {
                  setBaselineMsg(null)
                  setBaselineModalOpen(true)
                }}
                className="text-[10px] font-semibold text-[#C4B5FD] hover:text-white"
              >
                Edit
              </button>
            </div>
            <p className="mt-1 font-mono text-2xl font-black text-[#F4F1FA]">
              {player.matchesPlayed.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Career History + Tournament Stats */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Career History Card */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24242F] pb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#C4B5FD]" />
                <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
                  Career History ({player.tenures.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPastMsg(null)
                  setTenureModalOpen(true)
                }}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-[11px] font-bold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
              >
                <Plus className="h-3 w-3" />
                <span>Add Past Stint</span>
              </button>
            </div>

            {player.tenures.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#24242F] bg-[#0A0A0F] p-6 text-center text-xs text-[#9A96A8]">
                No organization tenures recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {player.tenures.map((tn) => {
                  const startDate = new Date(tn.joinedAt)
                  const endDate =
                    tn.isCurrent || !tn.leftAt ? new Date() : new Date(tn.leftAt)
                  const days = Math.max(
                    0,
                    Math.round((endDate.getTime() - startDate.getTime()) / 86400000)
                  )
                  const durationLabel =
                    days >= 365
                      ? `${Math.floor(days / 365)}y ${Math.floor((days % 365) / 30)}m`
                      : days >= 30
                        ? `${Math.floor(days / 30)} mo`
                        : `${days}d`
                  return (
                    <div
                      key={tn.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3.5 py-3"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        {tn.orgLogoUrl ? (
                          <img
                            src={tn.orgLogoUrl}
                            alt={tn.orgName}
                            className="mt-0.5 h-8 w-8 shrink-0 rounded-md border border-[#24242F] bg-[#0F0F15] object-cover"
                          />
                        ) : (
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#24242F] bg-[#16161F] font-mono text-[10px] font-bold text-[#C4B5FD]">
                            {(tn.orgShortCode || tn.orgName).slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {tn.orgSlug ? (
                              <Link
                                href={`/orgs/${tn.orgSlug}`}
                                className="font-bold text-[#F4F1FA] hover:text-[#D8B4FE] hover:underline"
                              >
                                {tn.orgName}
                                {tn.orgShortCode ? ` [${tn.orgShortCode}]` : ''}
                              </Link>
                            ) : (
                              <p className="font-bold text-[#F4F1FA]">
                                {tn.orgName}
                                {tn.orgShortCode ? ` [${tn.orgShortCode}]` : ''}
                              </p>
                            )}
                            <span className="rounded bg-[#16161F] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#C4B5FD]">
                              {tn.role} · {tn.tenureType}
                            </span>
                            {tn.isCurrent ? (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  tn.rosterStatus === 'loaned_out'
                                    ? 'bg-[#422006] text-[#FDE68A]'
                                    : tn.rosterStatus === 'benched'
                                      ? 'bg-[#2A2146] text-[#C4B5FD]'
                                      : 'bg-[#123828] text-[#6EE7B7]'
                                }`}
                              >
                                {tn.rosterStatus === 'loaned_out'
                                  ? 'Loaned Out (Parent)'
                                  : tn.rosterStatus === 'benched'
                                    ? 'Benched'
                                    : 'Active'}
                              </span>
                            ) : (
                              <span className="rounded-full border border-[#24242F] bg-[#0F0F15] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#9A96A8]">
                                Former
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#9A96A8]">
                            {formatIstShortDate(startDate)}{' '}
                            –{' '}
                            {tn.isCurrent
                              ? 'Present'
                              : tn.leftAt
                                ? formatIstShortDate(tn.leftAt)
                                : 'Ended'}{' '}
                            · <span className="font-mono text-[#C4B5FD]">{durationLabel}</span>
                            {tn.teamName && ` · ${tn.teamName}${tn.teamRegion ? ` (${tn.teamRegion})` : ''}`}
                          </p>
                          {tn.notes && (
                            <p className="mt-1 text-[11px] text-[#C9C1E0]">
                              {tn.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {tn.isCurrent && (
                          <button
                            type="button"
                            disabled={endingTenureId === tn.id}
                            onClick={() => onEndActiveTenure(tn.id, tn.orgName)}
                            className="rounded-md border border-[#5C1D2B] bg-[#3A121B] px-2 py-1 text-[10px] font-bold text-[#FCA5A5] hover:bg-[#5B1A29] disabled:opacity-50"
                          >
                            {endingTenureId === tn.id ? '...' : 'End Stint'}
                          </button>
                        )}
                        {tn.sourceUrl && (
                          <a
                            href={tn.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#C4B5FD] hover:underline"
                          >
                            Proof <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={deletingTenureId === tn.id}
                          onClick={() => onDeleteTenure(tn.id, tn.orgName)}
                          title="Delete erroneous career history entry"
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          {deletingTenureId === tn.id ? '...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Tournament Career Stats Card */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24242F] pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#C4B5FD]" />
                <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
                  Tournament Stats &amp; Baseline ({player.tournamentStats.length})
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStatMsg(null)
                    setStatModalOpen(true)
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 text-[11px] font-bold text-white hover:bg-[#5A22BD]"
                >
                  <Plus className="h-3 w-3" />
                  <span>Log Stat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBaselineMsg(null)
                    setBaselineModalOpen(true)
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-[11px] font-bold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>Baseline</span>
                </button>
              </div>
            </div>

            {player.tournamentStats.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#24242F] bg-[#0A0A0F] p-6 text-center text-xs text-[#9A96A8]">
                No per-tournament stats logged yet. Click{' '}
                <strong>+ Log Stat</strong> or <strong>Baseline</strong> above.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {player.tournamentStats.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-bold text-[#F4F1FA]">
                        {st.tournamentShortName}{' '}
                        <span className="text-[11px] font-normal text-[#9A96A8]">
                          ({st.tournamentTier})
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9A96A8]">
                        {st.elims} kills in {st.matchesPlayed} matches
                        {st.teamPlacement ? ` · Placed #${st.teamPlacement}` : ''}
                      </p>
                    </div>
                    {st.sourceUrl && (
                      <a
                        href={st.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#C4B5FD] hover:underline"
                      >
                        Proof <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {(player.baselineElims > 0 || player.statsSourceNote) && (
              <div className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3 text-xs">
                <p className="font-semibold text-[#C4B5FD]">
                  Baseline Mode: {player.statsMode.replace('_', ' ')} ·{' '}
                  {player.baselineElims} kills / {player.baselineMatches} matches
                </p>
                {player.statsSourceNote && (
                  <p className="mt-1 text-[11px] text-[#9A96A8]">
                    {player.statsSourceNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gear & Sensitivity Overview Card */}
      <div className="rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24242F] pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#C4B5FD]" />
            <h3 className="font-display text-sm font-bold text-[#F4F1FA]">
              Device, Gear &amp; Sensitivity Settings
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setProfileMsg(null)
              setProfileModalOpen(true)
            }}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 text-[11px] font-bold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
          >
            <Pencil className="h-3 w-3" />
            <span>Edit Gear</span>
          </button>
        </div>

        {gearEntries.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-[#24242F] bg-[#0A0A0F] p-6 text-center text-xs text-[#9A96A8]">
            No device or sensitivity settings configured yet.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gearEntries.map(([key, val]) => (
              <div
                key={key}
                className="rounded-lg border border-[#24242F] bg-[#0A0A0F] p-3.5"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A96A8]">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#F4F1FA]">
                  {String(val)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal 1: Edit Profile, Photo & Gear */}
      <ModalDialog
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title={`Edit ${player.ign} Profile & Gear`}
        subtitle="Update player photo, bio, socials, device, and sensitivity settings."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="player-profile-gear-form"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Save Profile &amp; Gear
            </button>
          </>
        }
      >
        <form
          id="player-profile-gear-form"
          onSubmit={onSaveProfileAndGear}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                IGN
              </label>
              <input
                required
                value={editIgn}
                onChange={(e) => setEditIgn(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Real Name
              </label>
              <input
                value={editRealName}
                onChange={(e) => setEditRealName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                In-Game Role ({player.game?.name ?? 'Game'})
              </label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {!roles.includes(player.role) && player.role && (
                <p className="mt-1 text-[11px] text-[#FDE68A]">
                  Current saved role &ldquo;{player.role}&rdquo; is not in {player.game?.name ?? 'this game'}&apos;s role schema. Saving updates it to the selected role.
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Player Status
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="active">Active</option>
                <option value="benched">Benched</option>
                <option value="loaned">Loaned</option>
                <option value="free_agent">Free Agent</option>
                <option value="retired">Retired</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Nationality
              </label>
              <input
                value={editNationality}
                onChange={(e) => setEditNationality(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Date of Birth (YYYY-MM-DD)
              </label>
              <input
                value={editDob}
                onChange={(e) => setEditDob(e.target.value)}
                placeholder="YYYY-MM-DD"
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <ImageUploadField
            label="Player Profile Photo (R2)"
            value={editPhotoUrl}
            onChange={setEditPhotoUrl}
            folder="players"
          />

          <GalleryUploadField
            label="Player Photo Gallery"
            value={editGalleryUrls}
            onChange={setEditGalleryUrls}
            folder="players"
          />

          <VideoCollectionField
            label="Player Highlight Videos & Fragmovies"
            value={editVideoUrls}
            onChange={setEditVideoUrls}
            folder="player-videos"
            hint="Upload MP4/WebM clips or paste YouTube / Kick links displayed on the player's public profile."
          />

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
              Player Bio
            </label>
            <textarea
              rows={3}
              placeholder="Player career background and highlights..."
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-sm text-[#F4F1FA]"
            />
          </div>

          <SocialLinksFields socials={editSocials} onChange={setEditSocials} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              placeholder="Device (e.g. iPhone 16 Pro Max)"
              value={editDevice}
              onChange={(e) => setEditDevice(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Control Layout"
              value={editLayout}
              onChange={(e) => setEditLayout(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Gyro Sensitivity"
              value={editGyro}
              onChange={(e) => setEditGyro(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Sensitivity Code"
              value={editSensCode}
              onChange={(e) => setEditSensCode(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="DPI / Mouse Sens"
              value={editDpi}
              onChange={(e) => setEditDpi(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
            <input
              placeholder="Crosshair Code"
              value={editCrosshair}
              onChange={(e) => setEditCrosshair(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs text-[#F4F1FA]"
            />
          </div>

          {profileMsg && (
            <p className="text-xs font-semibold text-[#C4B5FD]">{profileMsg}</p>
          )}
        </form>
      </ModalDialog>

      {/* Modal 2: Switch Organization */}
      <ModalDialog
        open={switchModalOpen}
        onClose={() => setSwitchModalOpen(false)}
        title={`Switch Organization for ${player.ign}`}
        subtitle="Moves the current organization into career history and logs a transfer."
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSwitchModalOpen(false)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="switch-org-form"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Execute Roster Move
            </button>
          </>
        }
      >
        <form id="switch-org-form" onSubmit={onSwitchOrg} className="space-y-4">
          <div className="rounded-xl border border-[#24242F] bg-[#171228] p-3">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#C4B5FD]">
              Move Mode (Dual-Org Loan / Bench Supported)
            </label>
            <select
              value={moveMode}
              onChange={(e) => {
                const nextMode = e.target.value as
                  | 'replace'
                  | 'loan_out'
                  | 'benched_secondary'
                  | 'return_to_parent'
                setMoveMode(nextMode)
                if (nextMode === 'loan_out' && tenureType !== 'loan' && tenureType !== 'stand_in') {
                  setTenureType('loan')
                }
              }}
              className="h-10 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-xs font-semibold text-[#F4F1FA]"
            >
              <option value="replace">Standard Transfer (Closes Previous Org)</option>
              <option value="loan_out">
                Loan / Stand-In Out (Keep Parent Org Contracted as Loaned Out)
              </option>
              <option value="benched_secondary">
                MLBB Bench Dual-Org (Bench on Current Org + Active on New Org)
              </option>
              <option value="return_to_parent">
                End Loan &amp; Return to Parent Contracted Org
              </option>
            </select>
            <p className="mt-1.5 text-[11px] text-[#9A96A8]">
              A player can only belong to 2 organizations simultaneously if one is Loan / Stand-In or Benched. Two concurrent Active Permanent teams are blocked.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Destination Organization
              </label>
              <SearchableSelect
                value={toOrgId}
                disabled={moveMode === 'return_to_parent'}
                onChange={setToOrgId}
                ariaLabel="Destination organization"
                searchPlaceholder="Search org name or tag..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={[
                  { value: '', label: 'Release to Free Agency' },
                  ...orgs.map((o) => ({
                    value: o.id,
                    label: o.name,
                    subtitle: o.shortCode,
                    keywords: `${o.name} ${o.shortCode}`,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Role
              </label>
              <select
                value={switchRole}
                onChange={(e) => setSwitchRole(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Tenure Type
              </label>
              <select
                value={tenureType}
                onChange={(e) => {
                  const nextType = e.target.value as
                    | 'permanent'
                    | 'loan'
                    | 'stand_in'
                    | 'trial'
                  setTenureType(nextType)
                  if (
                    (nextType === 'loan' || nextType === 'stand_in') &&
                    moveMode === 'replace' &&
                    ((player.activeTenures?.length ?? 0) > 0 || player.currentOrg)
                  ) {
                    setMoveMode('loan_out')
                  }
                }}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="permanent">Permanent</option>
                <option value="loan">Loan</option>
                <option value="stand_in">Stand-in</option>
                <option value="trial">Trial</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#9A96A8]">
                Credibility
              </label>
              <select
                value={credibility}
                onChange={(e) =>
                  setCredibility(
                    e.target.value as 'official' | 'confirmed' | 'rumor'
                  )
                }
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="official">Official Announcement</option>
                <option value="confirmed">Confirmed</option>
                <option value="rumor">Rumor (Feed Only)</option>
              </select>
            </div>
          </div>

          <input
            value={switchSourceUrl}
            onChange={(e) => setSwitchSourceUrl(e.target.value)}
            placeholder="Proof URL (Required for Official/Confirmed)"
            className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
          />
          <input
            required
            value={switchSummary}
            onChange={(e) => setSwitchSummary(e.target.value)}
            placeholder="Transfer summary note"
            className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
          />
          {switchMsg && (
            <p className="text-xs font-semibold text-[#C4B5FD]">{switchMsg}</p>
          )}
        </form>
      </ModalDialog>

      {/* Modal 3: Add Past Organization Manually */}
      <ModalDialog
        open={tenureModalOpen}
        onClose={() => setTenureModalOpen(false)}
        title={`Add Past Organization for ${player.ign}`}
        subtitle="Record a historical team tenure with proof link."
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTenureModalOpen(false)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-past-tenure-form"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Add Historical Stint
            </button>
          </>
        }
      >
        <form
          id="add-past-tenure-form"
          onSubmit={onAddManualTenure}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Link Existing Org (optional)
              </label>
              <SearchableSelect
                value={pastOrgId}
                onChange={(oid) => {
                  setPastOrgId(oid)
                  const match = orgs.find((o) => o.id === oid)
                  if (match) setPastOrgName(match.name)
                }}
                ariaLabel="Link existing organization"
                searchPlaceholder="Search org name or tag..."
                className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
                options={[
                  { value: '', label: 'Custom / Former Org Name' },
                  ...orgs.map((o) => ({
                    value: o.id,
                    label: o.name,
                    subtitle: o.shortCode,
                    keywords: `${o.name} ${o.shortCode}`,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Organization Name
              </label>
              <input
                required
                placeholder="Org Name (e.g. ONIC or TSM Entity)"
                value={pastOrgName}
                onChange={(e) => setPastOrgName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <select
              required
              value={pastRole}
              onChange={(e) => setPastRole(e.target.value)}
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={pastTenureType}
              onChange={(e) =>
                setPastTenureType(
                  e.target.value as 'permanent' | 'loan' | 'stand_in' | 'trial'
                )
              }
              className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
            >
              <option value="permanent">Permanent</option>
              <option value="loan">Loan</option>
              <option value="stand_in">Stand-in</option>
              <option value="trial">Trial</option>
            </select>
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Joined Date
              </label>
              <input
                required
                type="date"
                value={joinedAt}
                onChange={(e) => setJoinedAt(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Left Date (leave blank if current)
              </label>
              <input
                type="date"
                value={leftAt}
                onChange={(e) => setLeftAt(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>
          {!leftAt && (
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Current Contract Status (required for Dual-Org)
              </label>
              <select
                value={pastRosterStatus}
                onChange={(e) =>
                  setPastRosterStatus(
                    e.target.value as 'active' | 'benched' | 'loaned_out'
                  )
                }
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="active">Active Playing Roster</option>
                <option value="loaned_out">Loaned Out (Parent Contract Holder)</option>
                <option value="benched">Benched (Reserve)</option>
              </select>
            </div>
          )}
          <input
            required
            placeholder="Proof URL (https://...)"
            value={pastSourceUrl}
            onChange={(e) => setPastSourceUrl(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
          />
          {pastMsg && (
            <p className="text-xs font-semibold text-[#C4B5FD]">{pastMsg}</p>
          )}
        </form>
      </ModalDialog>

      {/* Modal 4: Log Tournament Stat */}
      <ModalDialog
        open={statModalOpen}
        onClose={() => setStatModalOpen(false)}
        title={`Log Tournament Stat for ${player.ign}`}
        subtitle="Record kills, matches, and placement for a tournament."
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStatModalOpen(false)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-tournament-stat-form"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Save Tournament Stat
            </button>
          </>
        }
      >
        <form
          id="add-tournament-stat-form"
          onSubmit={onAddTournamentStat}
          className="space-y-4"
        >
          <SearchableSelect
            value={statTournamentId}
            onChange={setStatTournamentId}
            ariaLabel="Select tournament"
            searchPlaceholder="Search tournament..."
            className="h-11 rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
            options={tournaments.map((t) => ({
              value: t.id,
              label: t.name,
            }))}
          />
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Matches
              </label>
              <input
                required
                type="number"
                min={1}
                value={statMatches}
                onChange={(e) => setStatMatches(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Finishes
              </label>
              <input
                required
                type="number"
                min={0}
                value={statElims}
                onChange={(e) => setStatElims(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9A96A8]">
                Rank #
              </label>
              <input
                type="number"
                min={1}
                placeholder="#"
                value={statPlacement}
                onChange={(e) => setStatPlacement(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>
          <input
            required
            placeholder="Proof URL (Broadcast / Liquipedia / Scoreboard)"
            value={statSourceUrl}
            onChange={(e) => setStatSourceUrl(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
          />
          {statMsg && (
            <p className="text-xs font-semibold text-[#C4B5FD]">{statMsg}</p>
          )}
        </form>
      </ModalDialog>

      {/* Modal 5: Verified Career Baseline */}
      <ModalDialog
        open={baselineModalOpen}
        onClose={() => setBaselineModalOpen(false)}
        title={`Verified Career Baseline — ${player.ign}`}
        subtitle="Set pre-tracked career baseline kills & matches with source justification."
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setBaselineModalOpen(false)}
              className="h-11 rounded-lg border border-[#24242F] bg-[#0A0A0F] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="update-baseline-form"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              Save &amp; Recalculate
            </button>
          </>
        }
      >
        <form
          id="update-baseline-form"
          onSubmit={onUpdateBaseline}
          className="space-y-4"
        >
          <select
            value={statsMode}
            onChange={(e) =>
              setStatsMode(
                e.target.value as 'hybrid' | 'tracked_only' | 'manual_override'
              )
            }
            className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
          >
            <option value="hybrid">
              Hybrid (Baseline + Tracked Tournaments)
            </option>
            <option value="tracked_only">Tracked Tournaments Only</option>
            <option value="manual_override">Direct Manual Total Only</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
                Baseline Finishes
              </label>
              <input
                type="number"
                min={0}
                value={baselineElims}
                onChange={(e) => setBaselineElims(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#C4B5FD]">
                Baseline Matches
              </label>
              <input
                type="number"
                min={0}
                value={baselineMatches}
                onChange={(e) => setBaselineMatches(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>
          <textarea
            rows={2}
            value={statsSourceNote}
            onChange={(e) => setStatsSourceNote(e.target.value)}
            placeholder="Exact explanation of where these finishes came from..."
            className="w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] p-3 text-sm text-[#F4F1FA]"
          />
          <input
            value={statsSourceUrlsText}
            onChange={(e) => setStatsSourceUrlsText(e.target.value)}
            placeholder="Proof URLs (comma-separated https://...)"
            className="h-11 w-full rounded-lg border border-[#2E2E3D] bg-[#0A0A0F] px-3 text-sm text-[#F4F1FA]"
          />
          {baselineMsg && (
            <p className="text-xs font-semibold text-[#C4B5FD]">{baselineMsg}</p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
