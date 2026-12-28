import crypto from 'node:crypto'

const SCRYPT_KEYLEN = 64
const MAX_PASSWORD_LENGTH = 128

/**
 * Hash a CMS admin password with a random 16-byte salt using Node's scrypt.
 * Stored format: scrypt$<hexSalt>$<hexDerivedKey>
 */
export function hashAdminPassword(password: string): string {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Password must be at most ${MAX_PASSWORD_LENGTH} characters`)
  }
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex')
  return `scrypt$${salt}$${derived}`
}

/**
 * Constant-time verification of a plaintext password against a stored scrypt hash.
 */
export function verifyAdminPasswordHash(
  password: string,
  storedHash: string | null | undefined
): boolean {
  if (!password || password.length > MAX_PASSWORD_LENGTH) return false
  if (!storedHash || !storedHash.startsWith('scrypt$')) return false
  const parts = storedHash.split('$')
  if (parts.length !== 3) return false
  const [, salt, expectedHex] = parts
  if (!salt || !expectedHex) return false

  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN)
    const expected = Buffer.from(expectedHex, 'hex')
    if (derived.length !== expected.length) return false
    return crypto.timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}
