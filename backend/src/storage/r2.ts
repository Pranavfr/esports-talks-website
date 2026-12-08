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

  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID!.trim()}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!.trim(),
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!.trim(),
    },
  })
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
  const safeName = params.filename
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/^-|-$/g, '')
  const folder = (params.folder ?? 'general').replace(/[^a-z0-9-_]/gi, '')
  const key = `${folder}/${Date.now()}-${safeName}`

  const client = getR2Client()
  await client.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!.trim(),
      Key: key,
      Body: params.buffer,
      ContentType: params.mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  const baseUrl = process.env.R2_PUBLIC_URL!.trim().replace(/\/$/, '')
  return {
    key,
    url: `${baseUrl}/${key}`,
    mimeType: params.mimeType,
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
