export interface PickemOptionItem {
  id: string
  label: string
  sublabel: string
  logoUrl: string | null
  votesCount: number
  communityPct: number
}

export interface PickemContestItem {
  id: string
  title: string
  questionType: string
  mode: 'standard' | 'jackpot'
  matchLabel: string | null
  tournamentId: string | null
  tournamentSlug: string | null
  tournamentName: string | null
  tournamentLogoUrl: string | null
  gameTag: string
  gameSlug: string
  gameName: string
  gameLogoUrl: string | null
  gameAccent: string
  rewardCoins: number
  minStake: number
  maxStake: number
  multiplier: number
  status: 'open' | 'locked' | 'settled' | 'void'
  locksAt: string
  winningOptionId: string | null
  totalVotes: number
  totalPot: number
  options: PickemOptionItem[]
}

export interface PickemGameSummary {
  id: string
  slug: string
  name: string
  shortName: string
  logoUrl: string | null
  accentColor: string
  openCount: number
  totalCount: number
}

export interface PickemUpcomingTournament {
  id: string
  slug: string
  gameSlug: string
  gameName: string
  gameLogoUrl: string | null
  name: string
  shortName: string
  status: string
  logoUrl: string | null
  bannerUrl: string | null
  prizePoolInr: number
  prizePoolUsd: number
  startsAt: string
}

export interface LeaderboardRow {
  rank: number
  username: string
  name: string
  accuracy: string
  streak: number
  totalEarned: number
  correctPicks: number
}

export interface RewardStoreItem {
  id: string
  title: string
  category: string
  coinCost: number
  description: string | null
  stock: number | null
}

export interface UserVoteEntry {
  optionId: string
  stakeCoins: number
  status: string
  payoutCoins: number
}

export interface PredictorProfileData {
  user: {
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
    createdAt?: string
  }
  transactions: {
    id: string
    type: string
    amount: number
    description: string
    createdAt: string
  }[]
  redeemRequests: {
    id: string
    rewardTitle: string
    coinCost: number
    deliveryDetail: string
    status: string
    adminNote: string | null
    createdAt: string
  }[]
}

export interface PredictionArenaPayload {
  contests: PickemContestItem[]
  leaderboard: LeaderboardRow[]
  rewards: RewardStoreItem[]
  games: PickemGameSummary[]
  upcomingTournaments: PickemUpcomingTournament[]
  userVotes: Record<string, UserVoteEntry>
  profile: PredictorProfileData | null
}

export function formatLockLabel(iso: string, status: string, nowMs: number = Date.now()): string {
  if (status === 'settled') return 'Settled'
  if (status === 'void') return 'Voided'
  if (status === 'locked') return 'Locked'
  const diff = new Date(iso).getTime() - nowMs
  if (diff <= 0) return 'Locked'
  if (diff < 60_000) return '< 1m left'
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `${mins}m left`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ${mins % 60}m`
  const days = Math.floor(hrs / 24)
  return `${days}d ${hrs % 24}h`
}

export function formatQuestionType(type: string): string {
  switch (type) {
    case 'drop_fight':
      return 'Drop Fight'
    case 'match_winner':
      return 'Match Winner'
    case 'table_topper':
      return 'Table Topper'
    case 'match_mvp':
      return 'Match MVP'
    case 'day_mvp':
      return 'Day MVP'
    case 'tournament_winner':
      return 'Champion'
    default:
      return 'Match Call'
  }
}
