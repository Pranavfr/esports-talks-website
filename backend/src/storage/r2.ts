import crypto from 'node:crypto'
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'

export interface UploadResult {
  key: string
  url: string
  mimeType: string
  sizeBytes: number
  provider: 'r2'
}

export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024 // 8 MB

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
])

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
}

let cachedR2Client: S3Client | null = null

export function detectImageMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png'
  }
  // GIF: GIF87a / GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'image/gif'
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }
  // AVIF: ....ftypavif / ftypavis
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii')
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
      return 'image/avif'
    }
  }
  return null
}

/**
 * Validates that a buffer is a safe raster image (JPEG/PNG/WebP/AVIF/GIF)
 * under 8 MB using magic-byte inspection. Explicitly rejects SVG/HTML/JS.
 */
export function validateImageBuffer(params: {
  buffer: Buffer
  filename: string
  mimeType?: string
}): { safeMimeType: string; safeFilename: string } {
  if (!params.buffer || params.buffer.byteLength === 0) {
    throw new Error('Image file is empty.')
  }
  if (params.buffer.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Image exceeds maximum allowed size of 8 MB.')
  }

  const detected = detectImageMimeFromMagicBytes(params.buffer)
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected)) {
    throw new Error(
      'Unsupported or unsafe file type. Only JPEG, PNG, WebP, AVIF, and GIF images are allowed (SVG/HTML are blocked).'
    )
  }

  const expectedExt = MIME_TO_EXT[detected] ?? '.webp'
  const baseName = params.filename
    .replace(/\.[a-z0-9]{1,8}$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9\-_]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)

  return {
    safeMimeType: detected,
    safeFilename: `${baseName || 'asset'}${expectedExt}`,
  }
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim() &&
      process.env.R2_PUBLIC_URL?.trim()
  )
}

export function getMediaStorageProvider(): 'r2' | 'unconfigured' {
  return isR2Configured() ? 'r2' : 'unconfigured'
}

function getR2Client(): S3Client {
  if (!isR2Configured()) {
    throw new Error(
      'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL in .env.'
    )
  }

  if (!cachedR2Client) {
    cachedR2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID!.trim()}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!.trim(),
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!.trim(),
      },
    })
  }
  return cachedR2Client
}

/**
 * Uploads an asset buffer to Cloudflare R2 and returns its public CDN URL.
 */
export async function uploadMediaBuffer(params: {
  buffer: Buffer
  filename: string
  mimeType: string
  folder?: string
}): Promise<UploadResult> {
  const { safeMimeType, safeFilename } = validateImageBuffer({
    buffer: params.buffer,
    filename: params.filename,
    mimeType: params.mimeType,
  })
  const folder = (params.folder ?? 'general')
    .replace(/[^a-z0-9-_]/gi, '')
    .slice(0, 40) || 'general'
  const key = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeFilename}`

  const client = getR2Client()
  await client.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!.trim(),
      Key: key,
      Body: params.buffer,
      ContentType: safeMimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  const baseUrl = process.env.R2_PUBLIC_URL!.trim().replace(/\/$/, '')
  return {
    key,
    url: `${baseUrl}/${key}`,
    mimeType: safeMimeType,
    sizeBytes: params.buffer.byteLength,
    provider: 'r2',
  }
}

/**
 * Deletes an uploaded media object from Cloudflare R2.
 */
export async function deleteMediaObject(key: string): Promise<void> {
  if (!key) return

  const client = getR2Client()
  await client.send(
    new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!.trim(),
      Key: key,
    })
  )
}
