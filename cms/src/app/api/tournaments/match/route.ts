import { NextRequest, NextResponse } from 'next/server'
import {
  recordBrMatchResult,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const session = await getCmsSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as {
    tournamentId: string
    title: string
    mapName: string
    entries: { teamId: string; placement: number; elims: number }[]
  }

  try {
    const match = await recordBrMatchResult(body)
    const reval = await triggerFrontendRevalidate(['/', '/bgmi', '/bgmi/tournaments'])
    return NextResponse.json({ ok: true, match, revalidated: reval })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to save match',
      },
      { status: 400 }
    )
  }
}
