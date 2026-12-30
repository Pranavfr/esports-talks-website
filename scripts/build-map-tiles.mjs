/**
 * Builds Google-Maps-style 256x256 WebP deep-zoom tile pyramids (z=0..5, up to 8192x8192)
 * from official PUBG 8K High_Res map PNGs (pubg/api-assets via Git LFS) and uploads them
 * to Cloudflare R2 (cdn.esportstalks.com) with immutable cache headers ($0 egress).
 *
 * Usage:
 *   node scripts/build-map-tiles.mjs erangel miramar rondo taego vikendi sanhok
 *   (no args defaults to erangel miramar rondo taego vikendi sanhok)
 */
import fs from 'node:fs'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import sharp from 'sharp'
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

const { R2_ENDPOINT, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env
const endpoint = R2_ENDPOINT || (R2_ACCOUNT_ID ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : '')
if (!endpoint || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
  console.error('Missing R2 credentials in .env')
  process.exit(1)
}

const s3 = new S3Client({
  region: 'auto',
  endpoint,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
})

const MAP_SOURCES = {
  erangel: 'Erangel_Main_High_Res.png',
  miramar: 'Miramar_Main_High_Res.png',
  sanhok: 'Sanhok_Main_High_Res.png',
  vikendi: 'Vikendi_Main_High_Res.png',
  taego: 'Taego_Main_High_Res.png',
  rondo: 'Rondo_Main_High_Res.png',
  deston: 'Deston_Main_High_Res.png',
  karakin: 'Karakin_Main_High_Res.png',
  paramo: 'Paramo_Main_High_Res.png',
}

const TILE_SIZE = 256
const MAX_ZOOM = 5 // 2^5 * 256 = 8192px native!
const CONCURRENCY = 24
const CACHE_DIR = path.join(root, '.map-cache')
fs.mkdirSync(CACHE_DIR, { recursive: true })

async function downloadIfNeeded(slug, filename) {
  const dest = path.join(CACHE_DIR, filename)
  if (fs.existsSync(dest) && fs.statSync(dest).size > 10_000_000) {
    console.log(`[${slug}] Using cached ${filename} (${(fs.statSync(dest).size / 1e6).toFixed(1)} MB)`)
    return dest
  }
  const url = `https://media.githubusercontent.com/media/pubg/api-assets/master/Assets/Maps/${filename}`
  console.log(`[${slug}] Downloading ${url} ...`)
  const res = await fetch(url)
  if (!res.ok || !res.body) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`)
  }
  const tmp = `${dest}.part`
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp))
  fs.renameSync(tmp, dest)
  console.log(`[${slug}] Downloaded ${(fs.statSync(dest).size / 1e6).toFixed(1)} MB`)
  return dest
}

async function runPool(items, concurrency, worker) {
  let idx = 0
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = items[idx++]
      await worker(current)
    }
  })
  await Promise.all(runners)
}

async function processMap(slug) {
  const filename = MAP_SOURCES[slug]
  if (!filename) throw new Error(`Unknown map slug: ${slug}`)
  const start = Date.now()
  const rawPath = await downloadIfNeeded(slug, filename)

  // Ensure crisp square 8192x8192 base buffer in memory (once per map)
  const meta = await sharp(rawPath, { limitInputPixels: false }).metadata()
  console.log(`[${slug}] Source dims: ${meta.width}x${meta.height}`)

  let totalUploaded = 0
  for (let z = 0; z <= MAX_ZOOM; z++) {
    const grid = 1 << z // 1, 2, 4, 8, 16, 32
    const fullSize = grid * TILE_SIZE // 256 .. 8192
    const zStart = Date.now()

    // Resize once per zoom level into a raw uncompressed buffer for ultra-fast slicing
    const levelPng =
      meta.width === fullSize && meta.height === fullSize
        ? await sharp(rawPath, { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true })
        : await sharp(rawPath, { limitInputPixels: false })
            .resize(fullSize, fullSize, { fit: 'cover', kernel: 'lanczos3' })
            .raw()
            .toBuffer({ resolveWithObject: true })

    const { data, info } = levelPng
    const tasks = []
    for (let x = 0; x < grid; x++) {
      for (let y = 0; y < grid; y++) {
        tasks.push({ x, y })
      }
    }

    await runPool(tasks, CONCURRENCY, async ({ x, y }) => {
      const tileBuf = await sharp(data, {
        raw: { width: info.width, height: info.height, channels: info.channels },
      })
        .extract({ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE })
        .webp({ quality: z === MAX_ZOOM ? 80 : 84, effort: 3 })
        .toBuffer()

      const key = `maps/${slug}/${z}/${x}/${y}.webp`
      await s3.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: key,
          Body: tileBuf,
          ContentType: 'image/webp',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      )
    })

    totalUploaded += tasks.length
    console.log(`[${slug}] z=${z} (${grid}x${grid} = ${tasks.length} tiles) uploaded in ${((Date.now() - zStart) / 1000).toFixed(1)}s`)
  }

  // Delete raw cached PNG after successful upload so disk stays clean
  if (fs.existsSync(rawPath)) fs.unlinkSync(rawPath)
  console.log(`[${slug}] DONE! ${totalUploaded} tiles uploaded in ${((Date.now() - start) / 1000).toFixed(1)}s -> https://cdn.esportstalks.com/maps/${slug}/{z}/{x}/{y}.webp`)
}

const requested = process.argv.slice(2).map((s) => s.toLowerCase().trim()).filter(Boolean)
const maps = requested.length > 0 ? requested : ['erangel', 'miramar', 'rondo', 'taego', 'vikendi', 'sanhok']

console.log(`Building 8K WebP tile pyramids (z=0..${MAX_ZOOM}) for: ${maps.join(', ')}`)
for (const slug of maps) {
  await processMap(slug)
}
try {
  fs.rmSync(CACHE_DIR, { recursive: true, force: true })
} catch {
  /* ignore */
}
console.log('ALL MAPS COMPLETE!')
