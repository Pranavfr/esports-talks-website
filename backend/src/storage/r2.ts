import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

export interface UploadResult {
  key: string
  url: string
  mimeType: string
  sizeBytes: number
  provider: 'r2' | 'inline'
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL
  )
}

function getR2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
    },
  })
}

/**
 * Uploads an asset buffer to Cloudflare R2 (zero egress CDN) when configured.
 * Falls back to a base64 data URL in local dev when R2 env vars are unset.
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

  if (!isR2Configured()) {
    const base64 = params.buffer.toString('base64')
    return {
      key,
      url: `data:${params.mimeType};base64,${base64}`,
      mimeType: params.mimeType,
      sizeBytes: params.buffer.byteLength,
      provider: 'inline',
    }
  }

  const client = getR2Client()
  await client.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: params.buffer,
      ContentType: params.mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  const baseUrl = (process.env.R2_PUBLIC_URL ?? '').replace(/\/$/, '')
  return {
    key,
    url: `${baseUrl}/${key}`,
    mimeType: params.mimeType,
    sizeBytes: params.buffer.byteLength,
    provider: 'r2',
  }
}
