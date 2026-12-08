import { NextRequest, NextResponse } from 'next/server'
import {
  isDatabaseConfigured,
  savePageWithRbac,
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
      { error: 'Connect DATABASE_URL in .env to save pages.' },
      { status: 400 }
    )
  }

  try {
    const body = (await request.json()) as {
      slug: string
      title: string
      metaDescription?: string
      bodyMarkdown: string
      isPublished: boolean
    }
    const saved = await savePageWithRbac(actor, body)
    const reval = saved.isPublished
      ? await triggerFrontendRevalidate([`/p/${saved.slug}`, '/'])
      : null
    return NextResponse.json({
      ok: true,
      slug: saved.slug,
      isPublished: saved.isPublished,
      revalidated: reval,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save page'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') ? 403 : 400 }
    )
  }
}
