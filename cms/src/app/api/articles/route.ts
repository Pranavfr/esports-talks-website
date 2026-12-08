import { NextRequest, NextResponse } from 'next/server'
import {
  isDatabaseConfigured,
  saveArticleWithRbac,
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
      { error: 'Connect DATABASE_URL in .env to publish articles.' },
      { status: 400 }
    )
  }

  try {
    const body = (await request.json()) as {
      slug: string
      title: string
      excerpt: string
      contentMarkdown: string
      category: string
      gameSlug?: string
      coverImageUrl?: string
      authorName?: string
      isEditorsPick?: boolean
      status?: string
    }

    const saved = await saveArticleWithRbac(actor, body)
    const reval =
      saved.status === 'published'
        ? await triggerFrontendRevalidate([
            '/',
            '/news',
            `/news/${saved.slug}`,
          ])
        : null
    return NextResponse.json({
      ok: true,
      slug: saved.slug,
      status: saved.status,
      queuedForReview: saved.queuedForReview,
      revalidated: reval,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save article'
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('Permission denied') ? 403 : 400 }
    )
  }
}
