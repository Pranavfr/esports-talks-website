import { NextRequest, NextResponse } from 'next/server'
import {
  createCmsPickemContest,
  createCmsRewardItem,
  getCmsPickemDashboard,
  lockCmsPickemContest,
  resolveCmsRedeemRequest,
  settleCmsPickemContest,
  voidCmsPickemContest,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const data = await getCmsPickemDashboard()
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const action = String(body.action ?? '')

    if (action === 'create_contest') {
      const created = await createCmsPickemContest({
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
      })
      return NextResponse.json({ ok: true, contest: created })
    }

    if (action === 'lock_contest') {
      await lockCmsPickemContest(String(body.contestId ?? ''))
      return NextResponse.json({ ok: true })
    }

    if (action === 'settle_contest') {
      const res = await settleCmsPickemContest(
        String(body.contestId ?? ''),
        String(body.winningOptionId ?? '')
      )
      return NextResponse.json(res)
    }

    if (action === 'void_contest') {
      await voidCmsPickemContest(String(body.contestId ?? ''))
      return NextResponse.json({ ok: true })
    }

    if (action === 'create_reward') {
      const reward = await createCmsRewardItem({
        title: String(body.title ?? ''),
        category: String(body.category ?? 'voucher'),
        coinCost: Number(body.coinCost ?? 1000),
        description: (body.description as string | null) ?? null,
        stock: body.stock !== undefined && body.stock !== null && body.stock !== '' ? Number(body.stock) : null,
      })
      return NextResponse.json({ ok: true, reward })
    }

    if (action === 'resolve_redeem') {
      const status = body.status === 'rejected' ? 'rejected' : 'fulfilled'
      await resolveCmsRedeemRequest(
        String(body.requestId ?? ''),
        status,
        (body.adminNote as string | null) ?? null
      )
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Action failed'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
