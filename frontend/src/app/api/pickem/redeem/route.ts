import { NextRequest, NextResponse } from 'next/server'
import {
  PREDICTOR_COOKIE_NAME,
  submitRedeemRequest,
  verifyPredictorToken,
} from '@esportstalks/backend'

export async function POST(request: NextRequest) {
  const token = request.cookies.get(PREDICTOR_COOKIE_NAME)?.value
  const userId = verifyPredictorToken(token)
  if (!userId) {
    return NextResponse.json(
      { error: 'Please sign in to redeem ET Coins' },
      { status: 401 }
    )
  }

  try {
    const body = (await request.json()) as {
      rewardId?: string
      deliveryDetail?: string
    }
    if (!body.rewardId || !body.deliveryDetail) {
      return NextResponse.json(
        { error: 'rewardId and deliveryDetail are required' },
        { status: 400 }
      )
    }

    const result = await submitRedeemRequest({
      userId,
      rewardId: body.rewardId,
      deliveryDetail: body.deliveryDetail,
    })

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to redeem reward'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
