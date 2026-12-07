import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-revalidate-secret')
  const expected = process.env.REVALIDATE_SECRET

  if (!expected || secret !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      paths?: string[]
    }
    const paths = Array.isArray(body.paths) && body.paths.length > 0
      ? body.paths
      : ['/']

    for (const p of paths) {
      revalidatePath(p)
    }
    revalidatePath('/', 'layout')

    return NextResponse.json({
      revalidated: true,
      paths,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Revalidation failed',
        detail: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
