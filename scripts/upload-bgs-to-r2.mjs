/**
 * Uploads active lossless background PNGs from frontend/public/ to Cloudflare R2
 * with Cache-Control: public, max-age=31536000, immutable (zero quality loss!).
 *
 * SAFETY: Refuses to print or recommend .r2.dev URLs because .r2.dev is uncached
 * and billed per Class B read op. Attach a custom Cloudflare domain (e.g.
 * https://cdn.esportstalks.com) to your bucket first, then run:
 *   R2_CDN_URL=https://cdn.esportstalks.com node scripts/upload-bgs-to-r2.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

const root = process.cwd()
const envPath = path.join(root, '.env')
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '')
    }
  }
}

const cdnUrl = (process.env.R2_CDN_URL || '').trim().replace(/\/$/, '')
if (!cdnUrl || cdnUrl.includes('.r2.dev')) {
  console.error(
    'Refusing to run without a custom CDN domain. Set R2_CDN_URL=https://cdn.esportstalks.com'
  )
  process.exit(1)
}

const { R2_ENDPOINT, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env
const endpoint = R2_ENDPOINT || (R2_ACCOUNT_ID ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : '')
if (!endpoint || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
  console.error('Missing R2 credentials in .env')
  process.exit(1)
}

const client = new S3Client({
  region: 'auto',
  endpoint,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
})

const publicDir = path.join(root, 'frontend', 'public')
const files = fs
  .readdirSync(publicDir)
  .filter((f) => f.toLowerCase().endsWith('.png') && fs.statSync(path.join(publicDir, f)).size > 500_000)

for (const file of files) {
  const fullPath = path.join(publicDir, file)
  const key = `site-bg/${file}`
  const body = fs.readFileSync(fullPath)
  await client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: 'image/png',
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )
  console.log(`Uploaded ${file} -> ${cdnUrl}/site-bg/${encodeURIComponent(file)}`)
}
