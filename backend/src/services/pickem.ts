import crypto from 'node:crypto'
import { asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import {
  etCoinTransactions,
  games,
  predictionContests,
  predictionOptions,
  predictionVotes,
  players,
  predictorUsers,
  redeemRequests,
  rewardItems,
  teams,
  tournamentParticipants,
  tournaments,
} from '../db/schema'

const TOKEN_SECRET =
  process.env.PREDICTOR_SESSION_SECRET ||
  process.env.CMS_JWT_SECRET ||
  'et-predictor-dev-secret-change-in-prod'

export const PREDICTOR_COOKIE_NAME = 'et_predictor_session'

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

export function signPredictorToken(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30 // 30 days
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString('base64url')
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifyPredictorToken(token: string | undefined | null): string | null {
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string
      exp?: number
    }
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed.uid
  } catch {
    return null
  }
}

function sanitizeUser(u: typeof predictorUsers.$inferSelect) {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    etCoins: u.etCoins,
    totalEarned: u.totalEarned,
    correctPicks: u.correctPicks,
    settledPicks: u.settledPicks,
    currentStreak: u.currentStreak,
    bestStreak: u.bestStreak,
    isBanned: u.isBanned,
    banReason: u.banReason,
    termsAcceptedAt: u.termsAcceptedAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  }
}

export async function registerPredictor(input: {
  username: string
  name: string
  email: string
  password: string
  acceptedTerms?: boolean
}) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  if (!input.acceptedTerms) {
    throw new Error('You must accept the Official Rules, Terms & Conditions to create an account')
  }
  const username = input.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (username.length < 3 || username.length > 24) {
    throw new Error('User ID must be 3–24 letters, numbers, or underscores')
  }
  if (name.length < 2) throw new Error('Please enter your name')
  if (!email.includes('@')) throw new Error('Please enter a valid email address')
  if (password.length < 6) throw new Error('Password must be at least 6 characters')

  const db = getDb()
  const existing = await db
    .select({ id: predictorUsers.id, username: predictorUsers.username, email: predictorUsers.email })
    .from(predictorUsers)
    .where(sql`${predictorUsers.username} = ${username} OR ${predictorUsers.email} = ${email}`)
    .limit(1)

  if (existing.length > 0) {
    if (existing[0].username === username) {
      throw new Error('This User ID is already taken')
    }
    throw new Error('An account with this email already exists')
  }

  const [created] = await db
    .insert(predictorUsers)
    .values({
      username,
      name,
      email,
      passwordHash: hashPassword(password),
      etCoins: 0,
      totalEarned: 0,
      termsAcceptedAt: new Date(),
    })
    .returning()

  return {
    user: sanitizeUser(created),
    token: signPredictorToken(created.id),
  }
}

export async function loginPredictor(input: { identifier: string; password: string }) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const identifier = input.identifier.trim().toLowerCase()
  const password = input.password
  if (!identifier || !password) throw new Error('User ID / Email and password are required')

  const db = getDb()
  const rows = await db
    .select()
    .from(predictorUsers)
    .where(
      sql`${predictorUsers.username} = ${identifier} OR ${predictorUsers.email} = ${identifier}`
    )
    .limit(1)

  const user = rows[0]
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error('Invalid User ID / email or password')
  }

  return {
    user: sanitizeUser(user),
    token: signPredictorToken(user.id),
  }
}

export async function getPredictorProfile(userId: string) {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const [user] = await db
    .select()
    .from(predictorUsers)
    .where(eq(predictorUsers.id, userId))
    .limit(1)

  if (!user) return null

  const [txs, redeems, rewards] = await Promise.all([
    db
      .select()
      .from(etCoinTransactions)
      .where(eq(etCoinTransactions.userId, userId))
      .orderBy(desc(etCoinTransactions.createdAt))
      .limit(20),
    db
      .select()
      .from(redeemRequests)
      .where(eq(redeemRequests.userId, userId))
      .orderBy(desc(redeemRequests.createdAt))
      .limit(20),
    db.select().from(rewardItems),
  ])

  const rewardMap = new Map(rewards.map((r) => [r.id, r.title]))

  return {
    user: sanitizeUser(user),
    transactions: txs.map((t) => ({
      id: t.id,
      type: t.type,
      amount: t.amount,
      description: t.description,
      createdAt: t.createdAt.toISOString(),
    })),
    redeemRequests: redeems.map((r) => ({
      id: r.id,
      rewardTitle: rewardMap.get(r.rewardId) ?? 'Reward',
      coinCost: r.coinCost,
      deliveryDetail: r.deliveryDetail,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
    })),
  }
}

async function ensureDefaultRewards() {
  const db = getDb()
  const existing = await db.select({ id: rewardItems.id }).from(rewardItems).limit(1)
  if (existing.length > 0) return

  await db.insert(rewardItems).values([
    {
      title: 'Google Play ₹100 Voucher',
      category: 'voucher',
      coinCost: 1000,
      description: 'Official Google Play redeem code delivered to your email.',
      sortOrder: 1,
    },
    {
      title: 'BGMI Royal Pass (A-Series)',
      category: 'gaming',
      coinCost: 2500,
      description: 'UC / Royal Pass gift delivered directly to your BGMI UID.',
      sortOrder: 2,
    },
    {
      title: 'Google Play ₹500 Voucher',
      category: 'voucher',
      coinCost: 4500,
      description: '₹500 Google Play gift card code sent to your verified email.',
      sortOrder: 3,
    },
    {
      title: '₹500 UPI Cashout',
      category: 'cash',
      coinCost: 5000,
      description: 'Direct ₹500 UPI transfer after quick verification.',
      sortOrder: 4,
    },
  ])
}

export async function getPickemArenaData(userId?: string | null) {
  if (!isDatabaseConfigured()) {
    return {
      contests: [],
      leaderboard: [],
      rewards: [],
      games: [],
      upcomingTournaments: [],
      userVotes: {} as Record<string, { optionId: string; stakeCoins: number; status: string; payoutCoins: number }>,
    }
  }

  await ensureDefaultRewards()
  const db = getDb()

  const contestRows = await db
    .select()
    .from(predictionContests)
    .orderBy(desc(predictionContests.createdAt))
  const optionRows = await db
    .select()
    .from(predictionOptions)
    .orderBy(asc(predictionOptions.sortOrder))
  const voteRows = await db.select().from(predictionVotes)
  const [tRows, gRows] = await Promise.all([
    db.select().from(tournaments).where(isNull(tournaments.archivedAt)),
    db.select().from(games),
  ])
  const [leaderRows, rewardRows] = await Promise.all([
    db
      .select({
        username: predictorUsers.username,
        name: predictorUsers.name,
        totalEarned: predictorUsers.totalEarned,
        correctPicks: predictorUsers.correctPicks,
        settledPicks: predictorUsers.settledPicks,
        currentStreak: predictorUsers.currentStreak,
      })
      .from(predictorUsers)
      .orderBy(desc(predictorUsers.totalEarned), desc(predictorUsers.correctPicks))
      .limit(15),
    db
      .select()
      .from(rewardItems)
      .where(eq(rewardItems.isActive, true))
      .orderBy(asc(rewardItems.sortOrder)),
  ])

  const tMap = new Map(tRows.map((t) => [t.id, t]))
  const gMap = new Map(gRows.map((g) => [g.id, g]))
  const now = Date.now()

  const optionsByContest = new Map<string, (typeof optionRows)[number][]>()
  for (const o of optionRows) {
    const list = optionsByContest.get(o.contestId) ?? []
    list.push(o)
    optionsByContest.set(o.contestId, list)
  }

  const votesByContest = new Map<string, (typeof voteRows)[number][]>()
  const userVotes: Record<
    string,
    { optionId: string; stakeCoins: number; status: string; payoutCoins: number }
  > = {}

  for (const v of voteRows) {
    const list = votesByContest.get(v.contestId) ?? []
    list.push(v)
    votesByContest.set(v.contestId, list)
    if (userId && v.userId === userId) {
      userVotes[v.contestId] = {
        optionId: v.optionId,
        stakeCoins: v.stakeCoins,
        status: v.status,
        payoutCoins: v.payoutCoins,
      }
    }
  }

  const contests = contestRows.map((c) => {
    const t = c.tournamentId ? tMap.get(c.tournamentId) : null
    const g = c.gameId ? gMap.get(c.gameId) : t ? gMap.get(t.gameId) : null
    const cVotes = votesByContest.get(c.id) ?? []
    const totalVotes = cVotes.length
    const totalPot = cVotes.reduce((acc, v) => acc + v.stakeCoins, 0)
    const cOpts = optionsByContest.get(c.id) ?? []

    const effectiveStatus =
      c.status === 'open' && c.locksAt.getTime() <= now ? 'locked' : c.status

    return {
      id: c.id,
      title: c.title,
      questionType: c.questionType,
      mode: c.mode as 'standard' | 'jackpot',
      matchLabel: c.matchLabel,
      tournamentId: c.tournamentId,
      tournamentSlug: t?.slug ?? null,
      tournamentName: t?.shortName || t?.name || null,
      tournamentLogoUrl: t?.logoUrl ?? null,
      gameTag: g?.shortName || g?.name || 'Esports',
      gameSlug: g?.slug ?? 'esports',
      gameName: g?.name ?? 'Esports',
      gameLogoUrl: g?.logoUrl ?? null,
      gameAccent: g?.accentColor ?? '#7C3AED',
      rewardCoins: c.rewardCoins,
      minStake: c.minStake,
      maxStake: c.maxStake,
      multiplier: c.multiplier,
      status: effectiveStatus as 'open' | 'locked' | 'settled' | 'void',
      locksAt: c.locksAt.toISOString(),
      winningOptionId: c.winningOptionId,
      totalVotes,
      totalPot,
      options: cOpts.map((opt) => {
        const optVotes = cVotes.filter((v) => v.optionId === opt.id).length
        const communityPct =
          totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0
        return {
          id: opt.id,
          label: opt.label,
          sublabel: opt.sublabel ?? '',
          logoUrl: opt.logoUrl,
          votesCount: optVotes,
          communityPct,
        }
      }),
    }
  })

  const gameCounts = new Map<string, { open: number; total: number }>()
  for (const c of contests) {
    const prev = gameCounts.get(c.gameSlug) ?? { open: 0, total: 0 }
    prev.total += 1
    if (c.status === 'open') prev.open += 1
    gameCounts.set(c.gameSlug, prev)
  }

  const gamesSummary = gRows
    .map((g) => {
      const counts = gameCounts.get(g.slug) ?? { open: 0, total: 0 }
      return {
        id: g.id,
        slug: g.slug,
        name: g.name,
        shortName: g.shortName || g.name,
        logoUrl: g.logoUrl ?? null,
        accentColor: g.accentColor || '#7C3AED',
        openCount: counts.open,
        totalCount: counts.total,
      }
    })
    .sort((a, b) => b.openCount - a.openCount || b.totalCount - a.totalCount || a.name.localeCompare(b.name))

  const upcomingTournaments = tRows
    .filter((t) => t.status === 'live' || t.status === 'upcoming')
    .sort((a, b) => {
      if (a.status === 'live' && b.status !== 'live') return -1
      if (b.status === 'live' && a.status !== 'live') return 1
      return (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0)
    })
    .slice(0, 6)
    .map((t) => {
      const g = gMap.get(t.gameId)
      return {
        id: t.id,
        slug: t.slug,
        gameSlug: g?.slug ?? 'bgmi',
        gameName: g?.shortName || g?.name || 'Esports',
        gameLogoUrl: g?.logoUrl ?? null,
        name: t.name,
        shortName: t.shortName || t.name,
        status: t.status,
        logoUrl: t.logoUrl ?? null,
        bannerUrl: t.bannerUrl ?? null,
        prizePoolInr: t.prizePoolInr,
        prizePoolUsd: t.prizePoolUsd,
        startsAt: t.startsAt?.toISOString() ?? '',
      }
    })

  const leaderboard = leaderRows.map((u, idx) => {
    const accuracy =
      u.settledPicks > 0 ? Math.round((u.correctPicks / u.settledPicks) * 100) : 0
    return {
      rank: idx + 1,
      username: u.username,
      name: u.name,
      accuracy: `${accuracy}%`,
      streak: u.currentStreak,
      totalEarned: u.totalEarned,
      correctPicks: u.correctPicks,
    }
  })

  const rewards = rewardRows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    coinCost: r.coinCost,
    description: r.description,
    stock: r.stock,
  }))

  return {
    contests,
    leaderboard,
    rewards,
    games: gamesSummary,
    upcomingTournaments,
    userVotes,
  }
}

export async function getPickemContestById(contestId: string, userId?: string | null) {
  const arena = await getPickemArenaData(userId)
  const contest = arena.contests.find((c) => c.id === contestId) ?? null
  if (!contest) return null
  const related = arena.contests
    .filter(
      (c) =>
        c.id !== contest.id &&
        (c.tournamentId && c.tournamentId === contest.tournamentId
          ? true
          : c.gameSlug === contest.gameSlug)
    )
    .slice(0, 4)
  return {
    contest,
    related,
    userVote: arena.userVotes[contest.id] ?? null,
    leaderboard: arena.leaderboard.slice(0, 5),
  }
}

export async function submitPickemVote(input: {
  userId: string
  contestId: string
  optionId: string
  stakeCoins?: number
}) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()

  return db.transaction(async (tx) => {
    const [contest] = await tx
      .select()
      .from(predictionContests)
      .where(eq(predictionContests.id, input.contestId))
      .limit(1)

    if (!contest) throw new Error('Prediction not found')
    if (contest.status !== 'open' || contest.locksAt.getTime() <= Date.now()) {
      throw new Error('This prediction is already locked')
    }

    const [opt] = await tx
      .select()
      .from(predictionOptions)
      .where(eq(predictionOptions.id, input.optionId))
      .limit(1)

    if (!opt || opt.contestId !== contest.id) {
      throw new Error('Invalid option selected')
    }

    const [user] = await tx
      .select()
      .from(predictorUsers)
      .where(eq(predictorUsers.id, input.userId))
      .limit(1)

    if (!user) throw new Error('User account not found')
    if (user.isBanned) {
      throw new Error(
        `Account restricted: ${user.banReason || 'Fair-play review. Contact esportstalkks@gmail.com.'}`
      )
    }

    const existingVotes = await tx
      .select()
      .from(predictionVotes)
      .where(
        sql`${predictionVotes.contestId} = ${contest.id} AND ${predictionVotes.userId} = ${user.id}`
      )
      .limit(1)

    const existing = existingVotes[0]
    let finalStake = 0

    if (contest.mode === 'jackpot') {
      finalStake = Math.floor(Number(input.stakeCoins ?? contest.minStake))
      if (
        !Number.isFinite(finalStake) ||
        finalStake < contest.minStake ||
        finalStake > contest.maxStake
      ) {
        throw new Error(
          `Stake must be between ${contest.minStake} and ${contest.maxStake} ET Coins`
        )
      }

      const previousStake = existing?.stakeCoins ?? 0
      const delta = finalStake - previousStake

      if (delta > 0) {
        if (user.etCoins < delta) {
          throw new Error(`Not enough ET Coins. You need ${delta} more ET Coins.`)
        }
        await tx
          .update(predictorUsers)
          .set({ etCoins: user.etCoins - delta, updatedAt: new Date() })
          .where(eq(predictorUsers.id, user.id))

        await tx.insert(etCoinTransactions).values({
          userId: user.id,
          type: 'stake',
          amount: -delta,
          description: `Staked on "${contest.title}"`,
          referenceId: contest.id,
        })
      } else if (delta < 0) {
        const refund = -delta
        await tx
          .update(predictorUsers)
          .set({ etCoins: user.etCoins + refund, updatedAt: new Date() })
          .where(eq(predictorUsers.id, user.id))

        await tx.insert(etCoinTransactions).values({
          userId: user.id,
          type: 'refund',
          amount: refund,
          description: `Adjusted stake on "${contest.title}"`,
          referenceId: contest.id,
        })
      }
    }

    if (existing) {
      await tx
        .update(predictionVotes)
        .set({
          optionId: opt.id,
          stakeCoins: finalStake,
          updatedAt: new Date(),
        })
        .where(eq(predictionVotes.id, existing.id))
    } else {
      await tx.insert(predictionVotes).values({
        contestId: contest.id,
        userId: user.id,
        optionId: opt.id,
        stakeCoins: finalStake,
      })
    }

    const [updatedUser] = await tx
      .select({ etCoins: predictorUsers.etCoins })
      .from(predictorUsers)
      .where(eq(predictorUsers.id, user.id))
      .limit(1)

    return {
      ok: true,
      etCoins: updatedUser?.etCoins ?? user.etCoins,
      stakeCoins: finalStake,
    }
  })
}

export async function submitRedeemRequest(input: {
  userId: string
  rewardId: string
  deliveryDetail: string
}) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const detail = input.deliveryDetail.trim()
  if (detail.length < 3) throw new Error('Please enter your email, UPI ID, or Game UID')

  const db = getDb()
  return db.transaction(async (tx) => {
    const [reward] = await tx
      .select()
      .from(rewardItems)
      .where(eq(rewardItems.id, input.rewardId))
      .limit(1)

    if (!reward || !reward.isActive) throw new Error('Reward is unavailable')
    if (reward.stock !== null && reward.stock <= 0) throw new Error('Reward is out of stock')

    const [user] = await tx
      .select()
      .from(predictorUsers)
      .where(eq(predictorUsers.id, input.userId))
      .limit(1)

    if (!user) throw new Error('User not found')
    if (user.isBanned) {
      throw new Error(
        `Account restricted from redeeming: ${user.banReason || 'Contact esportstalkks@gmail.com.'}`
      )
    }
    if (user.etCoins < reward.coinCost) {
      throw new Error(`You need ${reward.coinCost - user.etCoins} more ET Coins`)
    }

    await tx
      .update(predictorUsers)
      .set({ etCoins: user.etCoins - reward.coinCost, updatedAt: new Date() })
      .where(eq(predictorUsers.id, user.id))

    if (reward.stock !== null) {
      await tx
        .update(rewardItems)
        .set({ stock: reward.stock - 1 })
        .where(eq(rewardItems.id, reward.id))
    }

    const [reqRow] = await tx
      .insert(redeemRequests)
      .values({
        userId: user.id,
        rewardId: reward.id,
        coinCost: reward.coinCost,
        deliveryDetail: detail,
        status: 'pending',
      })
      .returning()

    await tx.insert(etCoinTransactions).values({
      userId: user.id,
      type: 'redeem',
      amount: -reward.coinCost,
      description: `Redeem request: ${reward.title}`,
      referenceId: reqRow.id,
    })

    return {
      ok: true,
      etCoins: user.etCoins - reward.coinCost,
      requestId: reqRow.id,
    }
  })
}

/* ---------------- CMS OPERATIONS ---------------- */

export async function getCmsPickemDashboard() {
  if (!isDatabaseConfigured()) {
    return {
      stats: {
        openMarkets: 0,
        lockedMarkets: 0,
        settledMarkets: 0,
        pendingRedeems: 0,
        pendingRedeemCoins: 0,
        circulatingCoins: 0,
        totalUsers: 0,
        bannedUsers: 0,
        totalStakedOpenPot: 0,
        totalVotes: 0,
      },
      contests: [],
      tournaments: [],
      rewards: [],
      redeemRequests: [],
      users: [],
      recentTransactions: [],
    }
  }
  await ensureDefaultRewards()
  const db = getDb()

  const [contestRows, optionRows, voteRows] = await Promise.all([
    db.select().from(predictionContests).orderBy(desc(predictionContests.createdAt)),
    db.select().from(predictionOptions).orderBy(asc(predictionOptions.sortOrder)),
    db.select().from(predictionVotes),
  ])
  const [tRows, gRows, partRows] = await Promise.all([
    db
      .select()
      .from(tournaments)
      .where(isNull(tournaments.archivedAt))
      .orderBy(desc(tournaments.startsAt)),
    db.select().from(games),
    db.select().from(tournamentParticipants),
  ])
  const [teamRows, playerRows] = await Promise.all([
    db.select().from(teams).where(isNull(teams.archivedAt)),
    db.select().from(players).where(isNull(players.archivedAt)),
  ])
  const [rewardRows, redeemRows, userRows] = await Promise.all([
    db.select().from(rewardItems).orderBy(asc(rewardItems.sortOrder)),
    db.select().from(redeemRequests).orderBy(desc(redeemRequests.createdAt)),
    db
      .select({
        id: predictorUsers.id,
        username: predictorUsers.username,
        name: predictorUsers.name,
        email: predictorUsers.email,
        etCoins: predictorUsers.etCoins,
        totalEarned: predictorUsers.totalEarned,
        correctPicks: predictorUsers.correctPicks,
        settledPicks: predictorUsers.settledPicks,
        currentStreak: predictorUsers.currentStreak,
        bestStreak: predictorUsers.bestStreak,
        isBanned: predictorUsers.isBanned,
        banReason: predictorUsers.banReason,
        createdAt: predictorUsers.createdAt,
      })
      .from(predictorUsers)
      .orderBy(desc(predictorUsers.etCoins), desc(predictorUsers.totalEarned)),
  ])
  const txRows = await db
    .select()
    .from(etCoinTransactions)
    .orderBy(desc(etCoinTransactions.createdAt))
    .limit(60)

  const gMap = new Map(gRows.map((g) => [g.id, g]))
  const tMap = new Map(tRows.map((t) => [t.id, t]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const userMap = new Map(userRows.map((u) => [u.id, u]))
  const rewardMap = new Map(rewardRows.map((r) => [r.id, r]))

  const playersByTeam = new Map<string, { id: string; ign: string; role: string; photoUrl: string | null }[]>()
  for (const p of playerRows) {
    if (!p.currentTeamId) continue
    const list = playersByTeam.get(p.currentTeamId) ?? []
    list.push({ id: p.id, ign: p.ign, role: p.role, photoUrl: p.photoUrl })
    playersByTeam.set(p.currentTeamId, list)
  }

  const participantsByTournament = new Map<
    string,
    {
      teams: { id: string; name: string; tag: string; logoUrl: string | null }[]
      players: { id: string; ign: string; role: string; teamName: string; photoUrl: string | null }[]
    }
  >()

  for (const pt of partRows) {
    const team = teamMap.get(pt.teamId)
    if (!team) continue
    const entry = participantsByTournament.get(pt.tournamentId) ?? {
      teams: [],
      players: [],
    }
    entry.teams.push({
      id: team.id,
      name: team.name,
      tag: team.tag,
      logoUrl: team.logoUrl,
    })
    const roster = playersByTeam.get(team.id) ?? []
    for (const pl of roster) {
      entry.players.push({
        id: pl.id,
        ign: pl.ign,
        role: pl.role,
        teamName: team.tag || team.name,
        photoUrl: pl.photoUrl,
      })
    }
    participantsByTournament.set(pt.tournamentId, entry)
  }

  const contests = contestRows.map((c) => {
    const cOpts = optionRows.filter((o) => o.contestId === c.id)
    const cVotes = voteRows.filter((v) => v.contestId === c.id)
    const t = c.tournamentId ? tMap.get(c.tournamentId) : null
    return {
      ...c,
      locksAt: c.locksAt.toISOString(),
      createdAt: c.createdAt.toISOString(),
      settledAt: c.settledAt?.toISOString() ?? null,
      tournamentName: t?.name ?? null,
      totalVotes: cVotes.length,
      totalPot: cVotes.reduce((s, v) => s + v.stakeCoins, 0),
      options: cOpts.map((o) => ({
        ...o,
        votesCount: cVotes.filter((v) => v.optionId === o.id).length,
      })),
    }
  })

  const tournamentPresets = tRows.map((t) => {
    const g = gMap.get(t.gameId)
    const rosterData = participantsByTournament.get(t.id) ?? {
      teams: [],
      players: [],
    }
    return {
      id: t.id,
      name: t.name,
      shortName: t.shortName,
      status: t.status,
      gameId: t.gameId,
      gameName: g?.shortName || g?.name || 'Game',
      teams: rosterData.teams,
      players: rosterData.players,
    }
  })

  const formattedRedeems = redeemRows.map((r) => {
    const u = userMap.get(r.userId)
    const rw = rewardMap.get(r.rewardId)
    return {
      id: r.id,
      userId: r.userId,
      username: u?.username ?? 'unknown',
      userName: u?.name ?? 'User',
      userEmail: u?.email ?? '',
      userEtCoins: u?.etCoins ?? 0,
      userTotalEarned: u?.totalEarned ?? 0,
      userCorrectPicks: u?.correctPicks ?? 0,
      userSettledPicks: u?.settledPicks ?? 0,
      userIsBanned: u?.isBanned ?? false,
      userCreatedAt: u?.createdAt?.toISOString() ?? '',
      rewardTitle: rw?.title ?? 'Reward',
      coinCost: r.coinCost,
      deliveryDetail: r.deliveryDetail,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
    }
  })

  const formattedUsers = userRows.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }))

  const recentTransactions = txRows.map((tx) => ({
    id: tx.id,
    userId: tx.userId,
    username: userMap.get(tx.userId)?.username ?? 'unknown',
    type: tx.type,
    amount: tx.amount,
    description: tx.description,
    referenceId: tx.referenceId,
    createdAt: tx.createdAt.toISOString(),
  }))

  const stats = {
    openMarkets: contests.filter((c) => c.status === 'open').length,
    lockedMarkets: contests.filter((c) => c.status === 'locked').length,
    settledMarkets: contests.filter((c) => c.status === 'settled' || c.status === 'void').length,
    pendingRedeems: formattedRedeems.filter((r) => r.status === 'pending').length,
    pendingRedeemCoins: formattedRedeems
      .filter((r) => r.status === 'pending')
      .reduce((sum, r) => sum + r.coinCost, 0),
    circulatingCoins: userRows.reduce((sum, u) => sum + u.etCoins, 0),
    totalUsers: userRows.length,
    bannedUsers: userRows.filter((u) => u.isBanned).length,
    totalStakedOpenPot: contests
      .filter((c) => c.status === 'open' || c.status === 'locked')
      .reduce((sum, c) => sum + c.totalPot, 0),
    totalVotes: voteRows.length,
  }

  return {
    stats,
    contests,
    tournaments: tournamentPresets,
    rewards: rewardRows,
    redeemRequests: formattedRedeems,
    users: formattedUsers,
    recentTransactions,
  }
}

export async function createCmsPickemContest(input: {
  tournamentId?: string | null
  gameId?: string | null
  title: string
  questionType: string
  mode: 'standard' | 'jackpot'
  matchLabel?: string | null
  rewardCoins: number
  minStake: number
  maxStake: number
  multiplier: number
  locksAt: string
  options: {
    label: string
    sublabel?: string | null
    logoUrl?: string | null
    teamId?: string | null
    playerId?: string | null
  }[]
}) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  if (!input.title.trim()) throw new Error('Question title is required')
  if (input.options.length < 2) throw new Error('Add at least 2 options')

  const db = getDb()
  return db.transaction(async (tx) => {
    let resolvedGameId = input.gameId ?? null
    if (!resolvedGameId && input.tournamentId) {
      const [t] = await tx
        .select({ gameId: tournaments.gameId })
        .from(tournaments)
        .where(eq(tournaments.id, input.tournamentId))
        .limit(1)
      resolvedGameId = t?.gameId ?? null
    }

    const [contest] = await tx
      .insert(predictionContests)
      .values({
        tournamentId: input.tournamentId || null,
        gameId: resolvedGameId,
        title: input.title.trim(),
        questionType: input.questionType || 'custom',
        mode: input.mode === 'jackpot' ? 'jackpot' : 'standard',
        matchLabel: input.matchLabel?.trim() || null,
        rewardCoins: Math.max(0, Math.floor(input.rewardCoins || 100)),
        minStake: Math.max(10, Math.floor(input.minStake || 50)),
        maxStake: Math.max(10, Math.floor(input.maxStake || 500)),
        multiplier: Math.max(2, Math.floor(input.multiplier || 2)),
        status: 'open',
        locksAt: new Date(input.locksAt),
      })
      .returning()

    await tx.insert(predictionOptions).values(
      input.options.map((o, idx) => ({
        contestId: contest.id,
        label: o.label.trim(),
        sublabel: o.sublabel?.trim() || null,
        logoUrl: o.logoUrl || null,
        teamId: o.teamId || null,
        playerId: o.playerId || null,
        sortOrder: idx,
      }))
    )

    return contest
  })
}

export async function lockCmsPickemContest(contestId: string) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  await db
    .update(predictionContests)
    .set({ status: 'locked' })
    .where(eq(predictionContests.id, contestId))
  return { ok: true }
}

export async function settleCmsPickemContest(contestId: string, winningOptionId: string) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()

  return db.transaction(async (tx) => {
    const [contest] = await tx
      .select()
      .from(predictionContests)
      .where(eq(predictionContests.id, contestId))
      .limit(1)

    if (!contest) throw new Error('Contest not found')
    if (contest.status === 'settled' || contest.status === 'void') {
      throw new Error('Contest is already finalized')
    }

    await tx
      .update(predictionContests)
      .set({
        status: 'settled',
        winningOptionId,
        settledAt: new Date(),
      })
      .where(eq(predictionContests.id, contestId))

    const votes = await tx
      .select()
      .from(predictionVotes)
      .where(eq(predictionVotes.contestId, contestId))

    if (votes.length === 0) return { ok: true, settledVotes: 0 }

    const userIds = Array.from(new Set(votes.map((v) => v.userId)))
    const users = await tx
      .select()
      .from(predictorUsers)
      .where(inArray(predictorUsers.id, userIds))
    const userMap = new Map(users.map((u) => [u.id, u]))

    for (const v of votes) {
      const user = userMap.get(v.userId)
      if (!user) continue
      const won = v.optionId === winningOptionId
      if (won) {
        const payout =
          contest.mode === 'jackpot'
            ? v.stakeCoins * contest.multiplier
            : contest.rewardCoins
        const newStreak = user.currentStreak + 1
        const newBest = Math.max(user.bestStreak, newStreak)

        await tx
          .update(predictionVotes)
          .set({ status: 'won', payoutCoins: payout, updatedAt: new Date() })
          .where(eq(predictionVotes.id, v.id))

        await tx
          .update(predictorUsers)
          .set({
            etCoins: user.etCoins + payout,
            totalEarned: user.totalEarned + payout,
            correctPicks: user.correctPicks + 1,
            settledPicks: user.settledPicks + 1,
            currentStreak: newStreak,
            bestStreak: newBest,
            updatedAt: new Date(),
          })
          .where(eq(predictorUsers.id, user.id))

        if (payout > 0) {
          await tx.insert(etCoinTransactions).values({
            userId: user.id,
            type: contest.mode === 'jackpot' ? 'payout' : 'earn',
            amount: payout,
            description: `Won prediction: "${contest.title}"`,
            referenceId: contest.id,
          })
        }
      } else {
        await tx
          .update(predictionVotes)
          .set({ status: 'lost', payoutCoins: 0, updatedAt: new Date() })
          .where(eq(predictionVotes.id, v.id))

        await tx
          .update(predictorUsers)
          .set({
            settledPicks: user.settledPicks + 1,
            currentStreak: 0,
            updatedAt: new Date(),
          })
          .where(eq(predictorUsers.id, user.id))
      }
    }

    return { ok: true, settledVotes: votes.length }
  })
}

export async function voidCmsPickemContest(contestId: string) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()

  return db.transaction(async (tx) => {
    const [contest] = await tx
      .select()
      .from(predictionContests)
      .where(eq(predictionContests.id, contestId))
      .limit(1)

    if (!contest) throw new Error('Contest not found')
    if (contest.status === 'settled' || contest.status === 'void') {
      throw new Error('Contest is already finalized')
    }

    await tx
      .update(predictionContests)
      .set({ status: 'void', settledAt: new Date() })
      .where(eq(predictionContests.id, contestId))

    const votes = await tx
      .select()
      .from(predictionVotes)
      .where(eq(predictionVotes.contestId, contestId))

    for (const v of votes) {
      await tx
        .update(predictionVotes)
        .set({ status: 'void', updatedAt: new Date() })
        .where(eq(predictionVotes.id, v.id))

      if (v.stakeCoins > 0) {
        await tx
          .update(predictorUsers)
          .set({
            etCoins: sql`${predictorUsers.etCoins} + ${v.stakeCoins}`,
            updatedAt: new Date(),
          })
          .where(eq(predictorUsers.id, v.userId))

        await tx.insert(etCoinTransactions).values({
          userId: v.userId,
          type: 'refund',
          amount: v.stakeCoins,
          description: `Voided prediction refund: "${contest.title}"`,
          referenceId: contest.id,
        })
      }
    }

    return { ok: true }
  })
}

export async function createCmsRewardItem(input: {
  title: string
  category: string
  coinCost: number
  description?: string | null
  stock?: number | null
}) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  const [created] = await db
    .insert(rewardItems)
    .values({
      title: input.title.trim(),
      category: input.category || 'voucher',
      coinCost: Math.max(50, Math.floor(input.coinCost)),
      description: input.description?.trim() || null,
      stock: input.stock ?? null,
      isActive: true,
    })
    .returning()
  return created
}

export async function resolveCmsRedeemRequest(
  requestId: string,
  status: 'fulfilled' | 'rejected',
  adminNote?: string | null
) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()

  return db.transaction(async (tx) => {
    const [reqRow] = await tx
      .select()
      .from(redeemRequests)
      .where(eq(redeemRequests.id, requestId))
      .limit(1)

    if (!reqRow) throw new Error('Redeem request not found')
    if (reqRow.status !== 'pending') throw new Error('Request is already resolved')

    await tx
      .update(redeemRequests)
      .set({
        status,
        adminNote: adminNote?.trim() || null,
        resolvedAt: new Date(),
      })
      .where(eq(redeemRequests.id, requestId))

    if (status === 'rejected') {
      await tx
        .update(predictorUsers)
        .set({
          etCoins: sql`${predictorUsers.etCoins} + ${reqRow.coinCost}`,
          updatedAt: new Date(),
        })
        .where(eq(predictorUsers.id, reqRow.userId))

      await tx.insert(etCoinTransactions).values({
        userId: reqRow.userId,
        type: 'refund',
        amount: reqRow.coinCost,
        description: `Refunded rejected redeem request`,
        referenceId: reqRow.id,
      })
    }

    return { ok: true }
  })
}

export async function reopenCmsPickemContest(contestId: string, extendMinutes = 15) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  const [contest] = await db
    .select()
    .from(predictionContests)
    .where(eq(predictionContests.id, contestId))
    .limit(1)
  if (!contest) throw new Error('Contest not found')
  if (contest.status !== 'locked') {
    throw new Error('Only locked (unsettled) contests can be reopened')
  }
  const newLock =
    contest.locksAt.getTime() > Date.now()
      ? contest.locksAt
      : new Date(Date.now() + Math.max(5, extendMinutes) * 60_000)
  await db
    .update(predictionContests)
    .set({ status: 'open', locksAt: newLock })
    .where(eq(predictionContests.id, contestId))
  return { ok: true }
}

export async function updateCmsContestLockTime(contestId: string, locksAtIso: string) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const date = new Date(locksAtIso)
  if (Number.isNaN(date.getTime())) throw new Error('Invalid lock date/time')
  const db = getDb()
  await db
    .update(predictionContests)
    .set({ locksAt: date })
    .where(eq(predictionContests.id, contestId))
  return { ok: true }
}

export async function duplicateCmsPickemContest(contestId: string, newMatchLabel?: string | null) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  return db.transaction(async (tx) => {
    const [orig] = await tx
      .select()
      .from(predictionContests)
      .where(eq(predictionContests.id, contestId))
      .limit(1)
    if (!orig) throw new Error('Contest not found')
    const opts = await tx
      .select()
      .from(predictionOptions)
      .where(eq(predictionOptions.contestId, contestId))
      .orderBy(asc(predictionOptions.sortOrder))

    const [cloned] = await tx
      .insert(predictionContests)
      .values({
        tournamentId: orig.tournamentId,
        gameId: orig.gameId,
        title: `${orig.title} (Copy)`,
        questionType: orig.questionType,
        mode: orig.mode,
        matchLabel: newMatchLabel?.trim() || orig.matchLabel,
        rewardCoins: orig.rewardCoins,
        minStake: orig.minStake,
        maxStake: orig.maxStake,
        multiplier: orig.multiplier,
        status: 'open',
        locksAt: new Date(Date.now() + 30 * 60_000),
      })
      .returning()

    if (opts.length > 0) {
      await tx.insert(predictionOptions).values(
        opts.map((o, idx) => ({
          contestId: cloned.id,
          label: o.label,
          sublabel: o.sublabel,
          logoUrl: o.logoUrl,
          teamId: o.teamId,
          playerId: o.playerId,
          sortOrder: idx,
        }))
      )
    }
    return cloned
  })
}

export async function deleteCmsPickemContest(contestId: string) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  const existingVotes = await db
    .select({ id: predictionVotes.id })
    .from(predictionVotes)
    .where(eq(predictionVotes.contestId, contestId))
    .limit(1)
  if (existingVotes.length > 0) {
    throw new Error('Cannot delete a market that already has user picks. Use Void & Refund instead.')
  }
  await db.delete(predictionContests).where(eq(predictionContests.id, contestId))
  return { ok: true }
}

export async function updateCmsRewardItem(
  rewardId: string,
  updates: {
    title?: string
    category?: string
    coinCost?: number
    description?: string | null
    stock?: number | null
    isActive?: boolean
  }
) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  const patch: Record<string, unknown> = {}
  if (updates.title !== undefined && updates.title.trim()) patch.title = updates.title.trim()
  if (updates.category !== undefined) patch.category = updates.category
  if (updates.coinCost !== undefined) patch.coinCost = Math.max(50, Math.floor(updates.coinCost))
  if (updates.description !== undefined) patch.description = updates.description?.trim() || null
  if (updates.stock !== undefined) patch.stock = updates.stock
  if (updates.isActive !== undefined) patch.isActive = updates.isActive

  await db.update(rewardItems).set(patch).where(eq(rewardItems.id, rewardId))
  return { ok: true }
}

export async function deleteCmsRewardItem(rewardId: string) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  const pending = await db
    .select({ id: redeemRequests.id })
    .from(redeemRequests)
    .where(sql`${redeemRequests.rewardId} = ${rewardId} AND ${redeemRequests.status} = 'pending'`)
    .limit(1)
  if (pending.length > 0) {
    throw new Error('Cannot delete a reward with pending redeem requests. Pause it instead.')
  }
  await db.delete(rewardItems).where(eq(rewardItems.id, rewardId))
  return { ok: true }
}

export async function adjustPredictorCoins(
  userId: string,
  amount: number,
  reason: string
) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const delta = Math.trunc(Number(amount))
  const cleanReason = reason.trim()
  if (!Number.isFinite(delta) || delta === 0) throw new Error('Adjustment amount must be non-zero')
  if (cleanReason.length < 3) throw new Error('Please provide a clear audit reason')

  const db = getDb()
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(predictorUsers)
      .where(eq(predictorUsers.id, userId))
      .limit(1)
    if (!user) throw new Error('Predictor user not found')
    const nextBalance = user.etCoins + delta
    if (nextBalance < 0) {
      throw new Error(`Cannot deduct below 0 ET Coins (current balance: ${user.etCoins})`)
    }
    await tx
      .update(predictorUsers)
      .set({
        etCoins: nextBalance,
        updatedAt: new Date(),
      })
      .where(eq(predictorUsers.id, userId))

    await tx.insert(etCoinTransactions).values({
      userId,
      type: delta > 0 ? 'admin_credit' : 'admin_debit',
      amount: delta,
      description: `Admin adjustment: ${cleanReason}`,
    })
    return { ok: true, etCoins: nextBalance }
  })
}

export async function setPredictorBanStatus(
  userId: string,
  isBanned: boolean,
  banReason?: string | null
) {
  if (!isDatabaseConfigured()) throw new Error('Database is not configured')
  const db = getDb()
  await db
    .update(predictorUsers)
    .set({
      isBanned,
      banReason: isBanned ? (banReason?.trim() || 'Violated fair-play policy') : null,
      updatedAt: new Date(),
    })
    .where(eq(predictorUsers.id, userId))
  return { ok: true }
}
