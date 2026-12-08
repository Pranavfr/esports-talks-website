import { NextRequest, NextResponse } from 'next/server'
import {
  isDatabaseConfigured,
  switchPlayerOrg,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Connect DATABASE_URL in .env to execute transfers.' },
      { status: 400 }
    )
  }

  try {
    const body = (await request.json()) as {
      playerId: string
      toTeamId?: string | null
      toOrgId?: string | null
      role?: string
      credibility?: 'official' | 'confirmed' | 'rumor'
      summary: string
      sourceUrl?: string | null
    }

    const result = await switchPlayerOrg(actor, {
      playerId: body.playerId,
      toOrgId: body.toOrgId ?? null,
      toTeamId: body.toTeamId ?? null,
      role: body.role || 'Player',
      tenureType: 'permanent',
      credibility: body.credibility || 'official',
      summary: body.summary,
      sourceUrl: body.sourceUrl ?? null,
      postToTransfers: true,
    })
    const reval = await triggerFrontendRevalidate(['/'])
    return NextResponse.json({ ok: true, result, revalidated: reval })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Transfer failed'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') ? 403 : 400 }
    )
  }
}
