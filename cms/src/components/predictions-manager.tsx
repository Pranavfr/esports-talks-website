'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Edit3,
  ExternalLink,
  Flame,
  Gift,
  History,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Users,
  X,
  XCircle,
} from 'lucide-react'

interface TournamentTeamPreset {
  id: string
  name: string
  tag: string
  logoUrl: string | null
}

interface TournamentPlayerPreset {
  id: string
  ign: string
  role: string
  teamName: string
  photoUrl: string | null
}

interface TournamentPreset {
  id: string
  name: string
  shortName: string
  status: string
  gameId: string
  gameName: string
  teams: TournamentTeamPreset[]
  players: TournamentPlayerPreset[]
}

interface ContestOption {
  id: string
  label: string
  sublabel: string | null
  logoUrl: string | null
  votesCount: number
}

interface ContestItem {
  id: string
  title: string
  questionType: string
  mode: string
  matchLabel: string | null
  tournamentName: string | null
  rewardCoins: number
  minStake: number
  maxStake: number
  multiplier: number
  status: string
  locksAt: string
  winningOptionId: string | null
  totalVotes: number
  totalPot: number
  options: ContestOption[]
}

interface RewardItem {
  id: string
  title: string
  category: string
  coinCost: number
  description: string | null
  isActive: boolean
  stock: number | null
}

interface RedeemRequestItem {
  id: string
  userId: string
  username: string
  userName: string
  userEmail: string
  userEtCoins: number
  userTotalEarned: number
  userCorrectPicks: number
  userSettledPicks: number
  userIsBanned: boolean
  userCreatedAt: string
  rewardTitle: string
  coinCost: number
  deliveryDetail: string
  status: string
  adminNote: string | null
  createdAt: string
}

interface PredictorUserRow {
  id: string
  username: string
  name: string
  email: string
  etCoins: number
  totalEarned: number
  correctPicks: number
  settledPicks: number
  currentStreak: number
  bestStreak: number
  isBanned: boolean
  banReason: string | null
  createdAt: string
}

interface CoinTxRow {
  id: string
  userId: string
  username: string
  type: string
  amount: number
  description: string
  createdAt: string
}

export interface CmsPredictionsDashboardData {
  stats: {
    openMarkets: number
    lockedMarkets: number
    settledMarkets: number
    pendingRedeems: number
    pendingRedeemCoins: number
    circulatingCoins: number
    totalUsers: number
    bannedUsers: number
    totalStakedOpenPot: number
    totalVotes: number
  }
  contests: ContestItem[]
  tournaments: TournamentPreset[]
  rewards: RewardItem[]
  redeemRequests: RedeemRequestItem[]
  users: PredictorUserRow[]
  recentTransactions: CoinTxRow[]
}

interface DraftOption {
  label: string
  sublabel: string
  logoUrl: string | null
  teamId?: string | null
  playerId?: string | null
}

const QUESTION_TEMPLATES = [
  { type: 'drop_fight', label: 'Drop Fight', title: 'Who wins the Drop Fight?', target: 'teams' },
  { type: 'match_winner', label: 'Match WWCD', title: 'Who wins the Chicken Dinner (WWCD)?', target: 'teams' },
  { type: 'table_topper', label: 'Day #1 Table', title: 'Which team tops the table today?', target: 'teams' },
  { type: 'match_mvp', label: 'Match MVP', title: 'Who will be the Match MVP?', target: 'players' },
  { type: 'day_mvp', label: 'Day MVP', title: 'Who will be MVP of the Day?', target: 'players' },
  { type: 'tournament_winner', label: 'Champion', title: 'Who wins the Tournament?', target: 'teams' },
] as const

type TabId = 'markets' | 'launch' | 'redeems' | 'rewards' | 'users'

export function PredictionsManager({
  initialData,
}: {
  initialData: CmsPredictionsDashboardData
}) {
  const [data, setData] = useState<CmsPredictionsDashboardData>(initialData)
  const [tab, setTab] = useState<TabId>('markets')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)

  // Markets filter
  const [marketFilter, setMarketFilter] = useState<'all' | 'open' | 'locked' | 'settled'>('all')
  const [marketSearch, setMarketSearch] = useState('')
  const [selectedWinnerByContest, setSelectedWinnerByContest] = useState<Record<string, string>>({})

  // Confirmation modals (critical for real-money safety!)
  const [confirmSettle, setConfirmSettle] = useState<{
    contest: ContestItem
    option: ContestOption
  } | null>(null)
  const [confirmVoid, setConfirmVoid] = useState<ContestItem | null>(null)
  const [editLockModal, setEditLockModal] = useState<{
    contest: ContestItem
    value: string
  } | null>(null)

  function toLocalDateTimeInput(iso: string) {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  function addMinutesToLocalInput(mins: number) {
    return toLocalDateTimeInput(new Date(Date.now() + mins * 60_000).toISOString())
  }

  // Launch Market Composer
  const [tournamentId, setTournamentId] = useState<string>(initialData.tournaments[0]?.id ?? '')
  const [questionType, setQuestionType] = useState('match_winner')
  const [title, setTitle] = useState('')
  const [matchLabel, setMatchLabel] = useState('')
  const [mode, setMode] = useState<'standard' | 'jackpot'>('standard')
  const [rewardCoins, setRewardCoins] = useState(100)
  const [minStake, setMinStake] = useState(50)
  const [maxStake, setMaxStake] = useState(500)
  const [multiplier, setMultiplier] = useState(2)
  const [lockMode, setLockMode] = useState<'preset' | 'custom'>('preset')
  const [lockMinutes, setLockMinutes] = useState(15)
  const [customLockIso, setCustomLockIso] = useState('')
  const [options, setOptions] = useState<DraftOption[]>([])
  const [customOptLabel, setCustomOptLabel] = useState('')

  // Redeem modal (proof note / rejection reason)
  const [redeemModal, setRedeemModal] = useState<{
    req: RedeemRequestItem
    action: 'fulfilled' | 'rejected'
  } | null>(null)
  const [redeemNote, setRedeemNote] = useState('')

  // Rewards form
  const [rewardTitle, setRewardTitle] = useState('')
  const [rewardCategory, setRewardCategory] = useState('voucher')
  const [rewardCost, setRewardCost] = useState(1000)
  const [rewardStock, setRewardStock] = useState('')
  const [rewardDesc, setRewardDesc] = useState('')
  const [editReward, setEditReward] = useState<RewardItem | null>(null)

  // Users & Fraud Control
  const [userSearch, setUserSearch] = useState('')
  const [adjustModal, setAdjustModal] = useState<PredictorUserRow | null>(null)
  const [adjustAmount, setAdjustAmount] = useState(0)
  const [adjustReason, setAdjustReason] = useState('')
  const [banModal, setBanModal] = useState<PredictorUserRow | null>(null)
  const [banReason, setBanReason] = useState('')

  const selectedTournament = data.tournaments.find((t) => t.id === tournamentId) ?? null

  function notify(text: string, error = false) {
    setToast({ text, error })
    setTimeout(() => setToast(null), 4500)
  }

  async function refresh() {
    const res = await fetch('/api/predictions', { cache: 'no-store' })
    if (res.ok) {
      setData((await res.json()) as CmsPredictionsDashboardData)
    }
  }

  async function postAction(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true)
    try {
      const res = await fetch('/api/predictions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'Action failed')
      await refresh()
      notify(successMsg)
      return true
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Something went wrong', true)
      return false
    } finally {
      setBusy(false)
    }
  }

  function applyTemplate(tpl: (typeof QUESTION_TEMPLATES)[number]) {
    setQuestionType(tpl.type)
    const prefix = selectedTournament ? `${selectedTournament.shortName || selectedTournament.name}: ` : ''
    setTitle(`${prefix}${tpl.title}`)
    if (selectedTournament && options.length === 0) {
      if (tpl.target === 'teams' && selectedTournament.teams.length > 0) {
        setOptions(
          selectedTournament.teams.slice(0, 8).map((tm) => ({
            label: tm.name,
            sublabel: tm.tag,
            logoUrl: tm.logoUrl,
            teamId: tm.id,
          }))
        )
      } else if (tpl.target === 'players' && selectedTournament.players.length > 0) {
        setOptions(
          selectedTournament.players.slice(0, 8).map((pl) => ({
            label: pl.ign,
            sublabel: `${pl.teamName} · ${pl.role}`,
            logoUrl: pl.photoUrl,
            playerId: pl.id,
          }))
        )
      }
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || options.length < 2) {
      notify('Enter a question title and at least 2 options.', true)
      return
    }
    const locksAt =
      lockMode === 'custom' && customLockIso
        ? new Date(customLockIso).toISOString()
        : new Date(Date.now() + lockMinutes * 60_000).toISOString()

    const ok = await postAction(
      {
        action: 'create_contest',
        tournamentId: tournamentId || null,
        gameId: selectedTournament?.gameId ?? null,
        title,
        questionType,
        mode,
        matchLabel: matchLabel || null,
        rewardCoins,
        minStake,
        maxStake,
        multiplier,
        locksAt,
        options,
      },
      'Market published live to /predictions!'
    )
    if (ok) {
      setTitle('')
      setMatchLabel('')
      setOptions([])
      setTab('markets')
    }
  }

  const filteredMarkets = useMemo(() => {
    const q = marketSearch.trim().toLowerCase()
    return data.contests.filter((c) => {
      if (marketFilter === 'open' && c.status !== 'open') return false
      if (marketFilter === 'locked' && c.status !== 'locked') return false
      if (marketFilter === 'settled' && c.status !== 'settled' && c.status !== 'void') return false
      if (q) {
        const hay = `${c.title} ${c.tournamentName ?? ''} ${c.matchLabel ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [data.contests, marketFilter, marketSearch])

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return data.users
    return data.users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    )
  }, [data.users, userSearch])

  return (
    <div className="space-y-5 text-white">
      {/* HEADER + KPI STRIP */}
      <header className="rounded-2xl border border-white/10 bg-[#120E21] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-violet-300 uppercase">
              Free-to-Play Fantasy &amp; Rewards Operations
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold">
              Predictions &amp; ET Coins Studio
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://www.esportstalks.com/predictions"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white"
            >
              View Live Arena
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              Sync
            </button>
            <button
              type="button"
              onClick={() => setTab('launch')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-violet-500"
            >
              <Plus className="h-4 w-4" />
              New Market
            </button>
          </div>
        </div>

        {/* 6 FINANCIAL SAFETY KPI CARDS */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
            <p className="font-mono text-[10px] text-emerald-200/80 uppercase">Open Live</p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
              {data.stats.openMarkets}
            </p>
          </div>
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
            <p className="font-mono text-[10px] text-amber-200/80 uppercase">Awaiting Result</p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-amber-300 tabular-nums">
              {data.stats.lockedMarkets}
            </p>
          </div>
          <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-3">
            <p className="font-mono text-[10px] text-rose-200/80 uppercase">Pending Redeems</p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-rose-300 tabular-nums">
              {data.stats.pendingRedeems}{' '}
              <span className="text-[11px] font-bold text-rose-200/75">
                ({data.stats.pendingRedeemCoins} ET)
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B0814] p-3">
            <p className="font-mono text-[10px] text-white/50 uppercase">Coins In Wallets</p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-amber-300 tabular-nums">
              {data.stats.circulatingCoins.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B0814] p-3">
            <p className="font-mono text-[10px] text-white/50 uppercase">Open Jackpot Pot</p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-violet-300 tabular-nums">
              {data.stats.totalStakedOpenPot.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B0814] p-3">
            <p className="font-mono text-[10px] text-white/50 uppercase">Predictors</p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-white tabular-nums">
              {data.stats.totalUsers}
              {data.stats.bannedUsers > 0 && (
                <span className="ml-1.5 text-[10px] font-bold text-rose-400">
                  {data.stats.bannedUsers} banned
                </span>
              )}
            </p>
          </div>
        </div>
      </header>

      {/* CLEAN 5-TAB NAVIGATION */}
      <nav className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-xl border border-white/10 bg-[#120E21] p-1.5">
        {(
          [
            { id: 'markets', label: `Markets (${data.contests.length})`, icon: Trophy },
            { id: 'launch', label: 'Launch Market', icon: Sparkles },
            {
              id: 'redeems',
              label: `Redeem Queue`,
              badge: data.stats.pendingRedeems,
              icon: Gift,
            },
            { id: 'rewards', label: `Rewards Store (${data.rewards.length})`, icon: Coins },
            { id: 'users', label: `Users & Ledger (${data.users.length})`, icon: Users },
          ] as const
        ).map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'text-white/65 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {'badge' in t && t.badge > 0 && (
                <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0B0814]">
                  {t.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {toast && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-bold ${
            toast.error
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ==================== TAB 1: MARKETS ==================== */}
      {tab === 'markets' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#120E21] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'open', label: `Open (${data.stats.openMarkets})` },
                  { id: 'locked', label: `Locked (${data.stats.lockedMarkets})` },
                  { id: 'settled', label: `Settled / Void (${data.stats.settledMarkets})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMarketFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    marketFilter === f.id
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-white/65 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={marketSearch}
                onChange={(e) => setMarketSearch(e.target.value)}
                placeholder="Search market or tournament..."
                className="w-full rounded-lg border border-white/10 bg-[#0B0814] py-1.5 pr-3 pl-8 text-xs text-white"
              />
            </div>
          </div>

          {filteredMarkets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#120E21]/60 p-10 text-center">
              <p className="text-sm font-bold text-white/80">No markets found</p>
              <button
                type="button"
                onClick={() => setTab('launch')}
                className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-xs font-bold text-white"
              >
                + Launch Your First Market
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMarkets.map((c) => {
                const selectedWinId = selectedWinnerByContest[c.id] ?? ''
                const selectedWinOpt = c.options.find((o) => o.id === selectedWinId) ?? null
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-white/10 bg-[#120E21] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              c.status === 'open'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : c.status === 'locked'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : c.status === 'settled'
                                    ? 'bg-violet-600 text-white'
                                    : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {c.status}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              c.mode === 'jackpot'
                                ? 'bg-amber-400 text-[#0B0814]'
                                : 'bg-white/10 text-violet-300'
                            }`}
                          >
                            {c.mode === 'jackpot'
                              ? `Jackpot ${c.multiplier}x · Pot ${c.totalPot}`
                              : `Free · +${c.rewardCoins} ET`}
                          </span>
                          {c.tournamentName && (
                            <span className="text-xs text-white/50">{c.tournamentName}</span>
                          )}
                          {c.matchLabel && (
                            <span className="text-xs text-violet-300">· {c.matchLabel}</span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-base font-extrabold text-white">{c.title}</h3>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-white/60">
                        <span>{c.totalVotes} picks</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(c.locksAt).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {c.options.map((o) => {
                        const isWinner = c.winningOptionId === o.id
                        return (
                          <div
                            key={o.id}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                              isWinner
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : 'border-white/8 bg-[#0B0814]'
                            }`}
                          >
                            <span className="truncate font-semibold">
                              {o.label}
                              {isWinner ? ' ✓' : ''}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-white/50">
                              {o.votesCount}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      {c.status === 'open' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            postAction({ action: 'lock_contest', contestId: c.id }, 'Market locked!')
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Lock Now
                        </button>
                      )}
                      {c.status === 'locked' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            postAction(
                              { action: 'reopen_contest', contestId: c.id, extendMinutes: 15 },
                              'Market reopened for +15 mins!'
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                        >
                          <Unlock className="h-3.5 w-3.5" />
                          Reopen +15m
                        </button>
                      )}
                      {(c.status === 'open' || c.status === 'locked') && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setEditLockModal({
                              contest: c,
                              value: toLocalDateTimeInput(c.locksAt),
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 py-1.5 text-xs font-bold text-violet-200 hover:bg-violet-500/25"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Custom Time
                        </button>
                      )}

                      {(c.status === 'open' || c.status === 'locked') && (
                        <>
                          <select
                            value={selectedWinId}
                            onChange={(e) =>
                              setSelectedWinnerByContest((prev) => ({
                                ...prev,
                                [c.id]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-white/12 bg-[#0B0814] px-2.5 py-1.5 text-xs text-white"
                          >
                            <option value="">Pick winner to settle...</option>
                            {c.options.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.label} ({o.votesCount} picks)
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busy || !selectedWinOpt}
                            onClick={() => {
                              if (selectedWinOpt) {
                                setConfirmSettle({ contest: c, option: selectedWinOpt })
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
                          >
                            <Trophy className="h-3.5 w-3.5" />
                            Settle &amp; Pay
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmVoid(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Void &amp; Refund
                          </button>
                        </>
                      )}

                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            postAction(
                              { action: 'duplicate_contest', contestId: c.id },
                              'Market cloned! Update match label if needed.'
                            )
                          }
                          title="Duplicate for next match"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/75 hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Clone
                        </button>
                        {c.totalVotes === 0 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              postAction(
                                { action: 'delete_contest', contestId: c.id },
                                'Unused market deleted.'
                              )
                            }
                            title="Delete unused market"
                            className="inline-flex items-center rounded-lg border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: LAUNCH MARKET ==================== */}
      {tab === 'launch' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <form
            onSubmit={handlePublish}
            className="space-y-4 rounded-2xl border border-white/10 bg-[#120E21] p-5"
          >
            <div>
              <h2 className="text-lg font-extrabold">Create &amp; Publish Live Market</h2>
              <p className="text-xs text-white/55">
                Pick a tournament to auto-load its roster. Markets go live immediately on `/predictions`.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-mono text-[10px] font-bold text-white/55 uppercase">
                  Tournament
                </label>
                <select
                  value={tournamentId}
                  onChange={(e) => {
                    setTournamentId(e.target.value)
                    setOptions([])
                  }}
                  className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Standalone / Any Game</option>
                  {data.tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.gameName}] {t.name} ({t.teams.length} teams · {t.players.length} players)
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <p className="mb-1.5 font-mono text-[10px] font-bold text-white/55 uppercase">
                  1-Click Template
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUESTION_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.type}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                        questionType === tpl.type
                          ? 'border-violet-500 bg-violet-600 text-white'
                          : 'border-white/10 bg-white/5 text-white/70 hover:text-white'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-mono text-[10px] font-bold text-white/55 uppercase">
                  Question Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Match 3 Erangel — Who gets WWCD?"
                  className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold text-white/55 uppercase">
                  Match / Day Tag
                </label>
                <input
                  type="text"
                  value={matchLabel}
                  onChange={(e) => setMatchLabel(e.target.value)}
                  placeholder="e.g. Day 2 · Match 4"
                  className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-mono text-[10px] font-bold text-white/55 uppercase">
                    Lock Time
                  </label>
                  <button
                    type="button"
                    onClick={() => setLockMode(lockMode === 'preset' ? 'custom' : 'preset')}
                    className="font-mono text-[10px] font-bold text-violet-300 hover:underline"
                  >
                    {lockMode === 'preset' ? 'Custom Date' : 'Quick Timer'}
                  </button>
                </div>
                {lockMode === 'preset' ? (
                  <select
                    value={lockMinutes}
                    onChange={(e) => {
                      if (e.target.value === 'custom') {
                        setLockMode('custom')
                        if (!customLockIso) setCustomLockIso(addMinutesToLocalInput(lockMinutes || 60))
                        return
                      }
                      setLockMinutes(Number(e.target.value))
                    }}
                    className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
                  >
                    <option value={5}>5 minutes</option>
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={180}>3 hours</option>
                    <option value={1440}>24 hours</option>
                    <option value={4320}>3 days</option>
                    <option value="custom">Custom date &amp; time…</option>
                  </select>
                ) : (
                  <input
                    type="datetime-local"
                    value={customLockIso}
                    onChange={(e) => setCustomLockIso(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
                  />
                )}
              </div>
            </div>

            {/* Entry & Coin Payout Settings */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#0B0814] p-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('standard')}
                  className={`rounded-lg py-2 text-xs font-extrabold transition ${
                    mode === 'standard'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white/5 text-white/60'
                  }`}
                >
                  Free Entry (+Reward Coins)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('jackpot')}
                  className={`rounded-lg py-2 text-xs font-extrabold transition ${
                    mode === 'jackpot'
                      ? 'bg-amber-400 text-[#0B0814]'
                      : 'bg-white/5 text-white/60'
                  }`}
                >
                  Jackpot (Stake Earned Coins)
                </button>
              </div>
              {mode === 'standard' ? (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-white/65">ET Coins awarded per winning user</span>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={rewardCoins}
                    onChange={(e) => setRewardCoins(Number(e.target.value))}
                    className="w-28 rounded-lg border border-white/15 bg-[#120E21] px-3 py-1.5 text-right font-mono text-sm font-bold text-emerald-300"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-white/50">Min Stake</label>
                    <input
                      type="number"
                      min={10}
                      value={minStake}
                      onChange={(e) => setMinStake(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/15 bg-[#120E21] px-2.5 py-1.5 font-mono text-sm font-bold text-amber-300"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-white/50">Max Stake</label>
                    <input
                      type="number"
                      min={20}
                      value={maxStake}
                      onChange={(e) => setMaxStake(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/15 bg-[#120E21] px-2.5 py-1.5 font-mono text-sm font-bold text-amber-300"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-white/50">Multiplier</label>
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={multiplier}
                      onChange={(e) => setMultiplier(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/15 bg-[#120E21] px-2.5 py-1.5 font-mono text-sm font-bold text-emerald-300"
                    />
                  </div>
                </div>
              )}
              <p className="font-mono text-[10px] text-amber-200/80">
                Max liability tip: keep Free rewards conservative (50–200 ET) and Jackpot multipliers at 2x–3x.
              </p>
            </div>

            {/* Roster Quick-Pick */}
            {selectedTournament && (selectedTournament.teams.length > 0 || selectedTournament.players.length > 0) && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#0B0814] p-4">
                {selectedTournament.teams.length > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-violet-300 uppercase">
                        Teams ({selectedTournament.teams.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOptions(
                            selectedTournament.teams.map((tm) => ({
                              label: tm.name,
                              sublabel: tm.tag,
                              logoUrl: tm.logoUrl,
                              teamId: tm.id,
                            }))
                          )
                        }
                        className="text-[11px] font-bold text-emerald-300 hover:underline"
                      >
                        Load All Teams
                      </button>
                    </div>
                    <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                      {selectedTournament.teams.map((tm) => (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => {
                            if (options.some((o) => o.teamId === tm.id)) return
                            setOptions((prev) => [
                              ...prev,
                              { label: tm.name, sublabel: tm.tag, logoUrl: tm.logoUrl, teamId: tm.id },
                            ])
                          }}
                          className="rounded border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold hover:border-violet-400"
                        >
                          + {tm.tag || tm.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {selectedTournament.players.length > 0 && (
                  <div>
                    <span className="mb-1.5 block font-mono text-[10px] font-bold text-emerald-300 uppercase">
                      Players ({selectedTournament.players.length})
                    </span>
                    <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                      {selectedTournament.players.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            if (options.some((o) => o.playerId === pl.id)) return
                            setOptions((prev) => [
                              ...prev,
                              {
                                label: pl.ign,
                                sublabel: `${pl.teamName} · ${pl.role}`,
                                logoUrl: pl.photoUrl,
                                playerId: pl.id,
                              },
                            ])
                          }}
                          className="rounded border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold hover:border-emerald-400"
                        >
                          + {pl.ign}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Custom Option + Selected */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customOptLabel}
                  onChange={(e) => setCustomOptLabel(e.target.value)}
                  placeholder="Add custom option (e.g. Over 12 Kills / Under 12 Kills)..."
                  className="flex-1 rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customOptLabel.trim()) return
                    setOptions((prev) => [...prev, { label: customOptLabel.trim(), sublabel: '', logoUrl: null }])
                    setCustomOptLabel('')
                  }}
                  className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
                >
                  + Add
                </button>
              </div>
              {options.length > 0 && (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {options.map((o, idx) => (
                    <div
                      key={`${o.label}-${idx}`}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0B0814] px-3 py-1.5 text-xs"
                    >
                      <span className="truncate font-semibold">{o.label}</span>
                      <button
                        type="button"
                        onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-white/45 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-violet-600 py-3 text-sm font-extrabold text-white hover:bg-violet-500 disabled:opacity-50"
            >
              {busy ? 'Publishing...' : 'Publish Market Live'}
            </button>
          </form>

          {/* LIVE PREVIEW CARD */}
          <aside className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-[#120E21] p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                Live Arena Preview
              </p>
              <div className="mt-3 rounded-xl border border-white/10 bg-[#090A0F] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-white/50 uppercase">
                    {selectedTournament?.shortName || 'ESPORTS'}
                    {matchLabel ? ` · ${matchLabel}` : ''}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                      mode === 'jackpot'
                        ? 'bg-amber-400 text-[#090A0F]'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {mode === 'jackpot' ? `${multiplier}x Pot` : `+${rewardCoins} ET`}
                  </span>
                </div>
                <p className="mt-2 font-heading text-sm font-extrabold text-white">
                  {title || 'Your prediction question appears here...'}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  {(options.length > 0 ? options : [{ label: 'Team / Player A' }, { label: 'Team / Player B' }])
                    .slice(0, 4)
                    .map((o, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-white/10 bg-[#11131C] px-2.5 py-2 text-xs font-bold text-white/85"
                      >
                        {o.label}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 3: REDEEM QUEUE (ANTI-FRAUD) ==================== */}
      {tab === 'redeems' && (
        <div className="space-y-3">
          {data.redeemRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#120E21]/60 p-10 text-center text-sm text-white/55">
              No redeem requests yet.
            </div>
          ) : (
            data.redeemRequests.map((r) => {
              const acc =
                r.userSettledPicks > 0
                  ? Math.round((r.userCorrectPicks / r.userSettledPicks) * 100)
                  : 0
              const lowSampleRisk = r.userSettledPicks < 2
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-white/10 bg-[#120E21] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            r.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-300'
                              : r.status === 'fulfilled'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {r.status}
                        </span>
                        <span className="font-bold text-white">{r.rewardTitle}</span>
                        <span className="font-mono text-xs font-extrabold text-amber-300">
                          {r.coinCost} ET Coins
                        </span>
                        {r.userIsBanned && (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 uppercase">
                            <ShieldAlert className="h-3 w-3" />
                            Banned User
                          </span>
                        )}
                        {lowSampleRisk && r.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 uppercase">
                            <AlertTriangle className="h-3 w-3" />
                            Review History
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-white/75">
                        <strong>@{r.username}</strong> ({r.userName} · {r.userEmail}) · Delivery:{' '}
                        <strong className="text-violet-300">{r.deliveryDetail}</strong>
                      </p>
                      <p className="font-mono text-[11px] text-white/50">
                        Account check: {r.userCorrectPicks}/{r.userSettledPicks} wins ({acc}%) · Lifetime earned: {r.userTotalEarned} ET · Balance now: {r.userEtCoins} ET
                      </p>
                      {r.adminNote && (
                        <p className="font-mono text-[11px] text-emerald-300">
                          Note/Proof: {r.adminNote}
                        </p>
                      )}
                    </div>

                    {r.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRedeemModal({ req: r, action: 'fulfilled' })
                            setRedeemNote('')
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Fulfill
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRedeemModal({ req: r, action: 'rejected' })
                            setRedeemNote('')
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject &amp; Refund
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ==================== TAB 4: REWARDS STORE ==================== */}
      {tab === 'rewards' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (!rewardTitle.trim()) return
              const ok = await postAction(
                {
                  action: 'create_reward',
                  title: rewardTitle,
                  category: rewardCategory,
                  coinCost: rewardCost,
                  stock: rewardStock === '' ? null : Number(rewardStock),
                  description: rewardDesc,
                },
                'Reward added to store!'
              )
              if (ok) {
                setRewardTitle('')
                setRewardStock('')
                setRewardDesc('')
              }
            }}
            className="space-y-3 rounded-2xl border border-white/10 bg-[#120E21] p-5"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Gift className="h-4 w-4 text-amber-300" />
              Add Reward Item
            </h2>
            <input
              type="text"
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="e.g. Google Play ₹250 Voucher"
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={rewardCategory}
                onChange={(e) => setRewardCategory(e.target.value)}
                className="rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
              >
                <option value="voucher">Voucher</option>
                <option value="gaming">Gaming / RP</option>
                <option value="cash">UPI / Cash</option>
                <option value="merch">Merch</option>
              </select>
              <input
                type="number"
                min={50}
                step={50}
                value={rewardCost}
                onChange={(e) => setRewardCost(Number(e.target.value))}
                placeholder="Coin Cost"
                className="rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 font-mono text-sm font-bold text-amber-300"
              />
            </div>
            <input
              type="number"
              min={0}
              value={rewardStock}
              onChange={(e) => setRewardStock(e.target.value)}
              placeholder="Stock cap (blank = unlimited)"
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <textarea
              value={rewardDesc}
              onChange={(e) => setRewardDesc(e.target.value)}
              rows={2}
              placeholder="Delivery rules & details..."
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-extrabold text-white hover:bg-violet-500"
            >
              Add Reward
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.rewards.map((rw) => (
              <div
                key={rw.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 ${
                  rw.isActive
                    ? 'border-white/10 bg-[#120E21]'
                    : 'border-white/5 bg-[#120E21]/50 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-300 uppercase">
                      {rw.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-amber-300">
                      <Coins className="h-3.5 w-3.5" />
                      {rw.coinCost}
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold text-white">{rw.title}</h3>
                  {rw.description && <p className="mt-1 text-xs text-white/60">{rw.description}</p>}
                  <p className="mt-2 font-mono text-[10px] text-white/45">
                    Stock: {rw.stock === null ? 'Unlimited' : rw.stock} ·{' '}
                    {rw.isActive ? 'Live' : 'Paused'}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditReward({ ...rw })}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/10"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      postAction(
                        { action: 'update_reward', rewardId: rw.id, isActive: !rw.isActive },
                        rw.isActive ? 'Reward paused.' : 'Reward resumed.'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/10"
                  >
                    {rw.isActive ? <PauseCircle className="h-3 w-3" /> : <PlayCircle className="h-3 w-3" />}
                    {rw.isActive ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      postAction({ action: 'delete_reward', rewardId: rw.id }, 'Reward deleted.')
                    }
                    className="ml-auto rounded-lg bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: USERS & COIN AUDIT LEDGER ==================== */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#120E21] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold">Predictor Accounts &amp; Anti-Cheat</h2>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search @id or email..."
                className="w-56 rounded-lg border border-white/12 bg-[#0B0814] px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-white/10 font-mono text-[10px] text-white/50 uppercase">
                  <tr>
                    <th className="py-2 pr-3">User</th>
                    <th className="py-2 pr-3 text-right">Balance</th>
                    <th className="py-2 pr-3 text-right">W/S</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.03]">
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-white">@{u.username}</p>
                        <p className="text-[11px] text-white/45">{u.email}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono font-extrabold text-amber-300 tabular-nums">
                        {u.etCoins}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-white/75 tabular-nums">
                        {u.correctPicks}/{u.settledPicks}
                      </td>
                      <td className="py-2.5 pr-3">
                        {u.isBanned ? (
                          <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 uppercase">
                            Banned
                          </span>
                        ) : (
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 uppercase">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustModal(u)
                              setAdjustAmount(0)
                              setAdjustReason('')
                            }}
                            className="rounded bg-white/5 px-2 py-1 font-mono text-[10px] font-bold text-amber-300 hover:bg-white/10"
                          >
                            ± Coins
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (u.isBanned) {
                                postAction(
                                  { action: 'ban_user', userId: u.id, isBanned: false },
                                  `Unbanned @${u.username}`
                                )
                              } else {
                                setBanModal(u)
                                setBanReason('')
                              }
                            }}
                            className={`rounded px-2 py-1 font-mono text-[10px] font-bold ${
                              u.isBanned
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {u.isBanned ? 'Unban' : 'Ban'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Ledger */}
          <div className="rounded-2xl border border-white/10 bg-[#120E21] p-4">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold">
              <History className="h-4 w-4 text-violet-300" />
              Recent Coin Audit Ledger
            </h2>
            <div className="max-h-[480px] space-y-1.5 overflow-y-auto pr-1">
              {data.recentTransactions.length === 0 ? (
                <p className="py-6 text-center text-xs text-white/45">No coin movements yet.</p>
              ) : (
                data.recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-2 rounded-lg bg-[#0B0814] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white/90">{tx.description}</p>
                      <p className="font-mono text-[10px] text-white/45">
                        @{tx.username} · {tx.type} · {new Date(tx.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono font-extrabold tabular-nums ${
                        tx.amount >= 0 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CONFIRM SETTLE MODAL ==================== */}
      {confirmSettle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-400/35 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Flame className="h-5 w-5 text-emerald-400" />
              Confirm Settlement &amp; Payout
            </h3>
            <p className="mt-2 text-xs text-white/75">
              This action is <strong>irreversible</strong> and will immediately credit ET Coins to all winning wallets.
            </p>
            <div className="mt-3 space-y-1.5 rounded-xl bg-[#0B0814] p-3 text-xs">
              <p><span className="text-white/50">Market:</span> <strong>{confirmSettle.contest.title}</strong></p>
              <p><span className="text-white/50">Winner:</span> <strong className="text-emerald-300">{confirmSettle.option.label}</strong></p>
              <p><span className="text-white/50">Winning Users:</span> <strong>{confirmSettle.option.votesCount}</strong> of {confirmSettle.contest.totalVotes}</p>
              {confirmSettle.contest.mode === 'standard' && (
                <p>
                  <span className="text-white/50">Total Mint:</span>{' '}
                  <strong className="text-amber-300">
                    {confirmSettle.option.votesCount * confirmSettle.contest.rewardCoins} ET Coins
                  </strong>
                </p>
              )}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSettle(null)}
                className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await postAction(
                    {
                      action: 'settle_contest',
                      contestId: confirmSettle.contest.id,
                      winningOptionId: confirmSettle.option.id,
                    },
                    'Market settled & ET Coins credited!'
                  )
                  setConfirmSettle(null)
                }}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                Confirm &amp; Pay Coins
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CONFIRM VOID MODAL ==================== */}
      {confirmVoid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-400/35 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="text-lg font-extrabold text-white">Void Market &amp; Refund?</h3>
            <p className="mt-2 text-xs text-white/75">
              <strong>{confirmVoid.title}</strong> will be marked Void. Any ET Coins staked on Jackpot picks ({confirmVoid.totalPot} ET) will be automatically refunded. Streaks are preserved.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmVoid(null)} className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await postAction(
                    { action: 'void_contest', contestId: confirmVoid.id },
                    'Market voided & stakes refunded!'
                  )
                  setConfirmVoid(null)
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
              >
                Void &amp; Refund
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== REDEEM FULFILL/REJECT MODAL ==================== */}
      {redeemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="text-lg font-extrabold text-white">
              {redeemModal.action === 'fulfilled' ? 'Mark Reward Fulfilled' : 'Reject & Refund Coins'}
            </h3>
            <p className="mt-1 text-xs text-white/70">
              @{redeemModal.req.username} · {redeemModal.req.rewardTitle} ({redeemModal.req.coinCost} ET)
            </p>
            <textarea
              value={redeemNote}
              onChange={(e) => setRedeemNote(e.target.value)}
              rows={3}
              placeholder={
                redeemModal.action === 'fulfilled'
                  ? 'Record voucher code / UPI UTR / proof note...'
                  : 'Reason for rejection (coins will auto-refund)...'
              }
              className="mt-3 w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRedeemModal(null)} className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await postAction(
                    {
                      action: 'resolve_redeem',
                      requestId: redeemModal.req.id,
                      status: redeemModal.action,
                      adminNote: redeemNote,
                    },
                    redeemModal.action === 'fulfilled'
                      ? 'Reward marked fulfilled!'
                      : 'Request rejected & ET Coins refunded!'
                  )
                  setRedeemModal(null)
                }}
                className={`rounded-lg px-4 py-2 text-xs font-extrabold text-white ${
                  redeemModal.action === 'fulfilled' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                {redeemModal.action === 'fulfilled' ? 'Confirm Fulfilled' : 'Reject & Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EDIT REWARD MODAL ==================== */}
      {editReward && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="text-lg font-extrabold">Edit Reward</h3>
            <input
              type="text"
              value={editReward.title}
              onChange={(e) => setEditReward({ ...editReward, title: e.target.value })}
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={50}
                value={editReward.coinCost}
                onChange={(e) => setEditReward({ ...editReward, coinCost: Number(e.target.value) })}
                className="rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 font-mono text-sm text-amber-300"
              />
              <input
                type="number"
                min={0}
                value={editReward.stock ?? ''}
                onChange={(e) =>
                  setEditReward({
                    ...editReward,
                    stock: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Unlimited"
                className="rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
              />
            </div>
            <textarea
              value={editReward.description ?? ''}
              onChange={(e) => setEditReward({ ...editReward, description: e.target.value })}
              rows={2}
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditReward(null)} className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await postAction(
                    {
                      action: 'update_reward',
                      rewardId: editReward.id,
                      title: editReward.title,
                      coinCost: editReward.coinCost,
                      stock: editReward.stock,
                      description: editReward.description,
                    },
                    'Reward updated!'
                  )
                  setEditReward(null)
                }}
                className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-extrabold text-white"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ADJUST COINS MODAL ==================== */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="text-lg font-extrabold">Adjust ET Coins · @{adjustModal.username}</h3>
            <p className="font-mono text-xs text-amber-300">Current Balance: {adjustModal.etCoins} ET</p>
            <input
              type="number"
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(Number(e.target.value))}
              placeholder="e.g. 100 or -50"
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 font-mono text-sm text-white"
            />
            <input
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="Mandatory audit reason..."
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustModal(null)} className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await postAction(
                    {
                      action: 'adjust_coins',
                      userId: adjustModal.id,
                      amount: adjustAmount,
                      reason: adjustReason,
                    },
                    'Coins adjusted & logged in audit ledger!'
                  )
                  if (ok) setAdjustModal(null)
                }}
                className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-extrabold text-[#0B0814]"
              >
                Apply Adjustment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== BAN USER MODAL ==================== */}
      {banModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-rose-500/35 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-rose-300">
              <Ban className="h-5 w-5" />
              Restrict Account · @{banModal.username}
            </h3>
            <p className="text-xs text-white/70">
              Banned users cannot lock predictions or submit reward redemptions.
            </p>
            <input
              type="text"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Reason (e.g. Multiple accounts / suspicious activity)"
              className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBanModal(null)} className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await postAction(
                    { action: 'ban_user', userId: banModal.id, isBanned: true, banReason },
                    `Restricted @${banModal.username}`
                  )
                  if (ok) setBanModal(null)
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-extrabold text-white"
              >
                Confirm Ban
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CUSTOM LOCK TIME MODAL ==================== */}
      {editLockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-violet-500/35 bg-[#120E21] p-5 shadow-2xl">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-violet-200">
              <Clock className="h-5 w-5" />
              Set Custom Lock Time
            </h3>
            <p className="text-xs text-white/70">
              {editLockModal.contest.title}
            </p>
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold text-white/55 uppercase">
                Quick Extend From Now
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '+15m', mins: 15 },
                  { label: '+30m', mins: 30 },
                  { label: '+1h', mins: 60 },
                  { label: '+3h', mins: 180 },
                  { label: '+24h', mins: 1440 },
                ].map((preset) => (
                  <button
                    key={preset.mins}
                    type="button"
                    onClick={() =>
                      setEditLockModal({
                        ...editLockModal,
                        value: addMinutesToLocalInput(preset.mins),
                      })
                    }
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-xs font-bold text-violet-200 hover:border-violet-400 hover:bg-violet-500/20"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold text-white/55 uppercase">
                Custom Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={editLockModal.value}
                onChange={(e) =>
                  setEditLockModal({ ...editLockModal, value: e.target.value })
                }
                className="w-full rounded-xl border border-white/12 bg-[#0B0814] px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditLockModal(null)}
                className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !editLockModal.value}
                onClick={async () => {
                  const dt = new Date(editLockModal.value)
                  if (Number.isNaN(dt.getTime())) {
                    notify('Please choose a valid date and time', true)
                    return
                  }
                  const ok = await postAction(
                    {
                      action: 'update_lock',
                      contestId: editLockModal.contest.id,
                      locksAt: dt.toISOString(),
                    },
                    `Lock time updated to ${dt.toLocaleString()}`
                  )
                  if (ok) setEditLockModal(null)
                }}
                className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-500 disabled:opacity-40"
              >
                Save Lock Time
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
