import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  getDb,
  isDatabaseConfigured,
  triggerFrontendRevalidate,
  uploadMediaBuffer,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const MAX_AVATAR_BYTES = 5 * 1024 * 1024

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const formData = await req.formData()
    const file = formData.get('file')
    const kind = String(formData.get('kind') ?? 'avatar').toLowerCase() === 'banner' ? 'banner' : 'avatar'
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 })
    }
    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 400 })
    }
    const buffer = Buffer.from(await file.arrayBuffer())
    const uploaded = await uploadMediaBuffer({
      buffer,
      filename: file.name || `${kind}.webp`,
      mimeType: file.type || 'image/webp',
      folder: kind === 'banner' ? 'contributors/banners' : 'contributors',
    })

    if (isDatabaseConfigured()) {
      const db = getDb()
      await db
        .update(adminUsers)
        .set(kind === 'banner' ? { bannerUrl: uploaded.url } : { avatarUrl: uploaded.url })
        .where(eq(adminUsers.email, actor.email.toLowerCase()))
      triggerFrontendRevalidate(['/contributors'], ['contributors']).catch(() => {})
    }

    return NextResponse.json({ ok: true, url: uploaded.url })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to upload profile photo' },
      { status: 400 }
    )
  }
}
