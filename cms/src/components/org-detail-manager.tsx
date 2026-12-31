'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Archive,
  Building2,
  Gamepad2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserMinus,
  UserPlus,
} from 'lucide-react'
import type { GalleryImageItem, SocialProfiles } from '@esportstalks/backend'
import { ESPORTS_REGIONS } from '@/lib/regions'
import { readApiJson } from '@/lib/api-client'
import { GalleryUploadField } from './gallery-upload-field'
import { ImageUploadField } from './image-upload-field'
import { SocialIconsRow, SocialLinksFields } from './social-links-fields'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'

const CREATOR_CATEGORIES = [
  'Content Creator',
  'Streamer',
  'YouTuber',
  'Coach / Analyst',
  'Caster',
] as const

interface GameOption {
  id: string
  shortName: string
  name: string
  accentColor?: string
  logoUrl?: string | null
  rolesSchema: string[]
}

interface ExistingPlayer {
  id: string
  ign: string
  realName?: string | null
  photoUrl?: string | null
  gameId: string
  gameName: string
  role: string
  orgName: string | null
  currentOrgId?: string | null
}

interface OrgPlayer {
  id: string
  ign: string
  realName?: string | null
  photoUrl?: string | null
  nationality?: string
  role: string
  gameId: string
  currentTeamId?: string | null
  gameName: string
  status: string
  tenureType?: string
  rosterStatus?: string
  playingAtOrgShortCode?: string | null
  playingAtOrgName?: string | null
}

interface OrgCreatorItem {
  id: string
  primaryGameId: string | null
  linkedPlayerId?: string | null
  gameName: string
  name: string
  realName: string | null
  category: string
  nationality: string
  photoUrl: string | null
  galleryUrls?: GalleryImageItem[]
  bio: string | null
  socials: SocialProfiles
  status: string
  sourceUrl: string | null
}

interface ExistingCreator {
  id: string
  orgId: string | null
  orgName: string | null
  primaryGameId: string | null
  gameName: string
  name: string
  realName: string | null
  category: string
  nationality: string
  photoUrl: string | null
  bio: string | null
  socials: SocialProfiles
  status: string
  sourceUrl: string | null
}

interface OrgTeam {
  id: string
  name: string
  tag: string
  region: string
  gameId: string
  gameName: string
}

interface OrgDetail {
  id: string
  slug: string
  name: string
  shortCode: string
  region: string
  country: string
  foundedYear: number | null
  disbandedYear?: number | null
  headquarters?: string | null
  ceo?: string | null
  founders?: string[]
  sponsors?: string[]
  logoUrl: string | null
  bannerUrl?: string | null
  galleryUrls?: GalleryImageItem[]
  websiteUrl: string | null
  bio: string | null
  socials: SocialProfiles
  status: string
  aliases: { id: string; aliasName: string }[]
  teams: OrgTeam[]
  players: OrgPlayer[]
  creators: OrgCreatorItem[]
}

export function OrgDetailManager({
  org,
  games,
  allPlayers,
  allCreators = [],
  canDelete = false,
}: {
  org: OrgDetail
  games: GameOption[]
  allPlayers: ExistingPlayer[]
  allCreators?: ExistingCreator[]
  canDelete?: boolean
}) {
  const router = useRouter()

  // Edit Organization Profile
  const [showOrgEdit, setShowOrgEdit] = useState(false)
  const [orgName, setOrgName] = useState(org.name)
  const [orgSlug, setOrgSlug] = useState(org.slug)
  const [orgShortCode, setOrgShortCode] = useState(org.shortCode)
  const [orgCountry, setOrgCountry] = useState(org.country)
  const [orgRegion, setOrgRegion] = useState(org.region)
  const [orgFoundedYear, setOrgFoundedYear] = useState(
    org.foundedYear ? String(org.foundedYear) : ''
  )
  const [orgDisbandedYear, setOrgDisbandedYear] = useState(
    org.disbandedYear ? String(org.disbandedYear) : ''
  )
  const [orgHeadquarters, setOrgHeadquarters] = useState(org.headquarters ?? '')
  const [orgCeo, setOrgCeo] = useState(org.ceo ?? '')
  const [orgFoundersText, setOrgFoundersText] = useState(
    (org.founders ?? []).join(', ')
  )
  const [orgSponsorsText, setOrgSponsorsText] = useState(
    (org.sponsors ?? []).join(', ')
  )
  const [orgStatus, setOrgStatus] = useState(org.status || 'active')
  const [orgLogoUrl, setOrgLogoUrl] = useState(org.logoUrl ?? '')
  const [orgBannerUrl, setOrgBannerUrl] = useState(org.bannerUrl ?? '')
  const [orgGalleryUrls, setOrgGalleryUrls] = useState<GalleryImageItem[]>(
    org.galleryUrls ?? []
  )
  const [orgWebsiteUrl, setOrgWebsiteUrl] = useState(org.websiteUrl ?? '')
  const [orgBio, setOrgBio] = useState(org.bio ?? '')
  const [orgAliasesText, setOrgAliasesText] = useState(
    org.aliases.map((a) => a.aliasName).join(', ')
  )
  const [orgSocials, setOrgSocials] = useState<SocialProfiles>(org.socials ?? {})
  const [orgSaveMsg, setOrgSaveMsg] = useState<string | null>(null)

  // Add Game Roster under Org (multi-select, excluding already-added games)
  const availableGames = useMemo(
    () => games.filter((g) => !org.teams.some((t) => t.gameId === g.id)),
    [games, org.teams]
  )
  const [addGameModalOpen, setAddGameModalOpen] = useState(false)
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([])
  const [teamName, setTeamName] = useState(org.name)
  const [teamTag, setTeamTag] = useState(org.shortCode)
  const [teamRegion, setTeamRegion] = useState((org.region || 'IN').toUpperCase())
  const [editTeamTarget, setEditTeamTarget] = useState<OrgTeam | null>(null)
  const [teamMsg, setTeamMsg] = useState<string | null>(null)
  const [addingTeam, setAddingTeam] = useState(false)
  const [syncingDivisions, setSyncingDivisions] = useState(false)
  const [deletingTeamId, setDeletingTeamId] = useState<string | null>(null)

  // Per-Game "Add Player to Roster" Modal (Create New OR Sign Existing)
  const [addPlayerTeam, setAddPlayerTeam] = useState<OrgTeam | null>(null)
  const [addPlayerMode, setAddPlayerMode] = useState<'create' | 'existing'>('create')
  const [assignPlayerId, setAssignPlayerId] = useState('')
  const [assignRole, setAssignRole] = useState('Assaulter')
  const [assignTenureType, setAssignTenureType] = useState<
    'permanent' | 'loan' | 'stand_in' | 'trial'
  >('permanent')
  const [assignMoveMode, setAssignMoveMode] = useState<
    'replace' | 'loan_out' | 'benched_secondary'
  >('replace')
  const [assignSourceUrl, setAssignSourceUrl] = useState('')
  const [assignSummary, setAssignSummary] = useState('')
  const [assignMsg, setAssignMsg] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)

  // Per-Lineup "Add Achievement" Modal (cascades to Org Trophy Cabinet + every roster player)
  const [achTeam, setAchTeam] = useState<OrgTeam | null>(null)
  const [achTitle, setAchTitle] = useState('')
  const [achCategory, setAchCategory] = useState<'champion' | 'runner_up' | 'podium' | 'mvp' | 'fmvp' | 'award'>('champion')
  const [achPlacement, setAchPlacement] = useState('1')
  const [achYear, setAchYear] = useState(String(new Date().getUTCFullYear()))
  const [achTournamentSlug, setAchTournamentSlug] = useState('')
  const [achTournamentName, setAchTournamentName] = useState('')
  const [achPrizeUsd, setAchPrizeUsd] = useState('')
  const [achPrizeInr, setAchPrizeInr] = useState('')
  const [achSourceUrl, setAchSourceUrl] = useState('')
  const [achSaving, setAchSaving] = useState(false)
  const [achMsg, setAchMsg] = useState<string | null>(null)

  function openAchModal(t: OrgTeam) {
    setAchTeam(t)
    setAchTitle('')
    setAchCategory('champion')
    setAchPlacement('1')
    setAchYear(String(new Date().getUTCFullYear()))
    setAchTournamentSlug('')
    setAchTournamentName('')
    setAchPrizeUsd('')
    setAchPrizeInr('')
    setAchSourceUrl('')
    setAchMsg(null)
  }

  async function onSubmitLineupAchievement(e: React.FormEvent) {
    e.preventDefault()
    if (!achTeam) return
    setAchSaving(true)
    setAchMsg(null)
    try {
      const res = await fetch(`/api/teams/${encodeURIComponent(achTeam.id)}/achievements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: achTitle.trim(),
          category: achCategory,
          placement: achPlacement.trim() ? Number(achPlacement) : null,
          year: achYear.trim() || null,
          tournamentSlug: achTournamentSlug.trim() || null,
          tournamentName: achTournamentName.trim() || null,
          prizeWonUsd: achPrizeUsd.trim() ? Number(achPrizeUsd) : null,
          prizeWonInr: achPrizeInr.trim() ? Number(achPrizeInr) : null,
          sourceUrl: achSourceUrl.trim() || null,
        }),
      })
      const data = await readApiJson<{
        ok?: boolean
        error?: string
        playersUpdated?: number
        earningsRecorded?: boolean
      }>(res)
      if (!res.ok) {
        setAchMsg(data.error ?? 'Failed to add lineup achievement')
        return
      }
      const payload = data.data
      setAchMsg(
        `Saved! Cascaded to ${payload?.playersUpdated ?? 0} player(s), lineup & org Trophy Cabinet${payload?.earningsRecorded ? ' + prize earnings recorded' : ''}.`
      )
      setAchTitle('')
      setAchPrizeUsd('')
      setAchPrizeInr('')
      router.refresh()
    } catch {
      setAchMsg('Network error while saving achievement')
    } finally {
      setAchSaving(false)
    }
  }

  // Direct Create Player under Org state
  const [newPlayerIgn, setNewPlayerIgn] = useState('')
  const [newPlayerRealName, setNewPlayerRealName] = useState('')
  const [newPlayerRole, setNewPlayerRole] = useState('Player')
  const [newPlayerNationality, setNewPlayerNationality] = useState(org.country || 'India')
  const [newPlayerStatus, setNewPlayerStatus] = useState<'active' | 'benched' | 'loaned'>('active')
  const [newPlayerPhotoUrl, setNewPlayerPhotoUrl] = useState('')
  const [newPlayerGalleryUrls, setNewPlayerGalleryUrls] = useState<GalleryImageItem[]>([])
  const [newPlayerBaselineElims, setNewPlayerBaselineElims] = useState(0)
  const [newPlayerStatsNote, setNewPlayerStatsNote] = useState('')
  const [newPlayerSourceUrl, setNewPlayerSourceUrl] = useState('')
  const [createdBatchCount, setCreatedBatchCount] = useState(0)

  const assignablePlayersForTeam = useMemo(() => {
    if (!addPlayerTeam) return []
    return allPlayers.filter(
      (p) =>
        p.currentOrgId !== org.id && p.gameId === addPlayerTeam.gameId
    )
  }, [addPlayerTeam, allPlayers, org.id])

  // Linked Creators + Search & Add Existing Creator to Org
  const [creatorsList, setCreatorsList] = useState<OrgCreatorItem[]>(org.creators)
  const [allCreatorsList, setAllCreatorsList] = useState<ExistingCreator[]>(allCreators)
  const [creatorSearch, setCreatorSearch] = useState('')
  const [linkingCreatorId, setLinkingCreatorId] = useState<string | null>(null)
  const [removingCreatorId, setRemovingCreatorId] = useState<string | null>(null)
  const [creatorLinkMsg, setCreatorLinkMsg] = useState<string | null>(null)
  const [creatorLinkOk, setCreatorLinkOk] = useState(false)

  const searchableCreators = useMemo(() => {
    const q = creatorSearch.trim().toLowerCase()
    return allCreatorsList
      .filter((c) => {
        if (c.orgId) return false
        if (!q) return true
        return (
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.gameName.toLowerCase().includes(q) ||
          'independent'.includes(q)
        )
      })
      .slice(0, 6)
  }, [allCreatorsList, creatorSearch])

  // Add / Edit Creator Modal
  const [creatorModalOpen, setCreatorModalOpen] = useState(false)
  const [creatorEditId, setCreatorEditId] = useState<string | null>(null)
  const [creatorName, setCreatorName] = useState('')
  const [creatorRealName, setCreatorRealName] = useState('')
  const [creatorCategory, setCreatorCategory] = useState<string>('Content Creator')
  const [creatorGameId, setCreatorGameId] = useState<string>('')
  const [creatorLinkedPlayerId, setCreatorLinkedPlayerId] = useState<string>('')
  const [creatorPhotoUrl, setCreatorPhotoUrl] = useState('')
  const [creatorGalleryUrls, setCreatorGalleryUrls] = useState<GalleryImageItem[]>([])
  const [creatorSourceUrl, setCreatorSourceUrl] = useState('')
  const [creatorSocials, setCreatorSocials] = useState<SocialProfiles>({})
  const [creatorMsg, setCreatorMsg] = useState<string | null>(null)

  // Remove / Release player modal state
  const [removeTarget, setRemoveTarget] = useState<OrgPlayer | null>(null)
  const [removeSourceUrl, setRemoveSourceUrl] = useState('')
  const [removeSummary, setRemoveSummary] = useState('')
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['org', 'team'])
      if (!active || !task) return
      const p = task.payload ?? {}
      setReturnedTask(task)
      setResubmitNote('')
      if (task.entityType === 'org') {
        if (typeof p.name === 'string') setOrgName(p.name)
        if (typeof p.slug === 'string') setOrgSlug(p.slug)
        if (typeof p.shortCode === 'string') setOrgShortCode(p.shortCode)
        if (typeof p.country === 'string') setOrgCountry(p.country)
        if (typeof p.region === 'string') setOrgRegion(p.region)
        if (p.foundedYear !== undefined) {
          setOrgFoundedYear(p.foundedYear === null ? '' : String(p.foundedYear))
        }
        if (p.disbandedYear !== undefined) {
          setOrgDisbandedYear(
            p.disbandedYear === null ? '' : String(p.disbandedYear)
          )
        }
        if (p.headquarters !== undefined) {
          setOrgHeadquarters(typeof p.headquarters === 'string' ? p.headquarters : '')
        }
        if (p.ceo !== undefined) {
          setOrgCeo(typeof p.ceo === 'string' ? p.ceo : '')
        }
        if (Array.isArray(p.founders)) {
          setOrgFoundersText((p.founders as string[]).join(', '))
        }
        if (Array.isArray(p.sponsors)) {
          setOrgSponsorsText((p.sponsors as string[]).join(', '))
        }
        if (typeof p.status === 'string') setOrgStatus(p.status)
        if (p.logoUrl !== undefined) {
          setOrgLogoUrl(typeof p.logoUrl === 'string' ? p.logoUrl : '')
        }
        if (p.bannerUrl !== undefined) {
          setOrgBannerUrl(typeof p.bannerUrl === 'string' ? p.bannerUrl : '')
        }
        if (Array.isArray(p.galleryUrls)) {
          setOrgGalleryUrls(p.galleryUrls as GalleryImageItem[])
        }
        if (p.websiteUrl !== undefined) {
          setOrgWebsiteUrl(typeof p.websiteUrl === 'string' ? p.websiteUrl : '')
        }
        if (p.bio !== undefined) {
          setOrgBio(typeof p.bio === 'string' ? p.bio : '')
        }
        if (Array.isArray(p.aliases)) {
          setOrgAliasesText((p.aliases as string[]).join(', '))
        }
        if (p.socials && typeof p.socials === 'object') {
          setOrgSocials(p.socials as SocialProfiles)
        }
        setShowOrgEdit(true)
      } else if (task.entityType === 'team') {
        const gId = typeof p.gameId === 'string' ? p.gameId : ''
        const teamId =
          (typeof p.id === 'string' && p.id) || task.entityId || null
        const matchedGame = games.find((g) => g.id === gId)
        const existingTeam = teamId
          ? org.teams.find((tm) => tm.id === teamId) ?? null
          : null
        if (typeof p.name === 'string') setTeamName(p.name)
        if (typeof p.tag === 'string') setTeamTag(p.tag)
        if (typeof p.region === 'string') setTeamRegion(p.region)
        if (existingTeam) {
          setEditTeamTarget(existingTeam)
        } else if (teamId) {
          setEditTeamTarget({
            id: teamId,
            gameId: gId,
            gameName: matchedGame?.shortName ?? 'Game',
            name: typeof p.name === 'string' ? p.name : org.name,
            tag: typeof p.tag === 'string' ? p.tag : org.shortCode,
            region: typeof p.region === 'string' ? p.region : org.region,
          })
        } else if (gId) {
          setEditTeamTarget(null)
          setSelectedGameIds([gId])
        }
        setTeamMsg(null)
        setAddGameModalOpen(true)
      }
    })()
    return () => {
      active = false
    }
  }, [games, org.name, org.region, org.shortCode, org.teams])

  function openAddPlayerModal(team: OrgTeam, defaultMode: 'create' | 'existing' = 'create') {
    const game = games.find((g) => g.id === team.gameId)
    const defaultRole = game?.rolesSchema?.[0] ?? 'Player'
    setAddPlayerTeam(team)
    setAddPlayerMode(defaultMode)
    setAssignPlayerId('')
    setAssignRole(defaultRole)
    setAssignSourceUrl('')
    setAssignSummary(`Signed by ${org.name}`)
    setNewPlayerIgn('')
    setNewPlayerRealName('')
    setNewPlayerRole(defaultRole)
    setNewPlayerNationality(org.country || 'India')
    setNewPlayerStatus('active')
    setNewPlayerPhotoUrl('')
    setNewPlayerGalleryUrls([])
    setNewPlayerBaselineElims(0)
    setNewPlayerStatsNote('')
    setNewPlayerSourceUrl('')
    setCreatedBatchCount(0)
    setAssignMsg(null)
  }

  function openNewCreatorModal() {
    setCreatorEditId(null)
    setCreatorName('')
    setCreatorRealName('')
    setCreatorCategory('Content Creator')
    setCreatorGameId('')
    setCreatorLinkedPlayerId('')
    setCreatorPhotoUrl('')
    setCreatorGalleryUrls([])
    setCreatorSourceUrl('')
    setCreatorSocials({})
    setCreatorMsg(null)
    setCreatorModalOpen(true)
  }

  function openEditCreatorModal(c: OrgCreatorItem) {
    setCreatorEditId(c.id)
    setCreatorName(c.name)
    setCreatorRealName(c.realName ?? '')
    setCreatorCategory(c.category)
    setCreatorGameId(c.primaryGameId ?? '')
    setCreatorLinkedPlayerId(c.linkedPlayerId ?? '')
    setCreatorPhotoUrl(c.photoUrl ?? '')
    setCreatorGalleryUrls(c.galleryUrls ?? [])
    setCreatorSourceUrl(c.sourceUrl ?? '')
    setCreatorSocials(c.socials ?? {})
    setCreatorMsg(null)
    setCreatorModalOpen(true)
  }

  async function onDeleteTeam(teamId: string) {
    if (!confirm('Delete this game roster from the organization?')) return
    setDeletingTeamId(teamId)
    setTeamMsg(null)
    try {
      const res = await fetch('/api/teams', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: teamId }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setTeamMsg(data.error ?? 'Failed to delete roster')
        return
      }
      window.location.reload()
    } finally {
      setDeletingTeamId(null)
    }
  }

  async function onSaveOrgDetails(e: React.FormEvent) {
    e.preventDefault()
    setOrgSaveMsg(null)
    const aliases = orgAliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const founders = orgFoundersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const sponsors = orgSponsorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const payloadBody = {
      id: org.id,
      name: orgName,
      slug: orgSlug.trim() || undefined,
      shortCode: orgShortCode,
      country: orgCountry.trim() || undefined,
      region: orgRegion,
      foundedYear: orgFoundedYear ? Number(orgFoundedYear) : null,
      disbandedYear: orgDisbandedYear ? Number(orgDisbandedYear) : null,
      headquarters: orgHeadquarters || null,
      ceo: orgCeo || null,
      founders,
      sponsors,
      status: orgStatus,
      logoUrl: orgLogoUrl || null,
      bannerUrl: orgBannerUrl || null,
      galleryUrls: orgGalleryUrls,
      websiteUrl: orgWebsiteUrl || null,
      bio: orgBio || null,
      aliases,
      socials: orgSocials,
    }

    if (returnedTask && returnedTask.entityType === 'org') {
      const res = await resubmitReturnedTask({
        id: returnedTask.id,
        payload: payloadBody,
        sourceUrl: returnedTask.sourceUrl,
        resubmitNote,
      })
      if (!res.ok) {
        setOrgSaveMsg(res.error ?? 'Failed to resubmit organization update')
        return
      }
      setReturnedTask(null)
      setResubmitNote('')
      clearReturnedReviewQueryParam()
      setShowOrgEdit(false)
      setOrgSaveMsg('Organization changes revised & resubmitted to Review Queue!')
      router.refresh()
      return
    }

    const res = await fetch('/api/orgs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadBody),
    })
    const data = (await res.json()) as {
      error?: string
      queued?: boolean
      message?: string
      org?: { slug?: string }
    }
    if (!res.ok) {
      setOrgSaveMsg(data.error ?? 'Failed')
      return
    }
    if (data.queued) {
      setOrgSaveMsg(
        data.message ?? 'Organization update submitted to Review Queue for Lead Approval!'
      )
      return
    }
    setOrgSaveMsg('Organization updated! Reloading...')
    const nextSlug = data.org?.slug
    if (nextSlug && nextSlug !== org.slug) {
      router.push(`/orgs/${nextSlug}`)
      router.refresh()
    } else {
      window.location.reload()
    }
  }

  async function onArchiveEntity(
    entityType: 'org' | 'team' | 'player' | 'creator',
    id: string,
    label: string
  ) {
    if (!confirm(`Archive ${label}?`)) return
    const res = await fetch('/api/archive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType, id }),
    })
    if (res.ok) {
      if (entityType === 'org') {
        router.push('/orgs')
        router.refresh()
      } else {
        window.location.reload()
      }
    }
  }

  async function onCreateTeam(e: React.FormEvent) {
    e.preventDefault()
    const cleanRegion = teamRegion.trim().toUpperCase() || org.region || 'IN'
    if (editTeamTarget) {
      setTeamMsg(null)
      setAddingTeam(true)
      try {
        const teamPayload = {
          id: editTeamTarget.id,
          orgId: org.id,
          gameId: editTeamTarget.gameId,
          name: teamName,
          tag: teamTag,
          region: cleanRegion,
        }
        if (returnedTask && returnedTask.entityType === 'team') {
          const res = await resubmitReturnedTask({
            id: returnedTask.id,
            payload: teamPayload,
            sourceUrl: returnedTask.sourceUrl,
            resubmitNote,
          })
          if (!res.ok) {
            setTeamMsg(res.error ?? 'Failed to resubmit team division')
            return
          }
          setReturnedTask(null)
          setResubmitNote('')
          clearReturnedReviewQueryParam()
          setAddGameModalOpen(false)
          setEditTeamTarget(null)
          setOrgSaveMsg('Division changes revised & resubmitted to Review Queue!')
          router.refresh()
          return
        }
        const res = await fetch('/api/teams', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(teamPayload),
        })
        const data = (await res.json()) as {
          error?: string
          queued?: boolean
          message?: string
        }
        if (!res.ok) {
          setTeamMsg(data.error ?? 'Failed to update division')
          return
        }
        if (data.queued) {
          setTeamMsg(
            data.message ?? 'Division update submitted to Review Queue for Lead Approval!'
          )
          return
        }
        window.location.reload()
      } finally {
        setAddingTeam(false)
      }
      return
    }

    if (selectedGameIds.length === 0) {
      setTeamMsg('Select at least one game.')
      return
    }
    setTeamMsg(null)
    setAddingTeam(true)
    try {
      let queuedCount = 0
      for (const gameId of selectedGameIds) {
        const res = await fetch('/api/teams', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orgId: org.id,
            gameId,
            name: teamName,
            tag: teamTag,
            region: cleanRegion,
          }),
        })
        const data = (await res.json()) as {
          error?: string
          queued?: boolean
          message?: string
        }
        if (!res.ok) {
          setTeamMsg(data.error ?? 'Failed to add game')
          return
        }
        if (data.queued) queuedCount++
      }
      if (queuedCount > 0) {
        setTeamMsg(
          `Submitted ${queuedCount} roster request(s) to Review Queue for Lead Approval!`
        )
        return
      }
      window.location.reload()
    } finally {
      setAddingTeam(false)
    }
  }

  async function onQuickSyncGames(targetGameIds?: string[]) {
    setSyncingDivisions(true)
    setTeamMsg(null)
    try {
      const res = await fetch('/api/orgs/sync-divisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: org.id,
          gameIds: targetGameIds,
          region: org.region,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setTeamMsg(data.error ?? 'Failed to sync competing games')
        return
      }
      window.location.reload()
    } finally {
      setSyncingDivisions(false)
    }
  }

  async function onCreatePlayerUnderOrg(keepOpen: boolean) {
    if (!addPlayerTeam) return
    setAssignMsg(null)
    if (!newPlayerIgn.trim()) {
      setAssignMsg('Enter the player IGN.')
      return
    }
    setAssigning(true)
    try {
      const res = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: addPlayerTeam.gameId,
          currentOrgId: org.id,
          currentTeamId: addPlayerTeam.id,
          ign: newPlayerIgn.trim(),
          realName: newPlayerRealName.trim() || null,
          nationality: newPlayerNationality.trim() || org.country || 'India',
          role: newPlayerRole.trim() || 'Player',
          status: newPlayerStatus,
          photoUrl: newPlayerPhotoUrl.trim() || null,
          galleryUrls: newPlayerGalleryUrls,
          baselineElims: Number(newPlayerBaselineElims) || 0,
          statsMode: newPlayerBaselineElims > 0 ? 'hybrid' : 'tracked_only',
          statsSourceNote: newPlayerStatsNote.trim() || null,
          statsSourceUrls: newPlayerSourceUrl.trim()
            ? [newPlayerSourceUrl.trim()]
            : [],
        }),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
      }
      if (!res.ok) {
        setAssignMsg(data.error ?? 'Failed to create player')
        return
      }
      if (data.queued) {
        setAssignMsg(
          data.message ?? 'Player creation submitted to Review Queue for Lead Approval!'
        )
        return
      }
      if (keepOpen) {
        setCreatedBatchCount((c) => c + 1)
        setAssignMsg(
          `Added "${newPlayerIgn.trim()}" to ${addPlayerTeam.name}! Enter next player below.`
        )
        setNewPlayerIgn('')
        setNewPlayerRealName('')
        setNewPlayerPhotoUrl('')
        setNewPlayerGalleryUrls([])
        setNewPlayerBaselineElims(0)
        setNewPlayerStatsNote('')
        setNewPlayerSourceUrl('')
        router.refresh()
        return
      }
      window.location.reload()
    } finally {
      setAssigning(false)
    }
  }

  async function onAssignPlayerToGame(e: React.FormEvent) {
    e.preventDefault()
    if (!addPlayerTeam) return
    setAssignMsg(null)
    const targetId = assignPlayerId || assignablePlayersForTeam[0]?.id
    if (!targetId) {
      setAssignMsg('Select a player to add to this roster.')
      return
    }
    setAssigning(true)
    try {
      const res = await fetch('/api/players/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: targetId,
          toOrgId: org.id,
          toTeamId: addPlayerTeam.id,
          role: assignRole,
          tenureType: assignTenureType,
          moveMode: assignMoveMode,
          credibility: 'official',
          summary:
            assignSummary ||
            (assignMoveMode === 'loan_out'
              ? `Signed by ${org.name} on loan`
              : `Signed by ${org.name}`),
          sourceUrl: assignSourceUrl,
          postToTransfers: true,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
      }
      if (!res.ok) {
        setAssignMsg(data.error ?? 'Failed to add player')
        return
      }
      if (data.queued) {
        setAssignMsg(
          data.message ??
            'Roster assignment submitted to Review Queue for Lead Approval!'
        )
        return
      }
      window.location.reload()
    } finally {
      setAssigning(false)
    }
  }

  async function onLinkExistingCreator(c: ExistingCreator) {
    setLinkingCreatorId(c.id)
    setCreatorLinkMsg(null)
    setCreatorLinkOk(false)
    try {
      const res = await fetch('/api/creators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: c.id,
          orgId: org.id,
          primaryGameId: c.primaryGameId ?? null,
          name: c.name,
          realName: c.realName ?? null,
          category: c.category,
          nationality: c.nationality,
          photoUrl: c.photoUrl ?? null,
          bio: c.bio ?? null,
          sourceUrl: c.sourceUrl ?? null,
          socials: c.socials ?? {},
          status: c.status || 'active',
        }),
      })
      const parsed = await readApiJson<{
        queued?: boolean
        message?: string
      }>(res, 'Failed to link creator')
      if (!parsed.ok) {
        setCreatorLinkMsg(parsed.error ?? 'Failed to link creator')
        return
      }
      if (parsed.data?.queued) {
        setCreatorLinkOk(true)
        setCreatorLinkMsg(
          parsed.data.message ??
            'Creator link submitted to Review Queue for Lead Approval!'
        )
        return
      }
      window.location.reload()
    } finally {
      setLinkingCreatorId(null)
    }
  }

  async function onRemoveCreatorFromOrg(c: OrgCreatorItem) {
    setRemovingCreatorId(c.id)
    setCreatorLinkMsg(null)
    setCreatorLinkOk(false)
    try {
      const res = await fetch('/api/orgs/remove-creator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: org.id, creatorId: c.id }),
      })
      const parsed = await readApiJson<{
        queued?: boolean
        message?: string
      }>(res, 'Failed to remove creator from organization')
      if (!parsed.ok) {
        setCreatorLinkMsg(
          parsed.error ?? 'Failed to remove creator from organization'
        )
        return
      }
      if (parsed.data?.queued) {
        setCreatorLinkOk(true)
        setCreatorLinkMsg(
          parsed.data.message ??
            'Creator removal submitted to Review Queue for Lead Approval!'
        )
        return
      }
      setCreatorsList((prev) => prev.filter((item) => item.id !== c.id))
      setAllCreatorsList((prev) => {
        const exists = prev.some((item) => item.id === c.id)
        if (exists) {
          return prev.map((item) =>
            item.id === c.id ? { ...item, orgId: null, orgName: null } : item
          )
        }
        return [
          {
            id: c.id,
            orgId: null,
            orgName: null,
            primaryGameId: c.primaryGameId,
            gameName: c.gameName,
            name: c.name,
            realName: c.realName,
            category: c.category,
            nationality: c.nationality,
            photoUrl: c.photoUrl,
            bio: c.bio,
            socials: c.socials,
            status: c.status,
            sourceUrl: c.sourceUrl,
          },
          ...prev,
        ]
      })
      setCreatorLinkOk(true)
      setCreatorLinkMsg(
        `Removed ${c.name} from ${org.name}. Profile remains in Creators Hub as Independent.`
      )
      router.refresh()
    } finally {
      setRemovingCreatorId(null)
    }
  }

  async function onSaveCreator(e: React.FormEvent) {
    e.preventDefault()
    setCreatorMsg(null)
    const res = await fetch('/api/creators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(creatorEditId ? { id: creatorEditId } : {}),
        orgId: org.id,
        primaryGameId: creatorGameId || null,
        linkedPlayerId: creatorLinkedPlayerId || null,
        name: creatorName,
        realName: creatorRealName || null,
        category: creatorCategory,
        photoUrl: creatorPhotoUrl || null,
        galleryUrls: creatorGalleryUrls,
        sourceUrl: creatorSourceUrl || null,
        socials: creatorSocials,
      }),
    })
    const data = (await res.json()) as {
      error?: string
      queued?: boolean
      message?: string
    }
    if (!res.ok) {
      setCreatorMsg(data.error ?? 'Failed')
      return
    }
    if (data.queued) {
      setCreatorMsg(
        data.message ?? 'Creator submitted to Review Queue for Lead Approval!'
      )
      return
    }
    setCreatorMsg(
      creatorEditId
        ? 'Creator updated! Refreshing...'
        : 'Creator added to org! Refreshing...'
    )
    window.location.reload()
  }

  async function onConfirmRemove(e: React.FormEvent) {
    e.preventDefault()
    if (!removeTarget) return
    setRemoving(true)
    setRemoveError(null)
    try {
      const res = await fetch('/api/players/tenure/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: removeTarget.id,
          orgId: org.id,
          summary:
            removeSummary || `Concluded stint with ${org.name}`,
          sourceUrl: removeSourceUrl || null,
          postToTransfers: true,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        queued?: boolean
        message?: string
      }
      if (!res.ok) {
        setRemoveError(data.error ?? 'Failed to remove player')
        return
      }
      if (data.queued) {
        setRemoveError(
          data.message ??
            'Player release submitted to Review Queue for Lead Approval!'
        )
        return
      }
      window.location.reload()
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Organization Header + Profile Editor */}
      <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {org.logoUrl ? (
              <img
                src={org.logoUrl}
                alt={org.name}
                className="h-16 w-16 shrink-0 rounded-xl border border-[#3B315E] bg-[#0B0816] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#3B315E] bg-[#1A142D] text-[#C4B5FD]">
                <Building2 className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold text-[#F4F1FA]">
                  {org.name}
                </h2>
                <span className="rounded-md bg-[#1A142D] px-2.5 py-0.5 font-mono text-xs font-bold text-[#C4B5FD]">
                  [{org.shortCode}]
                </span>
                <span className="rounded-full bg-[#231B3B] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#C4B5FD]">
                  {org.status}
                </span>
                <span className="rounded-md border border-[#3B315E] bg-[#0B0816] px-2 py-0.5 font-mono text-[11px] text-[#A79EC2]">
                  /orgs/{org.slug}
                </span>
              </div>
              <p className="text-xs text-[#A79EC2]">
                {org.region}
                {org.headquarters ? ` · HQ: ${org.headquarters}` : ''}
                {org.foundedYear ? ` · Founded ${org.foundedYear}` : ''}
                {org.disbandedYear ? ` · Disbanded ${org.disbandedYear}` : ''}
                {org.aliases.length > 0
                  ? ` · Aliases: ${org.aliases.map((a) => a.aliasName).join(', ')}`
                  : ''}
              </p>
              {((org.founders && org.founders.length > 0) ||
                org.ceo ||
                (org.sponsors && org.sponsors.length > 0)) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#C4B5FD]">
                  {org.founders && org.founders.length > 0 && (
                    <span>
                      <strong className="text-[#A79EC2] font-semibold">Founders:</strong>{' '}
                      {org.founders.join(', ')}
                    </span>
                  )}
                  {org.ceo && (
                    <span>
                      <strong className="text-[#A79EC2] font-semibold">CEO:</strong>{' '}
                      {org.ceo}
                    </span>
                  )}
                  {org.sponsors && org.sponsors.length > 0 && (
                    <span>
                      <strong className="text-[#A79EC2] font-semibold">Sponsors:</strong>{' '}
                      {org.sponsors.join(', ')}
                    </span>
                  )}
                </div>
              )}
              {org.bio && (
                <p className="max-w-2xl text-xs leading-relaxed text-[#C9C1E0]">
                  {org.bio}
                </p>
              )}
              <div className="pt-1">
                <SocialIconsRow socials={org.socials} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOrgEdit((v) => !v)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 text-xs font-bold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              <Pencil className="h-3.5 w-3.5" />
              {showOrgEdit ? 'Hide Org Editor' : 'Edit Org Details'}
            </button>
            <button
              type="button"
              onClick={() => onArchiveEntity('org', org.id, org.name)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-3.5 text-xs font-bold text-[#FCA5A5]"
            >
              <Archive className="h-3.5 w-3.5" />
              Archive Org
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (!confirm(`Permanently delete organization "${org.name}"? This cannot be undone.`)) return
                  const res = await fetch(`/api/orgs?id=${encodeURIComponent(org.id)}`, { method: 'DELETE' })
                  if (res.ok) {
                    router.push('/orgs')
                    router.refresh()
                  } else {
                    const data = (await res.json().catch(() => ({}))) as { error?: string }
                    alert(data.error ?? 'Failed to delete organization')
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3.5 text-xs font-bold text-[#FCA5A5] hover:bg-[#5B1A29]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Org
              </button>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#3B315E] pt-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A79EC2]">
              Competing Games
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-[#F4F1FA]">
              {org.teams.length}
            </p>
          </div>
          <div className="rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A79EC2]">
              Active Players
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-[#F4F1FA]">
              {org.players.length}
            </p>
          </div>
          <div className="rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A79EC2]">
              Creators &amp; Staff
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-[#F4F1FA]">
              {creatorsList.length}
            </p>
          </div>
        </div>

        {showOrgEdit && (
          <form
            onSubmit={onSaveOrgDetails}
            className="mt-4 space-y-4 border-t border-[#231B3B] pt-4"
          >
            {returnedTask?.entityType === 'org' && (
              <ReturnedTaskBanner
                task={returnedTask}
                resubmitNote={resubmitNote}
                onResubmitNoteChange={setResubmitNote}
              />
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <input
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Organization Name"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                value={orgSlug}
                onChange={(e) => setOrgSlug(e.target.value)}
                placeholder="URL Slug (e.g. s8ul-esports)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 font-mono text-xs text-[#F4F1FA]"
              />
              <input
                required
                value={orgShortCode}
                onChange={(e) => setOrgShortCode(e.target.value)}
                placeholder="Tag (e.g. GODL)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <select
                value={orgStatus}
                onChange={(e) => setOrgStatus(e.target.value)}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="disbanded">Disbanded</option>
              </select>
              <select
                value={orgRegion}
                onChange={(e) => setOrgRegion(e.target.value)}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              >
                {!ESPORTS_REGIONS.some((r) => r.code === orgRegion.toUpperCase()) && orgRegion && (
                  <option value={orgRegion}>{orgRegion}</option>
                )}
                {ESPORTS_REGIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
              <input
                value={orgCountry}
                onChange={(e) => setOrgCountry(e.target.value)}
                placeholder="Country (e.g. India, USA, South Korea)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                type="number"
                value={orgFoundedYear}
                onChange={(e) => setOrgFoundedYear(e.target.value)}
                placeholder="Founded Year (e.g. 2019)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                type="url"
                value={orgWebsiteUrl}
                onChange={(e) => setOrgWebsiteUrl(e.target.value)}
                placeholder="Website URL (https://...)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                value={orgAliasesText}
                onChange={(e) => setOrgAliasesText(e.target.value)}
                placeholder="Aliases (comma separated)"
                className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <div className="space-y-1.5">
                <input
                  value={orgFoundersText}
                  onChange={(e) => setOrgFoundersText(e.target.value)}
                  placeholder="Founders / Co-Founders (comma separated, e.g. Kronten Gaming)"
                  className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
                />
                <SearchableSelect
                  value=""
                  onChange={(val) => {
                    if (!val) return
                    const existing = orgFoundersText
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                    if (!existing.some((x) => x.toLowerCase() === val.toLowerCase())) {
                      setOrgFoundersText([...existing, val].join(', '))
                    }
                  }}
                  ariaLabel="Link creator or player as founder"
                  searchPlaceholder="Link creator or pro as Founder/Co-Founder..."
                  className="h-9 w-full rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-[11px] text-[#C4B5FD]"
                  options={[
                    { value: '', label: '+ Link Creator / Player as Founder or Co-Founder' },
                    ...creatorsList.map((c) => ({
                      value: c.name,
                      label: `${c.name} (${c.category})`,
                    })),
                    ...org.players.map((p) => ({
                      value: p.ign,
                      label: `${p.ign} (${p.gameName} Pro)`,
                    })),
                    ...allCreatorsList
                      .filter((c) => !creatorsList.some((lc) => lc.id === c.id))
                      .map((c) => ({
                        value: c.name,
                        label: `${c.name} (${c.category})`,
                      })),
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <input
                  value={orgCeo}
                  onChange={(e) => setOrgCeo(e.target.value)}
                  placeholder="CEO / Management (comma separated, e.g. Sidharth Joshi)"
                  className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
                />
                <SearchableSelect
                  value=""
                  onChange={(val) => {
                    if (!val) return
                    const existing = orgCeo
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                    if (!existing.some((x) => x.toLowerCase() === val.toLowerCase())) {
                      setOrgCeo([...existing, val].join(', '))
                    }
                  }}
                  ariaLabel="Link creator or player as CEO"
                  searchPlaceholder="Link creator or pro as CEO / Management..."
                  className="h-9 w-full rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-[11px] text-[#C4B5FD]"
                  options={[
                    { value: '', label: '+ Link Creator / Player as CEO' },
                    ...creatorsList.map((c) => ({
                      value: c.name,
                      label: `${c.name} (${c.category})`,
                    })),
                    ...org.players.map((p) => ({
                      value: p.ign,
                      label: `${p.ign} (${p.gameName} Pro)`,
                    })),
                    ...allCreatorsList
                      .filter((c) => !creatorsList.some((lc) => lc.id === c.id))
                      .map((c) => ({
                        value: c.name,
                        label: `${c.name} (${c.category})`,
                      })),
                  ]}
                />
              </div>
              <input
                value={orgHeadquarters}
                onChange={(e) => setOrgHeadquarters(e.target.value)}
                placeholder="Headquarters (e.g. Mumbai, India)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                type="number"
                value={orgDisbandedYear}
                onChange={(e) => setOrgDisbandedYear(e.target.value)}
                placeholder="Disbanded Year (optional)"
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                value={orgSponsorsText}
                onChange={(e) => setOrgSponsorsText(e.target.value)}
                placeholder="Sponsors / Partners (comma separated)"
                className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <ImageUploadField
                  label="Organization Logo"
                  value={orgLogoUrl}
                  onChange={setOrgLogoUrl}
                  folder="orgs"
                />
                <ImageUploadField
                  label="Organization Banner"
                  value={orgBannerUrl}
                  onChange={setOrgBannerUrl}
                  folder="banners"
                />
                <GalleryUploadField
                  label="Organization Photo Gallery"
                  value={orgGalleryUrls}
                  onChange={setOrgGalleryUrls}
                  folder="orgs"
                />
                <textarea
                  rows={3}
                  value={orgBio}
                  onChange={(e) => setOrgBio(e.target.value)}
                  placeholder="Organization bio & history..."
                  className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
                />
              </div>
              <SocialLinksFields socials={orgSocials} onChange={setOrgSocials} />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
              >
                Save Organization Details
              </button>
              {orgSaveMsg && (
                <span className="text-xs text-[#C4B5FD]">{orgSaveMsg}</span>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Games & Rosters Section */}
      <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3B315E] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#C4B5FD]">
              <Gamepad2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#F4F1FA]">
                Competing Games &amp; Rosters ({org.teams.length})
              </h2>
              <p className="text-xs text-[#A79EC2]">
                Add games this organization competes in and manage each game&apos;s roster.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {org.players.some(
              (p) => !org.teams.some((t) => t.gameId === p.gameId)
            ) && (
              <button
                type="button"
                disabled={syncingDivisions}
                onClick={() => onQuickSyncGames()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3.5 text-xs font-bold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingDivisions ? 'animate-spin' : ''}`} />
                <span>Auto-Sync Games from Players</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTeamMsg(null)
                setEditTeamTarget(null)
                setSelectedGameIds([])
                setTeamName(org.name)
                setTeamTag(org.shortCode)
                setTeamRegion((org.region || 'IN').toUpperCase())
                setAddGameModalOpen(true)
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white transition hover:bg-[#5A22BD]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Game / Region</span>
            </button>
          </div>
        </div>

        {/* One-Click Quick Add Competing Games */}
        {availableGames.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#3B315E]/80 bg-[#0B0816] px-3.5 py-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A79EC2]">
              Quick Add Game ({org.region}):
            </span>
            {availableGames.map((g) => (
              <button
                key={g.id}
                type="button"
                disabled={syncingDivisions}
                onClick={() => onQuickSyncGames([g.id])}
                className="inline-flex items-center gap-1 rounded-md border border-[#3B315E] bg-[#130F21] px-2.5 py-1 text-[11px] font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:bg-[#1A142D] hover:text-white disabled:opacity-50"
              >
                <Plus className="h-3 w-3" />
                <span>{g.shortName}</span>
              </button>
            ))}
          </div>
        )}

        {teamMsg && <p className="text-xs text-[#FCA5A5]">{teamMsg}</p>}

        {org.teams.length === 0 ? (
          <div className="rounded-lg border border-[#3B315E] bg-[#0B0816] p-8 text-center text-xs text-[#A79EC2]">
            No games added for {org.name} yet. Click <strong>+ Add Game</strong> above to add a competing game and roster.
          </div>
        ) : (
          <div className="space-y-5">
            {org.teams.map((t) => {
              const game = games.find((g) => g.id === t.gameId)
              const hasMultipleInGame =
                org.teams.filter((other) => other.gameId === t.gameId).length > 1
              const gameRoster = org.players.filter((p) =>
                hasMultipleInGame
                  ? p.currentTeamId === t.id
                  : p.currentTeamId === t.id ||
                    (!p.currentTeamId && p.gameId === t.gameId)
              )
              return (
                <div
                  key={t.id}
                  className="space-y-4 rounded-xl border border-[#3B315E] bg-[#0B0816] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3B315E] pb-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      {game?.logoUrl ? (
                        <img
                          src={game.logoUrl}
                          alt={t.gameName}
                          className="h-12 w-12 shrink-0 rounded-xl border border-[#3B315E] bg-[#130F21] object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#3B315E] bg-[#1A142D] font-display text-xs font-bold text-white"
                          style={
                            game?.accentColor
                              ? { borderColor: game.accentColor }
                              : undefined
                          }
                        >
                          {game?.shortName ?? t.gameName.slice(0, 3)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#F4F1FA]">
                            {game?.name ?? t.gameName}
                          </h3>
                          <span className="rounded-md bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            {t.gameName}
                          </span>
                          <span className="rounded bg-[#1A142D] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#C4B5FD]">
                            {t.name} [{t.tag}]
                          </span>
                          <span className="rounded border border-[#4C4075] bg-[#130F21] px-2 py-0.5 font-mono text-[10px] font-bold text-[#A79EC2]">
                            {t.region || org.region}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#A79EC2]">
                          {gameRoster.length}{' '}
                          {gameRoster.length === 1 ? 'player' : 'players'} in active roster
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAchModal(t)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 hover:text-white"
                      >
                        <Trophy className="h-3.5 w-3.5" />
                        <span>Achievement</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddPlayerModal(t, 'create')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-3.5 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Add Player</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTeamMsg(null)
                          setEditTeamTarget(t)
                          setTeamName(t.name)
                          setTeamTag(t.tag)
                          setTeamRegion((t.region || org.region || 'IN').toUpperCase())
                          setAddGameModalOpen(true)
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingTeamId === t.id}
                        onClick={() => onDeleteTeam(t.id)}
                        className="inline-flex h-9 items-center rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29] disabled:opacity-50"
                      >
                        {deletingTeamId === t.id ? '...' : 'Delete'}
                      </button>
                    </div>
                  </div>

                  {gameRoster.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#3B315E] bg-[#130F21] px-4 py-6 text-center text-xs text-[#A79EC2]">
                      No players in the {t.gameName} roster yet. Click{' '}
                      <strong>+ Add Player</strong> above to sign players to this game.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {gameRoster.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-3.5 transition hover:border-[#6B2CD9]"
                        >
                          <Link
                            href={`/players/${p.id}`}
                            className="flex min-w-0 flex-1 items-center gap-3"
                          >
                            {p.photoUrl ? (
                              <img
                                src={p.photoUrl}
                                alt={p.ign}
                                className="h-11 w-11 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] font-display text-xs font-bold text-[#C4B5FD]">
                                {p.ign.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate font-display text-sm font-bold text-[#F4F1FA] hover:text-[#D8B4FE]">
                                  {p.ign}
                                </p>
                                {p.rosterStatus === 'loaned_out' ? (
                                  <span className="rounded bg-[#422006] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#FDE68A]">
                                    Loaned Out{p.playingAtOrgShortCode ? ` → ${p.playingAtOrgShortCode}` : ''}
                                  </span>
                                ) : p.rosterStatus === 'benched' || p.status === 'benched' ? (
                                  <span className="rounded bg-[#2A2146] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#C4B5FD]">
                                    Benched
                                  </span>
                                ) : p.tenureType === 'loan' || p.status === 'loaned' ? (
                                  <span className="rounded bg-[#123828] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#6EE7B7]">
                                    On Loan
                                  </span>
                                ) : p.tenureType === 'stand_in' ? (
                                  <span className="rounded bg-[#1A142D] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#C4B5FD]">
                                    Stand-In
                                  </span>
                                ) : null}
                              </div>
                              <p className="truncate text-[11px] text-[#A79EC2]">
                                {p.realName || p.nationality || 'Player'} ·{' '}
                                <span className="font-semibold text-[#C4B5FD]">
                                  {p.role}
                                </span>
                              </p>
                            </div>
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setRemoveTarget(p)
                              setRemoveSummary(`Released from ${org.name}`)
                              setRemoveSourceUrl('')
                              setRemoveError(null)
                            }}
                            className="inline-flex h-8 shrink-0 items-center rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-2.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Content Creators & Streamers Section (Full-Width, Spacious Cards + Search & Add) */}
      <div className="space-y-5 rounded-xl border border-[#3B315E] bg-[#130F21] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3B315E] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] text-[#C4B5FD]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#F4F1FA]">
                Content Creators &amp; Streamers ({creatorsList.length})
              </h2>
              <p className="text-xs text-[#A79EC2]">
                Search existing creators to link to {org.name}, or create a new creator profile.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openNewCreatorModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              <Plus className="h-4 w-4" />
              <span>New Creator</span>
            </button>
            <Link
              href="/creators"
              className="inline-flex h-10 items-center rounded-lg border border-[#3B315E] bg-[#1A142D] px-3.5 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white"
            >
              Creators Hub →
            </Link>
          </div>
        </div>

        {/* Search & Add Existing Creator Bar */}
        <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#0B0816] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-lg">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79EC2]" />
              <input
                type="search"
                value={creatorSearch}
                onChange={(e) => setCreatorSearch(e.target.value)}
                placeholder="Search independent creators by name, category, or game to add..."
                className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#130F21] pl-10 pr-4 text-xs text-[#F4F1FA]"
              />
            </div>
            <span className="text-[11px] font-medium text-[#A79EC2]">
              {searchableCreators.length} available to add
            </span>
          </div>

          {creatorLinkMsg && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                creatorLinkOk
                  ? 'bg-[#123828] text-[#6EE7B7]'
                  : 'bg-[#3A121B] text-[#FCA5A5]'
              }`}
            >
              {creatorLinkMsg}
            </p>
          )}

          {searchableCreators.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {searchableCreators.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {c.photoUrl ? (
                      <img
                        src={c.photoUrl}
                        alt={c.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] font-display text-xs font-bold text-[#C4B5FD]">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#F4F1FA]">
                        {c.name}
                      </p>
                      <p className="truncate text-[11px] text-[#A79EC2]">
                        {c.category} · {c.orgName ?? 'Independent'} · {c.gameName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={linkingCreatorId === c.id}
                    onClick={() => onLinkExistingCreator(c)}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#6B2CD9] px-3 text-[11px] font-bold text-white transition hover:bg-[#5A22BD] disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{linkingCreatorId === c.id ? '...' : 'Add'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Linked Creators Cards */}
        {creatorsList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#3B315E] bg-[#0B0816] p-8 text-center text-xs text-[#A79EC2]">
            No creators or streamers linked to {org.name} yet. Search above to link an existing creator or click{' '}
            <strong>+ New Creator</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {creatorsList.map((c) => (
              <div
                key={c.id}
                className="flex h-full flex-col justify-between rounded-xl border border-[#3B315E] bg-[#0B0816] p-4 transition hover:border-[#6B2CD9]"
              >
                <div className="flex items-start gap-3">
                  {c.photoUrl ? (
                    <img
                      src={c.photoUrl}
                      alt={c.name}
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#3B315E] bg-[#130F21] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#3B315E] bg-[#1A142D] font-display text-sm font-bold text-[#C4B5FD]">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-display text-base font-bold text-[#F4F1FA]">
                        {c.name}
                      </p>
                      <span className="shrink-0 rounded-full bg-[#123828] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#6EE7B7]">
                        {c.status}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#A79EC2]">
                      {c.realName || c.nationality}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#1A142D] px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
                        {c.category}
                      </span>
                      <span className="rounded bg-[#1A142D] px-2 py-0.5 text-[10px] font-semibold text-[#A79EC2]">
                        {c.gameName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#3B315E] pt-3">
                  <SocialIconsRow socials={c.socials} />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditCreatorModal(c)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#C4B5FD]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchiveEntity('creator', c.id, c.name)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5]"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      <span>Archive</span>
                    </button>
                    <button
                      type="button"
                      disabled={removingCreatorId === c.id}
                      onClick={() => void onRemoveCreatorFromOrg(c)}
                      title={`Remove ${c.name} from ${org.name}`}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29] disabled:opacity-60"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>
                        {removingCreatorId === c.id ? 'Removing...' : 'Remove'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Competing Game & Regional Division Modal */}
      <ModalDialog
        open={addGameModalOpen}
        onClose={() => {
          setAddGameModalOpen(false)
          setEditTeamTarget(null)
        }}
        title={
          editTeamTarget
            ? `Edit ${editTeamTarget.gameName} Division (${editTeamTarget.region})`
            : `Add Competing Game / Region to ${org.name}`
        }
        subtitle={
          editTeamTarget
            ? 'Update division name, tag, or region for this roster.'
            : 'Select games and division region (you can add multiple regions for the same game).'
        }
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setAddGameModalOpen(false)
                setEditTeamTarget(null)
              }}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-game-roster-form"
              disabled={addingTeam || (!editTeamTarget && selectedGameIds.length === 0)}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-50"
            >
              {addingTeam
                ? 'Saving...'
                : returnedTask?.entityType === 'team'
                  ? 'Save & Resubmit'
                  : editTeamTarget
                    ? 'Save Division'
                    : selectedGameIds.length > 1
                      ? `Add ${selectedGameIds.length} Divisions (${teamRegion})`
                      : `Add Game Division (${teamRegion})`}
            </button>
          </>
        }
      >
        <form id="add-game-roster-form" onSubmit={onCreateTeam} className="space-y-4">
          {returnedTask?.entityType === 'team' && (
            <ReturnedTaskBanner
              task={returnedTask}
              resubmitNote={resubmitNote}
              onResubmitNoteChange={setResubmitNote}
            />
          )}
          {!editTeamTarget && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  Select Games ({selectedGameIds.length} selected)
                </label>
                {games.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedGameIds((prev) =>
                        prev.length === games.length ? [] : games.map((g) => g.id)
                      )
                    }
                    className="text-[11px] font-semibold text-[#C4B5FD] hover:text-white"
                  >
                    {selectedGameIds.length === games.length
                      ? 'Clear all'
                      : 'Select all'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {games.map((g) => {
                  const selected = selectedGameIds.includes(g.id)
                  const existingRegions = org.teams
                    .filter((t) => t.gameId === g.id)
                    .map((t) => t.region)
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setSelectedGameIds((prev) =>
                          prev.includes(g.id)
                            ? prev.filter((id) => id !== g.id)
                            : [...prev, g.id]
                        )
                      }
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#8B5CF6] bg-[#231048] text-white'
                          : 'border-[#3B315E] bg-[#0B0816] text-[#F4F1FA] hover:border-[#6B2CD9]'
                      }`}
                    >
                      {g.logoUrl ? (
                        <img
                          src={g.logoUrl}
                          alt={g.shortName}
                          className="h-9 w-9 shrink-0 rounded-lg border border-[#3B315E] bg-[#130F21] object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] font-display text-[11px] font-bold text-white"
                          style={
                            g.accentColor
                              ? { borderColor: g.accentColor }
                              : undefined
                          }
                        >
                          {g.shortName}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold">{g.shortName}</p>
                        <p className="truncate text-[10px] text-[#A79EC2]">
                          {existingRegions.length > 0
                            ? `Active: ${existingRegions.join(', ')}`
                            : g.name}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Division Region
              </label>
              <select
                value={teamRegion}
                onChange={(e) => setTeamRegion(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                {!ESPORTS_REGIONS.some((r) => r.code === teamRegion) && teamRegion && (
                  <option value={teamRegion}>{teamRegion}</option>
                )}
                {ESPORTS_REGIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Roster / Team Name
              </label>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Team Liquid EMEA"
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Tag
              </label>
              <input
                required
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value)}
                placeholder="Tag"
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          {teamMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {teamMsg}
            </p>
          )}
        </form>
      </ModalDialog>

      {/* Add Player to Specific Game Roster Modal (Create Directly OR Sign Existing) */}
      <ModalDialog
        open={Boolean(addPlayerTeam)}
        onClose={() => {
          setAddPlayerTeam(null)
          if (createdBatchCount > 0) window.location.reload()
        }}
        title={`Add Player to ${addPlayerTeam?.name ?? org.name} (${addPlayerTeam?.gameName ?? ''} · ${addPlayerTeam?.region ?? org.region})`}
        subtitle="Create a new player directly under this org or sign an existing player."
        maxWidth="max-w-xl"
        footer={
          addPlayerMode === 'create' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setAddPlayerTeam(null)
                  if (createdBatchCount > 0) window.location.reload()
                }}
                className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-4 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
              >
                {createdBatchCount > 0 ? 'Done & Refresh' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={assigning}
                onClick={() => onCreatePlayerUnderOrg(true)}
                className="h-11 rounded-lg border border-[#6B2CD9] bg-[#1A142D] px-4 text-sm font-semibold text-[#C4B5FD] hover:bg-[#231048] hover:text-white disabled:opacity-50"
              >
                {assigning ? 'Saving...' : 'Save & Add Another'}
              </button>
              <button
                type="button"
                disabled={assigning}
                onClick={() => onCreatePlayerUnderOrg(false)}
                className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-50"
              >
                {assigning ? 'Saving...' : 'Save & Close'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAddPlayerTeam(null)}
                className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-player-to-game-form"
                disabled={assigning || assignablePlayersForTeam.length === 0}
                className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-50"
              >
                {assigning ? 'Adding...' : 'Sign Existing Player'}
              </button>
            </>
          )
        }
      >
        <div className="space-y-4">
          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#3B315E] bg-[#0B0816] p-1">
            <button
              type="button"
              onClick={() => {
                setAddPlayerMode('create')
                setAssignMsg(null)
              }}
              className={`h-9 rounded-lg text-xs font-bold transition ${
                addPlayerMode === 'create'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'text-[#A79EC2] hover:text-white'
              }`}
            >
              + Create &amp; Add New Player
            </button>
            <button
              type="button"
              onClick={() => {
                setAddPlayerMode('existing')
                setAssignMsg(null)
              }}
              className={`h-9 rounded-lg text-xs font-bold transition ${
                addPlayerMode === 'existing'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'text-[#A79EC2] hover:text-white'
              }`}
            >
              Sign Existing Player ({assignablePlayersForTeam.length})
            </button>
          </div>

          {addPlayerMode === 'create' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Player IGN *
                  </label>
                  <input
                    required
                    value={newPlayerIgn}
                    onChange={(e) => setNewPlayerIgn(e.target.value)}
                    placeholder="e.g. Jonathan"
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Real Name (optional)
                  </label>
                  <input
                    value={newPlayerRealName}
                    onChange={(e) => setNewPlayerRealName(e.target.value)}
                    placeholder="e.g. Jonathan Amaral"
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    In-Game Role
                  </label>
                  {(() => {
                    const roleList =
                      games.find((g) => g.id === addPlayerTeam?.gameId)
                        ?.rolesSchema ?? []
                    return roleList.length > 0 ? (
                      <select
                        value={newPlayerRole}
                        onChange={(e) => setNewPlayerRole(e.target.value)}
                        className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                      >
                        {roleList.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={newPlayerRole}
                        onChange={(e) => setNewPlayerRole(e.target.value)}
                        placeholder="Role"
                        className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                      />
                    )
                  })()}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Status
                  </label>
                  <select
                    value={newPlayerStatus}
                    onChange={(e) =>
                      setNewPlayerStatus(
                        e.target.value as 'active' | 'benched' | 'loaned'
                      )
                    }
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                  >
                    <option value="active">Active</option>
                    <option value="benched">Benched</option>
                    <option value="loaned">Loaned</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Country / Nationality
                  </label>
                  <input
                    value={newPlayerNationality}
                    onChange={(e) => setNewPlayerNationality(e.target.value)}
                    placeholder="India"
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Player Avatar (optional)"
                value={newPlayerPhotoUrl}
                onChange={setNewPlayerPhotoUrl}
                folder="players"
              />

              <GalleryUploadField
                label="Player Photo Gallery"
                value={newPlayerGalleryUrls}
                onChange={setNewPlayerGalleryUrls}
                folder="players"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Baseline Kills / Finishes (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newPlayerBaselineElims}
                    onChange={(e) =>
                      setNewPlayerBaselineElims(Number(e.target.value))
                    }
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 font-mono text-sm text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Proof / Liquipedia URL (if baseline &gt; 0)
                  </label>
                  <input
                    type="url"
                    value={newPlayerSourceUrl}
                    onChange={(e) => setNewPlayerSourceUrl(e.target.value)}
                    placeholder="https://liquipedia.net/..."
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                  />
                </div>
              </div>
              {newPlayerBaselineElims > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Stats Source Note
                  </label>
                  <input
                    value={newPlayerStatsNote}
                    onChange={(e) => setNewPlayerStatsNote(e.target.value)}
                    placeholder="e.g. Verified lifetime finishes from Liquipedia"
                    className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
                  />
                </div>
              )}

              {assignMsg && (
                <p
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    assignMsg.startsWith('Added')
                      ? 'bg-[#123828] text-[#6EE7B7]'
                      : 'bg-[#3A121B] text-[#FCA5A5]'
                  }`}
                >
                  {assignMsg}
                </p>
              )}
            </div>
          ) : (
            <form
              id="add-player-to-game-form"
              onSubmit={onAssignPlayerToGame}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Player
                  </label>
                  <SearchableSelect
                    value={assignPlayerId || assignablePlayersForTeam[0]?.id || ''}
                    onChange={setAssignPlayerId}
                    ariaLabel="Select player to assign"
                    searchPlaceholder="Search player IGN or current org..."
                    emptyMessage="No matching players — use Create tab"
                    disabled={assignablePlayersForTeam.length === 0}
                    className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                    options={
                      assignablePlayersForTeam.length === 0
                        ? [{ value: '', label: 'No matching players — use Create tab' }]
                        : assignablePlayersForTeam.map((p) => ({
                            value: p.id,
                            label: p.ign,
                            subtitle: p.orgName ?? 'Free Agent',
                            keywords: `${p.ign} ${p.orgName ?? 'Free Agent'}`,
                          }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Role
                  </label>
                  {(() => {
                    const roleList =
                      games.find((g) => g.id === addPlayerTeam?.gameId)
                        ?.rolesSchema ?? []
                    return roleList.length > 0 ? (
                      <select
                        value={
                          roleList.includes(assignRole)
                            ? assignRole
                            : roleList[0]
                        }
                        onChange={(e) => setAssignRole(e.target.value)}
                        className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                      >
                        {roleList.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        value={assignRole}
                        onChange={(e) => setAssignRole(e.target.value)}
                        placeholder="Role in Roster"
                        className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                      />
                    )
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Move / Contract Mode
                  </label>
                  <select
                    value={assignMoveMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as
                        | 'replace'
                        | 'loan_out'
                        | 'benched_secondary'
                      setAssignMoveMode(nextMode)
                      if (
                        nextMode === 'loan_out' &&
                        assignTenureType !== 'loan' &&
                        assignTenureType !== 'stand_in'
                      ) {
                        setAssignTenureType('loan')
                      }
                    }}
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs font-semibold text-[#F4F1FA]"
                  >
                    <option value="replace">Standard Signing (Transfer Here)</option>
                    <option value="loan_out">Loan / Stand-In (Keep Parent Org Contract)</option>
                    <option value="benched_secondary">Benched on Previous Org + Active Here</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                    Contract Type
                  </label>
                  <select
                    value={assignTenureType}
                    onChange={(e) =>
                      setAssignTenureType(
                        e.target.value as 'permanent' | 'loan' | 'stand_in' | 'trial'
                      )
                    }
                    className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs font-semibold text-[#F4F1FA]"
                  >
                    <option value="permanent">Permanent</option>
                    <option value="loan">Loan</option>
                    <option value="stand_in">Stand-In</option>
                    <option value="trial">Trial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  Proof / Announcement URL
                </label>
                <input
                  required
                  value={assignSourceUrl}
                  onChange={(e) => setAssignSourceUrl(e.target.value)}
                  placeholder="https://x.com/... or official post"
                  className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  Signing Note
                </label>
                <input
                  required
                  value={assignSummary}
                  onChange={(e) => setAssignSummary(e.target.value)}
                  placeholder="Signing summary"
                  className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                />
              </div>

              {assignMsg && (
                <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
                  {assignMsg}
                </p>
              )}
            </form>
          )}
        </div>
      </ModalDialog>

      {/* Add / Edit Creator Modal */}
      <ModalDialog
        open={creatorModalOpen}
        onClose={() => setCreatorModalOpen(false)}
        title={creatorEditId ? `Edit Creator (${creatorName})` : `New Creator Under ${org.name}`}
        subtitle="Create or edit a content creator, streamer, coach, or caster."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreatorModalOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="org-creator-form"
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD]"
            >
              {creatorEditId ? 'Save Changes' : 'Save Creator'}
            </button>
          </>
        }
      >
        <form id="org-creator-form" onSubmit={onSaveCreator} className="space-y-4">
          <div className="rounded-lg border border-[#3B315E] bg-[#130F21] p-3">
            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#C4B5FD] uppercase">
              Link Existing Pro Player (Optional)
            </label>
            <SearchableSelect
              value={creatorLinkedPlayerId}
              onChange={(pid) => {
                setCreatorLinkedPlayerId(pid)
                if (pid) {
                  const matched =
                    org.players.find((p) => p.id === pid) ??
                    allPlayers.find((p) => p.id === pid)
                  if (matched) {
                    if (!creatorName.trim()) setCreatorName(matched.ign)
                    if (!creatorRealName.trim() && matched.realName) {
                      setCreatorRealName(matched.realName)
                    }
                    if (!creatorGameId && matched.gameId) {
                      setCreatorGameId(matched.gameId)
                    }
                  }
                }
              }}
              ariaLabel="Link existing pro player"
              searchPlaceholder="Search org players or all pros..."
              className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              options={[
                { value: '', label: 'None (Independent / Creator only)' },
                ...org.players.map((p) => ({
                  value: p.id,
                  label: `${p.ign} (${p.gameName} · ${org.shortCode})`,
                })),
                ...allPlayers
                  .filter((p) => !org.players.some((op) => op.id === p.id))
                  .map((p) => ({
                    value: p.id,
                    label: `${p.ign}${p.realName ? ` (${p.realName})` : ''}`,
                  })),
              ]}
            />
            <p className="mt-1.5 text-[11px] text-[#A79EC2]">
              If this creator is also a pro player (e.g. Admino, Spower), link them here to auto-inherit bio, photo &amp; socials and cross-link both profiles.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Creator / Streamer Name"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
            <input
              placeholder="Real Name (optional)"
              value={creatorRealName}
              onChange={(e) => setCreatorRealName(e.target.value)}
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={creatorCategory}
              onChange={(e) => setCreatorCategory(e.target.value)}
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            >
              {CREATOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <SearchableSelect
              value={creatorGameId}
              onChange={setCreatorGameId}
              ariaLabel="Creator primary game"
              searchPlaceholder="Search game..."
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              options={[
                { value: '', label: 'All / Variety / IRL' },
                ...games.map((g) => ({
                  value: g.id,
                  label: g.shortName,
                })),
              ]}
            />
          </div>
          <ImageUploadField
            label="Creator Avatar"
            value={creatorPhotoUrl}
            onChange={setCreatorPhotoUrl}
            folder="creators"
          />
          <GalleryUploadField
            label="Creator Photo Gallery"
            value={creatorGalleryUrls}
            onChange={setCreatorGalleryUrls}
            folder="creators"
          />
          <input
            type="url"
            placeholder="Official Signing / Proof URL (https://...)"
            value={creatorSourceUrl}
            onChange={(e) => setCreatorSourceUrl(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
          />
          <SocialLinksFields socials={creatorSocials} onChange={setCreatorSocials} />
          {creatorMsg && <p className="text-xs text-[#C4B5FD]">{creatorMsg}</p>}
        </form>
      </ModalDialog>

      {/* Remove Player Modal */}
      <ModalDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title={`Remove ${removeTarget?.ign ?? 'Player'} from ${org.name}`}
        subtitle="Moves this org into the player's career history and sets them to Free Agent."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRemoveTarget(null)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#130F21] px-5 text-sm font-semibold text-[#F4F1FA] hover:bg-[#2A2146]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="remove-player-form"
              disabled={removing}
              className="h-11 rounded-lg bg-[#B3223A] px-5 text-sm font-semibold text-white hover:bg-[#991B30] disabled:opacity-60"
            >
              {removing ? 'Removing...' : 'Confirm Remove'}
            </button>
          </>
        }
      >
        <form
          id="remove-player-form"
          onSubmit={onConfirmRemove}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Proof / Announcement URL
            </label>
            <input
              required
              value={removeSourceUrl}
              onChange={(e) => setRemoveSourceUrl(e.target.value)}
              placeholder="https://x.com/... or official release link"
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Release Note
            </label>
            <input
              required
              value={removeSummary}
              onChange={(e) => setRemoveSummary(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>
          {removeError && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {removeError}
            </p>
          )}
        </form>
      </ModalDialog>

      {/* Add Lineup Achievement Modal (Cascades to Org & Roster Players) */}
      <ModalDialog
        open={Boolean(achTeam)}
        onClose={() => setAchTeam(null)}
        title={achTeam ? `Add Achievement — ${achTeam.name} (${achTeam.gameName})` : 'Add Lineup Achievement'}
        subtitle="Automatically cascades to this lineup Trophy Cabinet, the parent Org god-level Trophy Cabinet, and every active player on the roster."
        footer={
          <>
            <button
              type="button"
              onClick={() => setAchTeam(null)}
              className="h-10 rounded-lg border border-[#3B305E] bg-[#130F21] px-4 text-xs font-semibold text-[#C4B5FD] hover:text-white"
            >
              Close
            </button>
            <button
              type="submit"
              form="lineup-achievement-form"
              disabled={achSaving}
              className="h-10 rounded-lg bg-amber-500 px-5 text-xs font-bold text-[#111] transition hover:bg-amber-400 disabled:opacity-50"
            >
              {achSaving ? 'Saving…' : 'Save & Cascade Achievement'}
            </button>
          </>
        }
      >
        <form
          id="lineup-achievement-form"
          onSubmit={onSubmitLineupAchievement}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Achievement Title *
            </label>
            <input
              required
              value={achTitle}
              onChange={(e) => setAchTitle(e.target.value)}
              placeholder="e.g. Champion · Skyesports Championship 2026"
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Category
              </label>
              <select
                value={achCategory}
                onChange={(e) => setAchCategory(e.target.value as typeof achCategory)}
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="champion">Champion (1st)</option>
                <option value="runner_up">Runner-Up (2nd)</option>
                <option value="podium">Podium (3rd)</option>
                <option value="mvp">MVP</option>
                <option value="fmvp">Finals MVP</option>
                <option value="award">Award / Honor</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Placement (#)
              </label>
              <input
                type="number"
                min={1}
                value={achPlacement}
                onChange={(e) => setAchPlacement(e.target.value)}
                placeholder="1"
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Year
              </label>
              <input
                value={achYear}
                onChange={(e) => setAchYear(e.target.value)}
                placeholder="2026"
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Tournament Name (Optional)
              </label>
              <input
                value={achTournamentName}
                onChange={(e) => setAchTournamentName(e.target.value)}
                placeholder="Skyesports Championship 2026"
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Tournament Slug (Optional link)
              </label>
              <input
                value={achTournamentSlug}
                onChange={(e) => setAchTournamentSlug(e.target.value)}
                placeholder="skyesports-championship-2026"
                className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] p-3.5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-200">
              Winning Amount (Optional — Admin / Contributor decides)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#A79EC2]">
                  Prize Won (USD $)
                </label>
                <input
                  type="number"
                  min={0}
                  value={achPrizeUsd}
                  onChange={(e) => setAchPrizeUsd(e.target.value)}
                  placeholder="Leave blank if undecided"
                  className="h-10 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#A79EC2]">
                  Prize Won (INR ₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={achPrizeInr}
                  onChange={(e) => setAchPrizeInr(e.target.value)}
                  placeholder="Leave blank if undecided"
                  className="h-10 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3 text-sm text-[#F4F1FA]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Source / Proof URL (Optional)
            </label>
            <input
              value={achSourceUrl}
              onChange={(e) => setAchSourceUrl(e.target.value)}
              placeholder="https://liquipedia.net/..."
              className="h-11 w-full rounded-lg border border-[#3B305E] bg-[#130F21] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          {achMsg && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                achMsg.startsWith('Saved!')
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-[#3A121B] text-[#FCA5A5]'
              }`}
            >
              {achMsg}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
