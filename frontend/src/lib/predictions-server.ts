import { cookies } from 'next/headers'
import {
  getPickemArenaData,
  getPredictorProfile,
  PREDICTOR_COOKIE_NAME,
  verifyPredictorToken,
} from '@esportstalks/backend'
import type { PredictionArenaPayload } from '@/components/predictions/types'

export async function loadPredictionArenaServer(): Promise<PredictionArenaPayload> {
  const cookieStore = await cookies()
  const token = cookieStore.get(PREDICTOR_COOKIE_NAME)?.value
  const userId = verifyPredictorToken(token)

  const arena = await getPickemArenaData(userId)
  const profile = userId ? await getPredictorProfile(userId) : null

  return {
    ...arena,
    profile,
  }
}
