import { NextRequest, NextResponse } from 'next/server'
import {
  getDb,
  isDatabaseConfigured,
  mediaAssets,
  uploadMediaBuffer,
} from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const session = await getCmsSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file')
  const folder = String(formData.get('folder') ?? 'general')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File is required' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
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
}
