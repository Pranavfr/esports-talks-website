import { NextRequest, NextResponse } from 'next/server'
import {
  deleteTournamentMatch,
  recordOrUpdateBrMatch,
  recordOrUpdateSeriesMatch,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown> & {
      mode?: 'br' | 'series'
      tournamentId?: string
    }
    const result =
      body.mode === 'series'
        ? await recordOrUpdateSeriesMatch(actor, body)
        : await recordOrUpdateBrMatch(actor, body)

    const slug = result.gameSlug || 'bgmi'
    const reval = await triggerFrontendRevalidate([
      '/',
      `/${slug}`,
      `/${slug}/tournaments`,
    ])
    return NextResponse.json({ ok: true, match: result.match, revalidated: reval })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to save match'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') || msg.includes('locked') ? 403 : 400 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const id = request.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'Match id required' }, { status: 400 })
  }

  try {
    const res = await deleteTournamentMatch(actor, id)
    await triggerFrontendRevalidate(['/'])
    return NextResponse.json(res)
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to delete match'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') || msg.includes('locked') ? 403 : 400 }
    )
  }
}
