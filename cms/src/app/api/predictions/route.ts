import { NextRequest, NextResponse } from 'next/server'
import {
  adjustPredictorCoins,
  createCmsPickemContest,
  createCmsRewardItem,
  deleteCmsPickemContest,
  deleteCmsRewardItem,
  duplicateCmsPickemContest,
  getCmsPickemDashboard,
  hasPermission,
  lockCmsPickemContest,
  reopenCmsPickemContest,
  resolveCmsRedeemRequest,
  setPredictorBanStatus,
  settleCmsPickemContest,
  updateCmsContestLockTime,
  updateCmsRewardItem,
  voidCmsPickemContest,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function jsonNoStore(body: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set('Cache-Control', 'private, no-store')
  return NextResponse.json(body, { ...init, headers })
}

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) {
    return jsonNoStore({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!hasPermission(actor, 'manage_predictions')) {
    return jsonNoStore({ error: 'Forbidden' }, { status: 403 })
  }
  const data = await getCmsPickemDashboard()
  return jsonNoStore(data)
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return jsonNoStore({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!hasPermission(actor, 'manage_predictions')) {
    return jsonNoStore({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const action = String(body.action ?? '')

    if (action === 'create_contest') {
      const created = await createCmsPickemContest(
        {
          tournamentId: (body.tournamentId as string | null) ?? null,
          gameId: (body.gameId as string | null) ?? null,
          title: String(body.title ?? ''),
          questionType: String(body.questionType ?? 'custom'),
          mode: body.mode === 'jackpot' ? 'jackpot' : 'standard',
          matchLabel: (body.matchLabel as string | null) ?? null,
          rewardCoins: Number(body.rewardCoins ?? 100),
          minStake: Number(body.minStake ?? 50),
          maxStake: Number(body.maxStake ?? 500),
          multiplier: Number(body.multiplier ?? 2),
          locksAt: String(body.locksAt ?? new Date(Date.now() + 3600_000).toISOString()),
          options: Array.isArray(body.options)
            ? (body.options as {
                label: string
                sublabel?: string | null
                logoUrl?: string | null
                teamId?: string | null
                playerId?: string | null
              }[])
            : [],
        },
        actor
      )
      return jsonNoStore({ ok: true, contest: created })
    }

    if (action === 'lock_contest') {
      await lockCmsPickemContest(String(body.contestId ?? ''), actor)
      return jsonNoStore({ ok: true })
    }

    if (action === 'reopen_contest') {
      await reopenCmsPickemContest(
        String(body.contestId ?? ''),
        Number(body.extendMinutes ?? 15),
        actor
      )
      return jsonNoStore({ ok: true })
    }

    if (action === 'update_lock') {
      await updateCmsContestLockTime(
        String(body.contestId ?? ''),
        String(body.locksAt ?? ''),
        actor
      )
      return jsonNoStore({ ok: true })
    }

    if (action === 'duplicate_contest') {
      const cloned = await duplicateCmsPickemContest(
        String(body.contestId ?? ''),
        (body.matchLabel as string | null) ?? null,
        actor
      )
      return jsonNoStore({ ok: true, contest: cloned })
    }

    if (action === 'delete_contest') {
      await deleteCmsPickemContest(String(body.contestId ?? ''), actor)
      return jsonNoStore({ ok: true })
    }

    if (action === 'settle_contest') {
      const res = await settleCmsPickemContest(
        String(body.contestId ?? ''),
        String(body.winningOptionId ?? ''),
        actor
      )
      return jsonNoStore(res)
    }

    if (action === 'void_contest') {
      await voidCmsPickemContest(String(body.contestId ?? ''), actor)
      return jsonNoStore({ ok: true })
    }

    if (action === 'create_reward') {
      const reward = await createCmsRewardItem(
        {
          title: String(body.title ?? ''),
          category: String(body.category ?? 'voucher'),
          coinCost: Number(body.coinCost ?? 1000),
          description: (body.description as string | null) ?? null,
          stock:
            body.stock !== undefined && body.stock !== null && body.stock !== ''
              ? Number(body.stock)
              : null,
        },
        actor
      )
      return jsonNoStore({ ok: true, reward })
    }

    if (action === 'update_reward') {
      await updateCmsRewardItem(
        String(body.rewardId ?? ''),
        {
          title: body.title !== undefined ? String(body.title) : undefined,
          category: body.category !== undefined ? String(body.category) : undefined,
          coinCost: body.coinCost !== undefined ? Number(body.coinCost) : undefined,
          description:
            body.description !== undefined ? (body.description as string | null) : undefined,
          stock:
            body.stock === '' || body.stock === null
              ? null
              : body.stock !== undefined
                ? Number(body.stock)
                : undefined,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
        actor
      )
      return jsonNoStore({ ok: true })
    }

    if (action === 'delete_reward') {
      await deleteCmsRewardItem(String(body.rewardId ?? ''), actor)
      return jsonNoStore({ ok: true })
    }

    if (action === 'resolve_redeem') {
      if (body.status !== 'fulfilled' && body.status !== 'rejected') {
        return jsonNoStore(
          { error: 'Invalid status. Must be fulfilled or rejected.' },
          { status: 400 }
        )
      }
      await resolveCmsRedeemRequest(
        String(body.requestId ?? ''),
        body.status,
        (body.adminNote as string | null) ?? null,
        actor
      )
      return jsonNoStore({ ok: true })
    }

    if (action === 'adjust_coins') {
      const res = await adjustPredictorCoins(
        String(body.userId ?? ''),
        Number(body.amount ?? 0),
        String(body.reason ?? ''),
        actor
      )
      return jsonNoStore(res)
    }

    if (action === 'ban_user') {
      await setPredictorBanStatus(
        String(body.userId ?? ''),
        Boolean(body.isBanned),
        (body.banReason as string | null) ?? null,
        actor
      )
      return jsonNoStore({ ok: true })
    }

    return jsonNoStore({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Action failed'
    return jsonNoStore({ error: message }, { status: 400 })
  }
}
