import { NextRequest, NextResponse } from 'next/server'
import {
  getDb,
  isDatabaseConfigured,
  pages,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const session = await getCmsSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Connect DATABASE_URL in .env to save pages.' },
      { status: 400 }
    )
  }

  const body = (await request.json()) as {
    slug: string
    title: string
    metaDescription?: string
    bodyMarkdown: string
    isPublished: boolean
  }

  const cleanSlug = body.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')

  const db = getDb()
  await db
    .insert(pages)
    .values({
      slug: cleanSlug,
      title: body.title,
      metaDescription: body.metaDescription ?? null,
      bodyMarkdown: body.bodyMarkdown,
      isPublished: body.isPublished,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: pages.slug,
      set: {
        title: body.title,
        metaDescription: body.metaDescription ?? null,
        bodyMarkdown: body.bodyMarkdown,
        isPublished: body.isPublished,
        updatedAt: new Date(),
      },
    })

  const reval = await triggerFrontendRevalidate([`/p/${cleanSlug}`, '/'])
  return NextResponse.json({ ok: true, slug: cleanSlug, revalidated: reval })
}
