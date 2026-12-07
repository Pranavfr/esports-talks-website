import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { createClient } from '@supabase/supabase-js'

export interface UploadResult {
  key: string
  url: string
  mimeType: string
  sizeBytes: number
  provider: 'r2' | 'supabase' | 'inline'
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

export function isSupabaseStorageConfigured(): boolean {
  const url = (
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim()
  const secret = (
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim()
  return Boolean(url && secret && !url.includes('your-project.supabase.co'))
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

async function uploadToSupabaseStorage(params: {
  key: string
  buffer: Buffer
  mimeType: string
}): Promise<UploadResult> {
  const url = (
    process.env.SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    ''
  ).trim()
  const key = (
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    ''
  ).trim()
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'media'

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: existingBucket } = await supabase.storage.getBucket(bucket)
  if (!existingBucket) {
    await supabase.storage.createBucket(bucket, { public: true })
  }

  const { error } = await supabase.storage
    .from(bucket)
    .upload(params.key, params.buffer, {
      contentType: params.mimeType,
      cacheControl: '31536000',
      upsert: false,
    })

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`)
  }

  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(params.key)
  return {
    key: params.key,
    url: pub.publicUrl,
    mimeType: params.mimeType,
    sizeBytes: params.buffer.byteLength,
    provider: 'supabase',
  }
}

/**
 * Uploads an asset buffer to Cloudflare R2 (if configured), otherwise Supabase Storage
 * (when SUPABASE_URL + SUPABASE_SECRET_KEY are configured), or an inline fallback.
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

  if (isR2Configured()) {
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

  if (isSupabaseStorageConfigured()) {
    return uploadToSupabaseStorage({
      key,
      buffer: params.buffer,
      mimeType: params.mimeType,
    })
  }

  const base64 = params.buffer.toString('base64')
  return {
    key,
    url: `data:${params.mimeType};base64,${base64}`,
    mimeType: params.mimeType,
    sizeBytes: params.buffer.byteLength,
    provider: 'inline',
  }
}
