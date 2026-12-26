import { NextRequest, NextResponse } from 'next/server'
import {
  getPickemArenaData,
  getPredictorProfile,
  PREDICTOR_COOKIE_NAME,
  verifyPredictorToken,
} from '@esportstalks/backend'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const token = request.cookies.get(PREDICTOR_COOKIE_NAME)?.value
  const userId = verifyPredictorToken(token)

  const [arena, profile] = await Promise.all([
    getPickemArenaData(userId),
    userId ? getPredictorProfile(userId) : Promise.resolve(null),
  ])

  return NextResponse.json({
    ...arena,
    profile,
  })
}
