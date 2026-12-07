import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  getDb,
  isDatabaseConfigured,
  articles,
  games,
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
      { error: 'Connect DATABASE_URL in .env to publish articles.' },
      { status: 400 }
    )
  }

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

  const cleanSlug = body.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')

  const db = getDb()
  let gameId: string | null = null
  if (body.gameSlug) {
    const [g] = await db
      .select()
      .from(games)
      .where(eq(games.slug, body.gameSlug))
      .limit(1)
    gameId = g?.id ?? null
  }

  await db
    .insert(articles)
    .values({
      slug: cleanSlug,
      title: body.title,
      excerpt: body.excerpt,
      contentMarkdown: body.contentMarkdown,
      category: body.category || 'News',
      gameId,
      coverImageUrl: body.coverImageUrl || null,
      authorName: body.authorName || 'EsportsTalks Desk',
      isEditorsPick: Boolean(body.isEditorsPick),
      status: body.status || 'published',
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: articles.slug,
      set: {
        title: body.title,
        excerpt: body.excerpt,
        contentMarkdown: body.contentMarkdown,
        category: body.category || 'News',
        gameId,
        coverImageUrl: body.coverImageUrl || null,
        authorName: body.authorName || 'EsportsTalks Desk',
        isEditorsPick: Boolean(body.isEditorsPick),
        status: body.status || 'published',
        updatedAt: new Date(),
      },
    })

  const reval = await triggerFrontendRevalidate([
    '/',
    '/news',
    `/news/${cleanSlug}`,
  ])
  return NextResponse.json({ ok: true, slug: cleanSlug, revalidated: reval })
}
