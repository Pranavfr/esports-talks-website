import { NextRequest, NextResponse } from 'next/server'
import {
  PREDICTOR_COOKIE_NAME,
  submitPickemVote,
  verifyPredictorToken,
} from '@esportstalks/backend'

export async function POST(request: NextRequest) {
  const token = request.cookies.get(PREDICTOR_COOKIE_NAME)?.value
  const userId = verifyPredictorToken(token)
  if (!userId) {
    return NextResponse.json(
      { error: 'Please sign in or create a Predictor ID first' },
      { status: 401 }
    )
  }

  try {
    const body = (await request.json()) as {
      contestId?: string
      optionId?: string
      stakeCoins?: number
    }
    if (!body.contestId || !body.optionId) {
      return NextResponse.json(
        { error: 'contestId and optionId are required' },
        { status: 400 }
      )
    }

    const result = await submitPickemVote({
      userId,
      contestId: body.contestId,
      optionId: body.optionId,
      stakeCoins: body.stakeCoins,
    })

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to submit prediction'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
