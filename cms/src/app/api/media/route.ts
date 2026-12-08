import { NextRequest, NextResponse } from 'next/server'
import {
  deleteMediaAsset,
  getDb,
  hasPermission,
  isDatabaseConfigured,
  listMediaAssets,
  mediaAssets,
  recordMediaDeleteAudit,
  uploadMediaBuffer,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const assets = await listMediaAssets()
  return NextResponse.json({ ok: true, assets })
}

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file')
  const folder = String(formData.get('folder') ?? 'general')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File is required' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  try {
    const uploaded = await uploadMediaBuffer({
      buffer,
      filename: file.name,
      mimeType: file.type || 'image/webp',
      folder,
    })

    if (isDatabaseConfigured()) {
      const db = getDb()
      await db.insert(mediaAssets).values({
        filename: file.name,
        url: uploaded.url,
        key: uploaded.key,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        folder,
      })
    }

    return NextResponse.json({ ok: true, asset: uploaded })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (
    !hasPermission(actor, 'archive_entity') &&
    !hasPermission(actor, 'hard_delete')
  ) {
    return NextResponse.json(
      { error: 'Permission denied: Archive or Delete permission required to remove media.' },
      { status: 403 }
    )
  }

  const body = (await request.json().catch(() => null)) as { id?: string } | null
  if (!body?.id) {
    return NextResponse.json({ error: 'Asset id is required' }, { status: 400 })
  }

  const result = await deleteMediaAsset(body.id)
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? 'Delete failed' },
      { status: 404 }
    )
  }
  await recordMediaDeleteAudit(actor, body.id)

  return NextResponse.json(result)
}
