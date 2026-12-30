import { NextRequest, NextResponse } from 'next/server'
import { reviewCommunitySubmission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  try {
    const body = (await request.json()) as {
      decision?: 'approved' | 'rejected'
      reviewNote?: string
      approvedFields?: string[]
    }
    if (body.decision !== 'approved' && body.decision !== 'rejected') {
      return NextResponse.json(
        { error: 'Decision must be approved or rejected' },
        { status: 400 }
      )
    }
    const approvedFields = Array.isArray(body.approvedFields)
      ? body.approvedFields.filter((f): f is string => typeof f === 'string')
      : undefined
    const item = await reviewCommunitySubmission(
      actor,
      id,
      body.decision,
      body.reviewNote,
      approvedFields
    )
    return NextResponse.json({ ok: true, item })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Review failed'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}
