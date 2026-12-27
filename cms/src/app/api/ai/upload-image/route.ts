import { NextRequest, NextResponse } from 'next/server'
import {
  assertPermission,
  auditLogs,
  getDb,
  isDatabaseConfigured,
  mediaAssets,
  uploadMediaBuffer,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    assertPermission(actor, 'manage_media')
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      { status: 403 }
    )
  }

  try {
    const formData = await req.formData()
    const file = formData.get('file')
    const folder = String(formData.get('folder') ?? 'ai-uploads').trim() || 'ai-uploads'
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const uploaded = await uploadMediaBuffer({
      buffer,
      filename: file.name || 'ai-upload.webp',
      mimeType: file.type || 'image/webp',
      folder,
    })

    if (isDatabaseConfigured()) {
      const db = getDb()
      await db.insert(mediaAssets).values({
        filename: file.name || 'ai-upload.webp',
        url: uploaded.url,
        key: uploaded.key,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        folder,
      })
      await db.insert(auditLogs).values({
        actorEmail: actor.email.toLowerCase(),
        action: 'ai_import_upload_image',
        entityType: 'media_asset',
        afterData: { url: uploaded.url, folder, sizeBytes: uploaded.sizeBytes },
        details: { filename: file.name || 'ai-upload.webp' },
      })
    }

    return NextResponse.json({ ok: true, asset: uploaded })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Image upload failed' },
      { status: 400 }
    )
  }
}
