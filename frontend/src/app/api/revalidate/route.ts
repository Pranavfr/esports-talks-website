import crypto from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: 'Revalidation secret is not configured' },
      { status: 500 }
    )
  }

  const provided = request.headers.get('x-revalidate-secret') ?? ''
  const secretBuf = Buffer.from(secret)
  const providedBuf = Buffer.from(provided)
  if (
    secretBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(secretBuf, providedBuf)
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      paths?: string[]
      tags?: string[]
    }

    const paths =
      Array.isArray(body.paths) && body.paths.length > 0 ? body.paths : []
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : []

    for (const p of paths) {
      if (typeof p === 'string' && p.startsWith('/')) {
        revalidatePath(p)
      }
    }

    for (const t of tags) {
      if (typeof t === 'string' && t.length > 0) {
        revalidateTag(t, 'max')
      }
    }

    return NextResponse.json({ revalidated: true, paths, tags })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Invalid payload' },
      { status: 400 }
    )
  }
}
