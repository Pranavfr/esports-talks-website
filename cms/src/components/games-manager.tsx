'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Lock, Pencil, Plus, Search, ShieldCheck, Trash2, Unlock } from 'lucide-react'
import type { GalleryImageItem, VideoEmbedItem } from '@esportstalks/backend'
import { DuplicateWarningBanner } from '@/components/duplicate-warning-banner'
import { GalleryUploadField } from '@/components/gallery-upload-field'
import { ImageUploadField } from '@/components/image-upload-field'
import { SingleVideoField, VideoCollectionField } from '@/components/video-upload-field'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { ReturnedTaskBanner } from '@/components/returned-task-banner'
import {
  clearReturnedReviewQueryParam,
  fetchReturnedTaskForPage,
  resubmitReturnedTask,
  type ReturnedReviewTask,
} from '@/lib/returned-task'
import {
  GAME_ENGINE_OPTIONS,
  GAME_PLATFORM_OPTIONS,
  getGameEngineMeta,
  getGamePlatformMeta,
  isLobbyPointsEngine,
  normalizeGameEngine,
  normalizeGamePlatform,
  type GameEngineType,
  type GamePlatformType,
} from '@esportstalks/backend/engines'

interface GameItem {
  id: string
  slug: string
  name: string
  shortName: string
  description: string | null
  engineType: string
  platformType?: string
  regionFocus: string
  accentColor: string
  logoUrl?: string | null
  bannerUrl?: string | null
  galleryUrls?: GalleryImageItem[]
  transitionAnimation?: string | null
  transitionVideoUrl?: string | null
  transitionDurationMs?: number | null
  videoUrls?: VideoEmbedItem[]
  rolesSchema: string[]
  mapPool: string[]
  defaultScoringRules?: {
    elimPoints: number
    placementPoints: Record<string, number>
  }
  teamCount: number
  playerCount: number
  tournamentCount: number
  isVerified?: boolean
  createdByEmail?: string | null
  updatedByEmail?: string | null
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
  canManageGames = true,
  canManageTiers = true,
  canVerify = false,
  canDelete = false,
}: {
  initialGames: GameItem[]
  initialTiers: TierItem[]
  canManageGames?: boolean
  canManageTiers?: boolean
  canVerify?: boolean
  canDelete?: boolean
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'games' | 'tiers'>('games')
  const [games, setGames] = useState(initialGames)
  const [tiers, setTiers] = useState(initialTiers)

  // Game modal & form state
  const [gameModalOpen, setGameModalOpen] = useState(false)
  const [editingGameId, setEditingGameId] = useState<string | undefined>(
    undefined
  )
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [engineType, setEngineType] = useState<GameEngineType>('battle_royale')
  const [platformType, setPlatformType] = useState<GamePlatformType | ''>('')
  const [regionFocus, setRegionFocus] = useState<'IN' | 'GLOBAL' | 'BOTH'>('IN')
  const [gameSearch, setGameSearch] = useState('')
  const [platformFilter, setPlatformFilter] = useState<'all' | GamePlatformType>('all')
  const [accentColor, setAccentColor] = useState('#8B5CF6')
  const [logoUrl, setLogoUrl] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [galleryUrls, setGalleryUrls] = useState<GalleryImageItem[]>([])
  const [transitionAnimation, setTransitionAnimation] = useState<string>('warp')
  const [transitionVideoUrl, setTransitionVideoUrl] = useState<string>('')
  const [transitionDurationMs, setTransitionDurationMs] = useState<number>(0)
  const [videoUrls, setVideoUrls] = useState<VideoEmbedItem[]>([])
  const [rolesText, setRolesText] = useState(
    'IGL, Assaulter, Entry Fragger, Support, Sniper'
  )
  const [mapsText, setMapsText] = useState('Erangel, Miramar, Sanhok, Rondo')
  const [elimPoints, setElimPoints] = useState(1)
  const [placementPtsText, setPlacementPtsText] = useState(
    '1:10, 2:6, 3:5, 4:4, 5:3, 6:2, 7:1, 8:1'
  )
  const [savingGame, setSavingGame] = useState(false)
  const [gameMsg, setGameMsg] = useState<string | null>(null)
  const [bannerMsg, setBannerMsg] = useState<string | null>(null)
  const [returnedTask, setReturnedTask] = useState<ReturnedReviewTask | null>(null)
  const [resubmitNote, setResubmitNote] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const task = await fetchReturnedTaskForPage(['game'])
      if (!active || !task) return
      const p = task.payload ?? {}
      setEditingGameId(
        (typeof p.id === 'string' && p.id) || task.entityId || undefined
      )
      setName(typeof p.name === 'string' ? p.name : '')
      setShortName(typeof p.shortName === 'string' ? p.shortName : '')
      if (typeof p.engineType === 'string') {
        setEngineType(normalizeGameEngine(p.engineType))
      }
      if (typeof p.platformType === 'string') {
        setPlatformType(normalizeGamePlatform(p.platformType))
      }
      setRegionFocus(
        p.regionFocus === 'GLOBAL' || p.regionFocus === 'BOTH'
          ? p.regionFocus
          : 'IN'
      )
      setAccentColor(
        typeof p.accentColor === 'string' ? p.accentColor : '#8B5CF6'
      )
      setLogoUrl(typeof p.logoUrl === 'string' ? p.logoUrl : '')
      setBannerUrl(typeof p.bannerUrl === 'string' ? p.bannerUrl : '')
      setGalleryUrls(
        Array.isArray(p.galleryUrls)
          ? (p.galleryUrls as GalleryImageItem[])
          : []
      )
      setTransitionAnimation(
        typeof p.transitionAnimation === 'string' && p.transitionAnimation
          ? p.transitionAnimation
          : 'warp'
      )
      setTransitionVideoUrl(
        typeof p.transitionVideoUrl === 'string' ? p.transitionVideoUrl : ''
      )
      setTransitionDurationMs(
        typeof p.transitionDurationMs === 'number' ? p.transitionDurationMs : 0
      )
      setVideoUrls(
        Array.isArray(p.videoUrls) ? (p.videoUrls as VideoEmbedItem[]) : []
      )
      setRolesText(
        Array.isArray(p.rolesSchema)
          ? (p.rolesSchema as string[]).join(', ')
          : ''
      )
      setMapsText(
        Array.isArray(p.mapPool) ? (p.mapPool as string[]).join(', ') : ''
      )
      if (typeof p.elimPoints === 'number') setElimPoints(p.elimPoints)
      if (p.placementPoints && typeof p.placementPoints === 'object') {
        const pairs = Object.entries(
          p.placementPoints as Record<string, number>
        )
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([k, v]) => `${k}:${v}`)
          .join(', ')
        if (pairs) setPlacementPtsText(pairs)
      }
      setReturnedTask(task)
      setResubmitNote('')
      setGameMsg(null)
      setGameModalOpen(true)
    })()
    return () => {
      active = false
    }
  }, [])

  // Tier modal & form state
  const [tierModalOpen, setTierModalOpen] = useState(false)
  const [tierName, setTierName] = useState('')
  const [tierShort, setTierShort] = useState('')
  const [tierDesc, setTierDesc] = useState('')
  const [tierColor, setTierColor] = useState('#A855F7')
  const [tierOrder, setTierOrder] = useState(tiers.length + 1)
  const [savingTier, setSavingTier] = useState(false)
  const [tierMsg, setTierMsg] = useState<string | null>(null)

  function openNewGameModal() {
    setEditingGameId(undefined)
    setName('')
    setShortName('')
    setEngineType('battle_royale')
    setPlatformType('')
    setRegionFocus('IN')
    setAccentColor('#8B5CF6')
    setLogoUrl('')
    setBannerUrl('')
    setGalleryUrls([])
    setTransitionAnimation('warp')
    setTransitionVideoUrl('')
    setTransitionDurationMs(0)
    setVideoUrls([])
    setRolesText('IGL, Assaulter, Entry Fragger, Support, Sniper')
    setMapsText('Erangel, Miramar, Sanhok, Rondo')
    setElimPoints(1)
    setPlacementPtsText('1:10, 2:6, 3:5, 4:4, 5:3, 6:2, 7:1, 8:1')
    setGameMsg(null)
    setGameModalOpen(true)
  }

  function loadGameForEdit(g: GameItem) {
    setEditingGameId(g.id)
    setName(g.name)
    setShortName(g.shortName)
    setEngineType(normalizeGameEngine(g.engineType))
    setPlatformType(normalizeGamePlatform(g.platformType))
    setRegionFocus(
      g.regionFocus === 'GLOBAL' || g.regionFocus === 'BOTH'
        ? g.regionFocus
        : 'IN'
    )
    setAccentColor(g.accentColor)
    setLogoUrl(g.logoUrl ?? '')
    setBannerUrl(g.bannerUrl ?? '')
    setGalleryUrls(g.galleryUrls ?? [])
    setTransitionAnimation(g.transitionAnimation ?? 'warp')
    setTransitionVideoUrl(g.transitionVideoUrl ?? '')
    setTransitionDurationMs(g.transitionDurationMs ?? 0)
    setVideoUrls(g.videoUrls ?? [])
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
    setGameModalOpen(true)
  }

  async function submitGame(e: React.FormEvent) {
    e.preventDefault()
    if (!platformType) {
      setGameMsg('Please select whether this game is Mobile, PC, Console, or Cross-Platform oriented.')
      return
    }
    setSavingGame(true)
    setGameMsg(null)
    try {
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
        if (
          Number.isInteger(rankNum) &&
          rankNum >= 1 &&
          !Number.isNaN(ptsNum) &&
          ptsNum >= 0
        ) {
          placementPoints[String(rankNum)] = ptsNum
        }
      }

      const payloadBody = {
        id: editingGameId,
        name,
        shortName,
        engineType,
        platformType,
        regionFocus,
        accentColor,
        logoUrl: logoUrl || null,
        bannerUrl: bannerUrl || null,
        galleryUrls,
        transitionAnimation: transitionAnimation || 'warp',
        transitionVideoUrl: transitionVideoUrl.trim() || null,
        transitionDurationMs: Number.isFinite(transitionDurationMs) ? Math.max(0, Math.min(30000, Math.round(transitionDurationMs))) : 0,
        videoUrls,
        rolesSchema,
        mapPool,
        elimPoints: Number(elimPoints) || 0,
        placementPoints:
          Object.keys(placementPoints).length > 0
            ? placementPoints
            : { '1': 10, '2': 6, '3': 5, '4': 4, '5': 3, '6': 2, '7': 1, '8': 1 },
      }

      if (returnedTask) {
        const res = await resubmitReturnedTask({
          id: returnedTask.id,
          payload: payloadBody,
          sourceUrl: returnedTask.sourceUrl,
          resubmitNote,
        })
        if (!res.ok) {
          setGameMsg(res.error ?? 'Failed to resubmit game')
          return
        }
        setReturnedTask(null)
        setResubmitNote('')
        clearReturnedReviewQueryParam()
        setBannerMsg('Game revised & resubmitted to Review Queue!')
        setGameModalOpen(false)
        router.refresh()
        return
      }

      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      })
      const data = (await res.json()) as {
        ok?: boolean
        queued?: boolean
        message?: string
        error?: string
        game?: GameItem
      }
      if (!res.ok) {
        setGameMsg(data.error ?? 'Failed to save game')
        return
      }
      if (data.queued) {
        setBannerMsg(
          data.message ?? 'Game submitted to Review Queue for Lead Approval!'
        )
        setGameModalOpen(false)
        return
      }
      if (!data.game) {
        setGameMsg('Failed to save game')
        return
      }
      const prevGame = games.find((x) => x.id === data.game!.id)
      setGames((prev) => [
        ...prev.filter((g) => g.id !== data.game!.id),
        {
          ...data.game!,
          teamCount: prevGame?.teamCount ?? 0,
          playerCount: prevGame?.playerCount ?? 0,
          tournamentCount: prevGame?.tournamentCount ?? 0,
        },
      ])
      setGameModalOpen(false)
    } finally {
      setSavingGame(false)
    }
  }

  async function submitTier(e: React.FormEvent) {
    e.preventDefault()
    setSavingTier(true)
    setTierMsg(null)
    try {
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
      setTiers((prev) => [
        ...prev.filter((t) => t.id !== data.tier!.id),
        data.tier!,
      ])
      setTierName('')
      setTierShort('')
      setTierDesc('')
      setTierModalOpen(false)
    } finally {
      setSavingTier(false)
    }
  }

  const sortedTiers = [...tiers].sort((a, b) => a.sortOrder - b.sortOrder)

  const filteredGames = useMemo(() => {
    const q = gameSearch.trim().toLowerCase()
    return games.filter((g) => {
      if (platformFilter !== 'all' && normalizeGamePlatform(g.platformType) !== platformFilter) {
        return false
      }
      if (!q) return true
      return (
        g.name.toLowerCase().includes(q) ||
        g.shortName.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q)
      )
    })
  }, [games, gameSearch, platformFilter])

  async function toggleVerifyGame(g: GameItem) {
    const next = !g.isVerified
    const res = await fetch('/api/verify-entity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType: 'game', id: g.id, verified: next }),
    })
    if (res.ok) {
      setGames((prev) =>
        prev.map((item) => (item.id === g.id ? { ...item, isVerified: next } : item))
      )
      setBannerMsg(
        next ? `Locked "${g.name}" as Verified.` : `Unlocked "${g.name}".`
      )
    }
  }

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="flex items-center justify-between rounded-xl border border-[#6B2CD9] bg-[#1A142D] px-4 py-3 text-xs font-semibold text-[#C4B5FD]">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-[#A79EC2] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tab Bar + Action CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] px-6 py-2">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'games'
                ? 'text-[#F4F1FA]'
                : 'text-[#A79EC2] hover:text-[#F4F1FA]'
            }`}
          >
            <span>Games Registry</span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'games'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'bg-[#1A142D] text-[#A79EC2]'
              }`}
            >
              {games.length}
            </span>
            {activeTab === 'games' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tiers')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'tiers'
                ? 'text-[#F4F1FA]'
                : 'text-[#A79EC2] hover:text-[#F4F1FA]'
            }`}
          >
            <span>Tournament Tiers</span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'tiers'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'bg-[#1A142D] text-[#A79EC2]'
              }`}
            >
              {tiers.length}
            </span>
            {activeTab === 'tiers' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>
        </div>

        <div className="py-2">
          {activeTab === 'games' ? (
            canManageGames && (
              <button
                type="button"
                onClick={openNewGameModal}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Game</span>
              </button>
            )
          ) : (
            canManageTiers && (
              <button
                type="button"
                onClick={() => {
                  setTierOrder(tiers.length + 1)
                  setTierMsg(null)
                  setTierModalOpen(true)
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Tier</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Games Registry Grid */}
      {activeTab === 'games' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlatformFilter('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  platformFilter === 'all'
                    ? 'bg-[#6B2CD9] text-white'
                    : 'bg-[#1A142D] text-[#A79EC2] hover:text-white'
                }`}
              >
                All ({games.length})
              </button>
              {GAME_PLATFORM_OPTIONS.map((opt) => {
                const count = games.filter(
                  (g) => normalizeGamePlatform(g.platformType) === opt.value
                ).length
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPlatformFilter(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      platformFilter === opt.value
                        ? 'bg-[#6B2CD9] text-white'
                        : 'bg-[#1A142D] text-[#A79EC2] hover:text-white'
                    }`}
                  >
                    {opt.shortLabel} ({count})
                  </button>
                )
              })}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A79EC2]" />
              <input
                type="search"
                value={gameSearch}
                onChange={(e) => setGameSearch(e.target.value)}
                placeholder="Search games or tags..."
                className="h-9 w-full rounded-lg border border-[#3B315E] bg-[#0B0816] pl-9 pr-3 text-xs text-[#F4F1FA] placeholder-[#A79EC2]/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredGames.map((g) => {
              const platformMeta = getGamePlatformMeta(g.platformType)
              return (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-xl border border-[#3B315E] bg-[#130F21] p-5 transition hover:border-[#6B2CD9]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {g.logoUrl ? (
                      <img
                        src={g.logoUrl}
                        alt={g.name}
                        className="h-12 w-12 shrink-0 rounded-lg border border-[#3B315E] bg-[#0B0816] object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#3B315E] bg-[#1A142D] font-display text-sm font-bold text-[#C4B5FD]">
                        {g.shortName}
                      </div>
                    )}
                    <div>
                      <h2 className="font-display text-lg font-bold leading-snug text-[#F4F1FA]">
                        {g.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1A142D] px-2 py-0.5 text-[11px] font-semibold text-[#C4B5FD]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: g.accentColor }}
                          />
                          {g.shortName}
                        </span>
                        <span className="rounded bg-[#22193E] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#DDD6FE]">
                          {platformMeta.shortLabel}
                        </span>
                        <span className="text-[11px] font-medium text-[#A79EC2]">
                          {g.regionFocus}
                        </span>
                        {g.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#123828] px-1.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                            <ShieldCheck className="h-3 w-3" />
                            Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-full border border-[#3B315E] bg-[#1A142D] px-2.5 py-1 text-[11px] font-semibold text-[#A79EC2]">
                    {getGameEngineMeta(g.engineType).shortLabel}
                  </span>
                </div>

                {/* Mini Stats Strip */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#3B315E] bg-[#0B0816] p-3 text-center">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                      Teams
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#F4F1FA]">
                      {g.teamCount}
                    </p>
                  </div>
                  <div className="border-x border-[#3B315E]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                      Players
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#F4F1FA]">
                      {g.playerCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                      Events
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-[#F4F1FA]">
                      {g.tournamentCount}
                    </p>
                  </div>
                </div>

                {/* Role Chips */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(g.rolesSchema ?? []).map((role) => (
                    <span
                      key={role}
                      className="rounded-md border border-[#3B315E] bg-[#1A142D] px-2 py-0.5 text-[11px] font-medium text-[#A79EC2]"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              {(g.updatedByEmail || g.createdByEmail) && (
                <p className="mt-3 truncate text-[10px] text-[#8B82A8]">
                  Updated by {g.updatedByEmail || g.createdByEmail}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#3B315E] pt-4">
                {canManageGames && (
                  <button
                    type="button"
                    onClick={() => loadGameForEdit(g)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#C4B5FD]" />
                    <span>Edit</span>
                  </button>
                )}
                {canVerify && (
                  <button
                    type="button"
                    onClick={() => toggleVerifyGame(g)}
                    title={g.isVerified ? 'Unlock Verified Game' : 'Verify & Lock Game'}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                      g.isVerified
                        ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                        : 'border-[#3B315E] bg-[#1A142D] text-[#A79EC2] hover:text-white'
                    }`}
                  >
                    {g.isVerified ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  </button>
                )}
                <Link
                  href={`/players?gameId=${g.id}`}
                  className="inline-flex h-10 items-center rounded-lg bg-[#6B2CD9] px-3 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
                >
                  + Player
                </Link>
                <Link
                  href={`/tournaments?gameId=${g.id}`}
                  className="inline-flex h-10 items-center rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 text-xs font-semibold text-[#F4F1FA] transition hover:border-[#6B2CD9]"
                >
                  + Tournament
                </Link>
                <Link
                  href={`/codex?gameId=${g.id}`}
                  className="inline-flex h-10 items-center rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
                >
                  Codex
                </Link>
                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Permanently delete game "${g.name}" and its linked records?`)) return
                      const res = await fetch(`/api/games?id=${encodeURIComponent(g.id)}`, { method: 'DELETE' })
                      if (res.ok) {
                        setGames((prev) => prev.filter((item) => item.id !== g.id))
                        router.refresh()
                      } else {
                        const data = (await res.json().catch(() => ({}))) as { error?: string }
                        alert(data.error ?? 'Failed to delete game')
                      }
                    }}
                    className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-3 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
              )
            })}
          </div>
          {filteredGames.length === 0 && (
            <div className="rounded-xl border border-[#3B315E] bg-[#130F21] px-6 py-10 text-center text-sm text-[#A79EC2]">
              No games match your current search or game type filter.
            </div>
          )}
        </div>
      )}

      {/* Tournament Tiers Table */}
      {activeTab === 'tiers' && (
        <div className="overflow-hidden rounded-xl border border-[#3B315E] bg-[#130F21]">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[#3B315E] bg-[#1A142D]">
                <tr className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  <th className="w-24 px-6 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Badge</th>
                  <th className="px-4 py-3.5">Tier Name</th>
                  <th className="px-6 py-3.5">Description</th>
                  {canDelete && (
                    <th className="px-6 py-3.5 text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B315E]">
                {sortedTiers.map((t) => (
                  <tr key={t.id} className="transition hover:bg-[#1A142D]">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-[#A79EC2]">
                      #{t.sortOrder}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1A142D] px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: t.badgeColor }}
                        />
                        {t.shortLabel}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-semibold text-[#F4F1FA]">
                      {t.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-[#A79EC2]">
                      {t.description || '—'}
                    </td>
                    {canDelete && (
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`Permanently delete tier "${t.name}"?`)) return
                            const res = await fetch(`/api/tiers?id=${encodeURIComponent(t.id)}`, { method: 'DELETE' })
                            if (res.ok) {
                              setTiers((prev) => prev.filter((item) => item.id !== t.id))
                              router.refresh()
                            } else {
                              const data = (await res.json().catch(() => ({}))) as { error?: string }
                              alert(data.error ?? 'Failed to delete tier')
                            }
                          }}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-2.5 text-xs font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Game Modal */}
      <ModalDialog
        open={gameModalOpen}
        onClose={() => {
          setGameModalOpen(false)
          setReturnedTask(null)
          clearReturnedReviewQueryParam()
        }}
        title={editingGameId ? 'Edit Game' : 'Add New Game'}
        subtitle="Configure title metadata, role schema, map pool, scoring rules, and R2 icon."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setGameModalOpen(false)
                setReturnedTask(null)
                clearReturnedReviewQueryParam()
              }}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="game-form"
              disabled={savingGame}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingGame
                ? 'Saving...'
                : returnedTask
                  ? 'Save & Resubmit'
                  : editingGameId
                    ? 'Update Game'
                    : 'Save Game'}
            </button>
          </>
        }
      >
        <form id="game-form" onSubmit={submitGame} className="space-y-4">
          <ReturnedTaskBanner
            task={returnedTask}
            resubmitNote={resubmitNote}
            onResubmitNoteChange={setResubmitNote}
          />
          <DuplicateWarningBanner
            type="game"
            query={name || shortName}
            excludeId={editingGameId}
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Full Game Name
            </label>
            <input
              required
              placeholder="e.g. Valorant"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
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
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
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
                className="h-11 w-full cursor-pointer rounded-lg border border-[#4C4075] bg-[#0B0816] p-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Game Type (Platform)
              </label>
              <select
                required
                value={platformType}
                onChange={(e) =>
                  setPlatformType((e.target.value || '') as GamePlatformType | '')
                }
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="">Select game type (PC / Mobile)...</option>
                {GAME_PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#A79EC2]">
                {platformType
                  ? getGamePlatformMeta(platformType).description
                  : 'Specify whether this esports title is Mobile-oriented, PC-oriented, Console, or Cross-Platform.'}
              </p>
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
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="IN">India Focus</option>
                <option value="BOTH">India + Global</option>
                <option value="GLOBAL">Global</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Engine
            </label>
            <select
              value={engineType}
              onChange={(e) => {
                const nextEngine = normalizeGameEngine(e.target.value)
                setEngineType(nextEngine)
                if (!editingGameId) {
                  const meta = getGameEngineMeta(nextEngine)
                  setRolesText(meta.defaultRoles.join(', '))
                  setMapsText(meta.defaultMaps.join(', '))
                }
              }}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            >
              {GAME_ENGINE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#A79EC2]">
              {getGameEngineMeta(engineType).description}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ImageUploadField
              label="Game Icon (R2)"
              value={logoUrl}
              onChange={setLogoUrl}
              folder="games"
            />
            <ImageUploadField
              label="Game Banner / Poster (R2)"
              value={bannerUrl}
              onChange={setBannerUrl}
              folder="banners"
            />
          </div>

          <GalleryUploadField
            label="Game Photo Gallery"
            value={galleryUrls}
            onChange={setGalleryUrls}
            folder="games"
          />

          <div className="space-y-3 rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Landing Page Transition Animation / Video
              </p>
              <p className="text-[11px] text-slate-400">
                Played exclusively when a visitor clicks this game on the landing page to enter its game hub.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Transition Style
              </label>
              <select
                value={transitionAnimation}
                onChange={(e) => setTransitionAnimation(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="warp">Hyperspace Warp Rings (Default)</option>
                <option value="portal">Orbital Portal Spin</option>
                <option value="slice">Tactical Diagonal Slice</option>
                <option value="glitch">Cyber Glitch Burst</option>
                <option value="video">Custom Transition Video Focus</option>
                <option value="none">Instant (No Animation)</option>
              </select>
            </div>

            <SingleVideoField
              label="Landing Transition Video (Optional)"
              value={transitionVideoUrl}
              onChange={setTransitionVideoUrl}
              folder="game-transitions"
              hint="If set, plays cleanly before loading the game hub. Leave timing on Auto (0s) below to play the entire video from start to finish."
            />

            <div className="space-y-1.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-300">
                  Transition Duration / Video Wait Time
                </label>
                <span className="font-mono text-[11px] font-bold text-indigo-300">
                  {transitionDurationMs === 0
                    ? transitionVideoUrl.trim()
                      ? 'Auto (Full Video Length)'
                      : 'Auto (1.0s Animation)'
                    : `${(transitionDurationMs / 1000).toFixed(1)}s (${transitionDurationMs}ms)`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'Auto (Full Video / 1s)', ms: 0 },
                  { label: '1.5s', ms: 1500 },
                  { label: '2.5s', ms: 2500 },
                  { label: '4.0s', ms: 4000 },
                  { label: '6.0s', ms: 6000 },
                  { label: '8.0s', ms: 8000 },
                ].map((preset) => (
                  <button
                    key={preset.ms}
                    type="button"
                    onClick={() => setTransitionDurationMs(preset.ms)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                      transitionDurationMs === preset.ms
                        ? 'border-indigo-400 bg-indigo-500/25 text-white'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <div className="flex items-center gap-1 ml-auto">
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={Number((transitionDurationMs / 1000).toFixed(1))}
                    onChange={(e) => {
                      const secs = Number.parseFloat(e.target.value)
                      setTransitionDurationMs(
                        Number.isFinite(secs)
                          ? Math.max(0, Math.min(30000, Math.round(secs * 1000)))
                          : 0
                      )
                    }}
                    className="w-16 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-right font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-400">sec</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                Set to 0s (Auto) so uploaded videos always play completely until finished; or choose exact seconds (0.5s - 30s) to customize animation or video playback time.
              </p>
            </div>
          </div>

          <VideoCollectionField
            label="Game Section Featured Videos"
            value={videoUrls}
            onChange={setVideoUrls}
            folder="game-videos"
            hint="Upload MP4/WebM clips or paste YouTube / Kick links shown inside this game's public hub."
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Valid Player Roles (comma-separated)
            </label>
            <input
              required
              value={rolesText}
              onChange={(e) => setRolesText(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Map Pool (comma-separated)
            </label>
            <input
              value={mapsText}
              onChange={(e) => setMapsText(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          {isLobbyPointsEngine(engineType) && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#3B315E] bg-[#1A142D] p-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  Points / Finish
                </label>
                <input
                  type="number"
                  min={0}
                  value={elimPoints}
                  onChange={(e) => setElimPoints(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 font-mono text-sm text-[#F4F1FA]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                  Placement Points (rank:pts)
                </label>
                <input
                  value={placementPtsText}
                  onChange={(e) => setPlacementPtsText(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 font-mono text-xs text-[#F4F1FA]"
                />
              </div>
            </div>
          )}

          {gameMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {gameMsg}
            </p>
          )}
        </form>
      </ModalDialog>

      {/* Add Tournament Tier Modal */}
      <ModalDialog
        open={tierModalOpen}
        onClose={() => setTierModalOpen(false)}
        title="Add Tournament Tier"
        subtitle="Tiers are stored in PostgreSQL and selectable across all tournaments."
        footer={
          <>
            <button
              type="button"
              onClick={() => setTierModalOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tier-form"
              disabled={savingTier}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingTier ? 'Saving...' : 'Save Tier'}
            </button>
          </>
        }
      >
        <form id="tier-form" onSubmit={submitTier} className="space-y-4">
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
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Badge Label
              </label>
              <input
                placeholder="e.g. T1"
                value={tierShort}
                onChange={(e) => setTierShort(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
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
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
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
                className="h-11 w-full cursor-pointer rounded-lg border border-[#4C4075] bg-[#0B0816] p-1"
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
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          {tierMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {tierMsg}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
