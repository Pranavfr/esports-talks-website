import crypto from 'node:crypto'

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(buf: Buffer): string {
  let bits = 0
  let value = 0
  let output = ''
  for (let i = 0; i < buf.length; i += 1) {
    value = (value << 8) | buf[i]!
    bits += 8
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  }
  return output
}

export function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]!)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20))
}

const DEFAULT_ISSUER_LOGO = 'https://esportstalks.com/logo.png'

export function buildOtpAuthUri(
  secret: string,
  email: string,
  issuer = 'EsportsTalks',
  imageUrl = DEFAULT_ISSUER_LOGO
): string {
  const label = encodeURIComponent(`${issuer}:${email}`)
  const imageParam = imageUrl ? `&image=${encodeURIComponent(imageUrl)}` : ''
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30${imageParam}`
}

export function generateTotpCode(secret: string, timeStepOffset = 0): string {
  const key = base32Decode(secret)
  const counter = Math.floor(Date.now() / 1000 / 30) + timeStepOffset
  const buf = Buffer.alloc(8)
  buf.writeBigInt64BE(BigInt(counter))
  const hmac = crypto.createHmac('sha1', key).update(buf).digest()
  const offset = hmac[hmac.length - 1]! & 0x0f
  const code =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff)
  return String(code % 1_000_000).padStart(6, '0')
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const clean = code.replace(/\s+/g, '')
  if (!/^\d{6}$/.test(clean)) return false
  for (const offset of [-1, 0, 1]) {
    const expected = generateTotpCode(secret, offset)
    const a = Buffer.from(clean)
    const b = Buffer.from(expected)
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true
  }
  return false
}

export function generateBackupCodes(count = 8): { plain: string[]; hashed: string[] } {
  const plain: string[] = []
  const hashed: string[] = []
  for (let i = 0; i < count; i += 1) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase()
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4)}`
    plain.push(formatted)
    hashed.push(hashBackupCode(formatted))
  }
  return { plain, hashed }
}

export function hashBackupCode(code: string): string {
  return crypto
    .createHash('sha256')
    .update(code.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''))
    .digest('hex')
}
