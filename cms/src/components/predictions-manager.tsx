'use client'

import { useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Gift,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Trophy,
  Users,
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
  username: string
  userName: string
  userEmail: string
  rewardTitle: string
  coinCost: number
  deliveryDetail: string
  status: string
  adminNote: string | null
  createdAt: string
}

export interface CmsPredictionsDashboardData {
  contests: ContestItem[]
  tournaments: TournamentPreset[]
  rewards: RewardItem[]
  redeemRequests: RedeemRequestItem[]
}

interface DraftOption {
  label: string
  sublabel: string
  logoUrl: string | null
  teamId?: string | null
  playerId?: string | null
}

const QUESTION_TEMPLATES = [
  { type: 'drop_fight', label: 'Drop Fight Winner', title: 'Who wins the Pochinki / Georgopol Drop Fight?', target: 'teams' },
  { type: 'match_winner', label: 'Match Winner (WWCD)', title: 'Who takes the Winner Winner Chicken Dinner?', target: 'teams' },
  { type: 'table_topper', label: 'End of Day #1', title: 'Which team finishes #1 on the table today?', target: 'teams' },
  { type: 'match_mvp', label: 'Match MVP', title: 'Who will be the Match MVP?', target: 'players' },
  { type: 'day_mvp', label: 'MVP of the Day', title: 'Who will be the MVP of the Day?', target: 'players' },
  { type: 'tournament_winner', label: 'Tournament Champion', title: 'Who will win the Championship?', target: 'teams' },
] as const

export function PredictionsManager({
  initialData,
}: {
  initialData: CmsPredictionsDashboardData
}) {
  const [data, setData] = useState<CmsPredictionsDashboardData>(initialData)
  const [tab, setTab] = useState<'contests' | 'redeems' | 'rewards'>('contests')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // New Contest Form
  const [tournamentId, setTournamentId] = useState<string>(
    initialData.tournaments[0]?.id ?? ''
  )
  const [questionType, setQuestionType] = useState('match_winner')
  const [title, setTitle] = useState('')
  const [matchLabel, setMatchLabel] = useState('')
  const [mode, setMode] = useState<'standard' | 'jackpot'>('standard')
  const [rewardCoins, setRewardCoins] = useState(150)
  const [minStake, setMinStake] = useState(50)
  const [maxStake, setMaxStake] = useState(500)
  const [multiplier, setMultiplier] = useState(2)
  const [lockMinutes, setLockMinutes] = useState(15)
  const [options, setOptions] = useState<DraftOption[]>([])
  const [customOptLabel, setCustomOptLabel] = useState('')

  // Settlement state
  const [selectedWinnerByContest, setSelectedWinnerByContest] = useState<
    Record<string, string>
  >({})

  // New Reward state
  const [rewardTitle, setRewardTitle] = useState('')
  const [rewardCategory, setRewardCategory] = useState('voucher')
  const [rewardCost, setRewardCost] = useState(1000)
  const [rewardDesc, setRewardDesc] = useState('')

  const selectedTournament = data.tournaments.find((t) => t.id === tournamentId) ?? null
  const pendingRedeemsCount = data.redeemRequests.filter((r) => r.status === 'pending').length

  function notify(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 4000)
  }

  async function refresh() {
    const res = await fetch('/api/predictions', { cache: 'no-store' })
    if (res.ok) {
      const json = (await res.json()) as CmsPredictionsDashboardData
      setData(json)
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
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  function applyTemplate(tpl: (typeof QUESTION_TEMPLATES)[number]) {
    setQuestionType(tpl.type)
    const tPrefix = selectedTournament ? `${selectedTournament.shortName || selectedTournament.name}: ` : ''
    setTitle(`${tPrefix}${tpl.title}`)
    if (selectedTournament) {
      if (tpl.target === 'teams' && selectedTournament.teams.length > 0 && options.length === 0) {
        setOptions(
          selectedTournament.teams.slice(0, 6).map((tm) => ({
            label: tm.name,
            sublabel: tm.tag,
            logoUrl: tm.logoUrl,
            teamId: tm.id,
          }))
        )
      } else if (
        tpl.target === 'players' &&
        selectedTournament.players.length > 0 &&
        options.length === 0
      ) {
        setOptions(
          selectedTournament.players.slice(0, 6).map((pl) => ({
            label: pl.ign,
            sublabel: `${pl.teamName} · ${pl.role}`,
            logoUrl: pl.photoUrl,
            playerId: pl.id,
          }))
        )
      }
    }
  }

  function addTeamOption(tm: TournamentTeamPreset) {
    if (options.some((o) => o.teamId === tm.id || o.label === tm.name)) return
    setOptions((prev) => [
      ...prev,
      { label: tm.name, sublabel: tm.tag, logoUrl: tm.logoUrl, teamId: tm.id },
    ])
  }

  function addPlayerOption(pl: TournamentPlayerPreset) {
    if (options.some((o) => o.playerId === pl.id || o.label === pl.ign)) return
    setOptions((prev) => [
      ...prev,
      {
        label: pl.ign,
        sublabel: `${pl.teamName} · ${pl.role}`,
        logoUrl: pl.photoUrl,
        playerId: pl.id,
      },
    ])
  }

  function addCustomOption() {
    const label = customOptLabel.trim()
    if (!label) return
    setOptions((prev) => [...prev, { label, sublabel: '', logoUrl: null }])
    setCustomOptLabel('')
  }

  async function handleCreateContest(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || options.length < 2) {
      notify('Enter a question title and at least 2 options.')
      return
    }
    const locksAt = new Date(Date.now() + lockMinutes * 60_000).toISOString()
    await postAction(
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
      'Prediction published live!'
    )
    setTitle('')
    setMatchLabel('')
    setOptions([])
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#140E26] p-5 text-white">
        <div>
          <p className="font-mono text-[11px] font-bold tracking-widest text-[#C4A8FF] uppercase">
            Live Predictions &amp; ET Coins Engine
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">
            Predictions &amp; Rewards Studio
          </h1>
          <p className="mt-1 text-xs text-white/65">
            Select a tournament, launch live predictions during matches, settle winners to credit ET Coins, and fulfill redeem requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('contests')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === 'contests'
                ? 'bg-[#6E3BC2] text-white'
                : 'border border-white/15 bg-white/5 text-white/75 hover:text-white'
            }`}
          >
            Predictions ({data.contests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('redeems')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === 'redeems'
                ? 'bg-[#6E3BC2] text-white'
                : 'border border-white/15 bg-white/5 text-white/75 hover:text-white'
            }`}
          >
            Redeem Queue
            {pendingRedeemsCount > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#190D33]">
                {pendingRedeemsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('rewards')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === 'rewards'
                ? 'bg-[#6E3BC2] text-white'
                : 'border border-white/15 bg-white/5 text-white/75 hover:text-white'
            }`}
          >
            Rewards Store ({data.rewards.length})
          </button>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-[#8E5CF6]/50 bg-[#5B2FA3]/30 px-4 py-3 text-xs font-bold text-white">
          {toast}
        </div>
      )}

      {/* TAB 1: CONTESTS */}
      {tab === 'contests' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[460px_minmax(0,1fr)]">
          {/* LEFT: RAPID LIVE CREATOR */}
          <form
            onSubmit={handleCreateContest}
            className="space-y-4 rounded-2xl border border-white/10 bg-[#140E26] p-5 text-white"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <Sparkles className="h-4 w-4 text-[#C4A8FF]" />
                Launch Live Prediction
              </h2>
              <span className="font-mono text-[10px] text-emerald-300 uppercase">
                Instant Publish
              </span>
            </div>

            {/* Tournament Selector */}
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                1. Select Tournament (loads Teams &amp; Players)
              </label>
              <select
                value={tournamentId}
                onChange={(e) => {
                  setTournamentId(e.target.value)
                  setOptions([])
                }}
                className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2.5 text-sm text-white focus:border-[#8E5CF6] focus:outline-none"
              >
                <option value="">Standalone / General Esports</option>
                {data.tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.gameName}] {t.name} ({t.teams.length} teams · {t.players.length} players)
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Live Templates */}
            <div>
              <p className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                2. Quick Live Templates
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUESTION_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      questionType === tpl.type
                        ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white'
                        : 'border-white/15 bg-white/5 text-white/75 hover:text-white'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                  Question Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Match 3 Erangel — Who gets WWCD?"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                  Match / Day Tag (Optional)
                </label>
                <input
                  type="text"
                  value={matchLabel}
                  onChange={(e) => setMatchLabel(e.target.value)}
                  placeholder="e.g. Day 2 · Match 4"
                  className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#8E5CF6] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-wider text-white/60 uppercase">
                  Lock Timer
                </label>
                <select
                  value={lockMinutes}
                  onChange={(e) => setLockMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-sm text-white focus:border-[#8E5CF6] focus:outline-none"
                >
                  <option value={5}>Locks in 5 mins</option>
                  <option value={15}>Locks in 15 mins</option>
                  <option value={30}>Locks in 30 mins</option>
                  <option value={60}>Locks in 1 hour</option>
                  <option value={180}>Locks in 3 hours</option>
                  <option value={1440}>Locks in 24 hours</option>
                  <option value={4320}>Locks in 3 days</option>
                </select>
              </div>
            </div>

            {/* Mode & ET Coins */}
            <div className="rounded-xl border border-white/12 bg-[#0B0814]/70 p-3.5 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode('standard')}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                    mode === 'standard'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white/5 text-white/70'
                  }`}
                >
                  Standard (0 Coins Entry)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('jackpot')}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                    mode === 'jackpot'
                      ? 'bg-amber-500 text-[#190D33]'
                      : 'bg-white/5 text-white/70'
                  }`}
                >
                  Jackpot (Stake ET Coins)
                </button>
              </div>

              {mode === 'standard' ? (
                <div>
                  <label className="mb-1 block font-mono text-[10px] font-bold text-white/60 uppercase">
                    Reward ET Coins on Win
                  </label>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={rewardCoins}
                    onChange={(e) => setRewardCoins(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-[#140E26] px-3 py-1.5 text-sm font-bold text-emerald-300"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-white/60 uppercase">
                      Min Stake
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={minStake}
                      onChange={(e) => setMinStake(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/15 bg-[#140E26] px-2.5 py-1.5 text-sm font-bold text-amber-300"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-white/60 uppercase">
                      Max Stake
                    </label>
                    <input
                      type="number"
                      min={20}
                      value={maxStake}
                      onChange={(e) => setMaxStake(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/15 bg-[#140E26] px-2.5 py-1.5 text-sm font-bold text-amber-300"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] text-white/60 uppercase">
                      Payout (X)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={multiplier}
                      onChange={(e) => setMultiplier(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/15 bg-[#140E26] px-2.5 py-1.5 text-sm font-bold text-emerald-300"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Quick Pick Teams & Players from Selected Tournament */}
            {selectedTournament && (
              <div className="space-y-2.5 rounded-xl border border-white/12 bg-[#0B0814]/70 p-3.5">
                {selectedTournament.teams.length > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                        Tournament Teams ({selectedTournament.teams.length})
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
                        + Load All Teams
                      </button>
                    </div>
                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                      {selectedTournament.teams.map((tm) => (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => addTeamOption(tm)}
                          className="rounded-md border border-white/12 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white/85 hover:border-[#8E5CF6] hover:bg-[#5B2FA3]/40"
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
                      Tournament Players ({selectedTournament.players.length})
                    </span>
                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                      {selectedTournament.players.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => addPlayerOption(pl)}
                          className="rounded-md border border-white/12 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white/85 hover:border-emerald-400 hover:bg-emerald-500/20"
                        >
                          + {pl.ign}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Custom Option & Selected Options List */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customOptLabel}
                  onChange={(e) => setCustomOptLabel(e.target.value)}
                  placeholder="Add custom option (e.g. Yes / No / Team name)..."
                  className="flex-1 rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={addCustomOption}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {options.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-white/60">
                    <span>Selected Options ({options.length})</span>
                    <button
                      type="button"
                      onClick={() => setOptions([])}
                      className="text-rose-300 hover:underline"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="max-h-40 space-y-1 overflow-y-auto">
                    {options.map((opt, idx) => (
                      <div
                        key={`${opt.label}-${idx}`}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0B0814] px-3 py-1.5 text-xs"
                      >
                        <span className="truncate font-semibold">
                          {opt.label}{' '}
                          {opt.sublabel && (
                            <span className="text-white/45">({opt.sublabel})</span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-white/45 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#6E3BC2] py-3 text-sm font-extrabold text-white transition hover:bg-[#7D49D4] disabled:opacity-50"
            >
              {busy ? 'Publishing...' : 'Publish Live Prediction'}
            </button>
          </form>

          {/* RIGHT: LIVE & SETTLED CONTESTS */}
          <div className="space-y-4">
            {data.contests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#140E26]/60 p-10 text-center text-white/65">
                No predictions created yet. Launch your first live prediction on the left!
              </div>
            ) : (
              data.contests.map((c) => {
                const selectedWinner = selectedWinnerByContest[c.id] ?? ''
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-white/12 bg-[#140E26] p-5 text-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              c.status === 'open'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : c.status === 'locked'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : c.status === 'settled'
                                    ? 'bg-[#5B2FA3] text-white'
                                    : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {c.status}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              c.mode === 'jackpot'
                                ? 'bg-amber-400 text-[#190D33]'
                                : 'bg-white/10 text-[#C4A8FF]'
                            }`}
                          >
                            {c.mode === 'jackpot'
                              ? `Jackpot ${c.multiplier}x · Pot ${c.totalPot} coins`
                              : `+${c.rewardCoins} ET Coins`}
                          </span>
                          {c.tournamentName && (
                            <span className="text-xs text-white/55">
                              {c.tournamentName}
                            </span>
                          )}
                          {c.matchLabel && (
                            <span className="text-xs text-[#C4A8FF]">
                              · {c.matchLabel}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-lg font-extrabold">{c.title}</h3>
                      </div>

                      <div className="text-right font-mono text-xs text-white/60">
                        <p className="flex items-center justify-end gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {c.totalVotes} picks
                        </p>
                        <p className="mt-0.5 flex items-center justify-end gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {new Date(c.locksAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {c.options.map((o) => {
                        const isWinner = c.winningOptionId === o.id
                        return (
                          <div
                            key={o.id}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                              isWinner
                                ? 'border-emerald-400 bg-emerald-500/20'
                                : 'border-white/10 bg-[#0B0814]/70'
                            }`}
                          >
                            <span className="truncate font-bold">
                              {o.label}
                              {isWinner && ' (Winner)'}
                            </span>
                            <span className="font-mono text-white/65">
                              {o.votesCount} votes
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    {(c.status === 'open' || c.status === 'locked') && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                        {c.status === 'open' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              postAction(
                                { action: 'lock_contest', contestId: c.id },
                                'Picks locked!'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Lock Picks Now
                          </button>
                        )}

                        <select
                          value={selectedWinner}
                          onChange={(e) =>
                            setSelectedWinnerByContest((prev) => ({
                              ...prev,
                              [c.id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-white/15 bg-[#0B0814] px-3 py-1.5 text-xs text-white"
                        >
                          <option value="">Select winning option...</option>
                          {c.options.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={busy || !selectedWinner}
                          onClick={() =>
                            postAction(
                              {
                                action: 'settle_contest',
                                contestId: c.id,
                                winningOptionId: selectedWinner,
                              },
                              'Winner settled & ET Coins credited!'
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          Settle &amp; Pay Coins
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            postAction(
                              { action: 'void_contest', contestId: c.id },
                              'Contest voided & any staked coins refunded.'
                            )
                          }
                          className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Void &amp; Refund
                        </button>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REDEEM QUEUE */}
      {tab === 'redeems' && (
        <div className="space-y-3">
          {data.redeemRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#140E26]/60 p-10 text-center text-white/65">
              No redeem requests yet.
            </div>
          ) : (
            data.redeemRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/12 bg-[#140E26] p-4 text-white"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        r.status === 'pending'
                          ? 'bg-amber-500/20 text-amber-300'
                          : r.status === 'fulfilled'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {r.status}
                    </span>
                    <span className="font-bold">{r.rewardTitle}</span>
                    <span className="font-mono text-xs text-amber-300">
                      ({r.coinCost} ET Coins)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/75">
                    User: <strong>@{r.username}</strong> ({r.userName} · {r.userEmail}) · Delivery:{' '}
                    <strong className="text-[#C4A8FF]">{r.deliveryDetail}</strong>
                  </p>
                </div>

                {r.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        postAction(
                          { action: 'resolve_redeem', requestId: r.id, status: 'fulfilled' },
                          'Marked as fulfilled!'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Fulfilled
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        postAction(
                          { action: 'resolve_redeem', requestId: r.id, status: 'rejected' },
                          'Rejected & coins refunded to user.'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject &amp; Refund
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: REWARDS STORE */}
      {tab === 'rewards' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (!rewardTitle.trim()) return
              await postAction(
                {
                  action: 'create_reward',
                  title: rewardTitle,
                  category: rewardCategory,
                  coinCost: rewardCost,
                  description: rewardDesc,
                },
                'Reward added to store!'
              )
              setRewardTitle('')
              setRewardDesc('')
            }}
            className="space-y-3 rounded-2xl border border-white/12 bg-[#140E26] p-5 text-white"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Gift className="h-4 w-4 text-amber-300" />
              Add Redeem Reward
            </h2>
            <input
              type="text"
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="e.g. Google Play ₹250 Voucher"
              className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={rewardCategory}
                onChange={(e) => setRewardCategory(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-sm text-white"
              >
                <option value="voucher">Voucher</option>
                <option value="gaming">Gaming / Royal Pass</option>
                <option value="cash">UPI / Cash</option>
                <option value="merch">Merch</option>
              </select>
              <input
                type="number"
                min={50}
                step={50}
                value={rewardCost}
                onChange={(e) => setRewardCost(Number(e.target.value))}
                className="rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-sm font-bold text-amber-300"
              />
            </div>
            <textarea
              value={rewardDesc}
              onChange={(e) => setRewardDesc(e.target.value)}
              rows={2}
              placeholder="Delivery instructions or reward details..."
              className="w-full rounded-xl border border-white/15 bg-[#0B0814] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#6E3BC2] py-2.5 text-xs font-bold text-white hover:bg-[#7D49D4]"
            >
              Add Reward
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.rewards.map((rw) => (
              <div
                key={rw.id}
                className="rounded-2xl border border-white/12 bg-[#140E26] p-4 text-white"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4A8FF] uppercase">
                    {rw.category}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-amber-300">
                    <Coins className="h-3.5 w-3.5" />
                    {rw.coinCost}
                  </span>
                </div>
                <h3 className="mt-2 font-bold">{rw.title}</h3>
                {rw.description && (
                  <p className="mt-1 text-xs text-white/65">{rw.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
