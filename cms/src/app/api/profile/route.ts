import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  adminUsers,
  getDb,
  isDatabaseConfigured,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const ALLOWED_SOCIAL_KEYS = [
  'x',
  'instagram',
  'youtube',
  'twitch',
  'kick',
  'discord',
  'website',
] as const

function cleanSafeUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

export async function GET() {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ publicName: null, avatarUrl: null, bio: null, socials: {} })
  }
  const db = getDb()
  const [row] = await db
    .select({
      publicName: adminUsers.publicName,
      avatarUrl: adminUsers.avatarUrl,
      bannerUrl: adminUsers.bannerUrl,
      bio: adminUsers.bio,
      pronouns: adminUsers.pronouns,
      customStatus: adminUsers.customStatus,
      socials: adminUsers.socials,
    })
    .from(adminUsers)
    .where(eq(adminUsers.email, actor.email.toLowerCase()))
    .limit(1)
  return NextResponse.json({
    publicName: row?.publicName ?? null,
    avatarUrl: row?.avatarUrl ?? null,
    bannerUrl: row?.bannerUrl ?? null,
    bio: row?.bio ?? null,
    pronouns: row?.pronouns ?? null,
    customStatus: row?.customStatus ?? null,
    socials: row?.socials ?? {},
  })
}

export async function PATCH(req: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 500 })
  }
  const body = (await req.json().catch(() => ({}))) as {
    publicName?: string | null
    avatarUrl?: string | null
    bannerUrl?: string | null
    bio?: string | null
    pronouns?: string | null
    customStatus?: string | null
    socials?: Record<string, unknown>
  }

  const publicName =
    typeof body.publicName === 'string'
      ? body.publicName.trim().slice(0, 80) || null
      : null
  const avatarUrl = cleanSafeUrl(body.avatarUrl)
  const bannerUrl = cleanSafeUrl(body.bannerUrl)
  const bio =
    typeof body.bio === 'string' ? body.bio.trim().slice(0, 400) || null : null
  const pronouns =
    typeof body.pronouns === 'string' ? body.pronouns.trim().slice(0, 32) || null : null
  const customStatus =
    typeof body.customStatus === 'string' ? body.customStatus.trim().slice(0, 100) || null : null

  const socials: Record<string, string> = {}
  if (body.socials && typeof body.socials === 'object') {
    for (const key of ALLOWED_SOCIAL_KEYS) {
      const val = body.socials[key]
      if (typeof val !== 'string' || !val.trim()) continue
      if (key === 'discord' && !/^https?:\/\//i.test(val.trim())) {
        socials.discord = val.trim().slice(0, 80)
      } else {
        const safe = cleanSafeUrl(val)
        if (safe) socials[key] = safe
      }
    }
  }

  const db = getDb()
  await db
    .update(adminUsers)
    .set({ publicName, avatarUrl, bannerUrl, bio, pronouns, customStatus, socials })
    .where(eq(adminUsers.email, actor.email.toLowerCase()))

  triggerFrontendRevalidate(['/contributors'], ['contributors']).catch(() => {})

  return NextResponse.json({ ok: true, publicName, avatarUrl, bannerUrl, bio, pronouns, customStatus, socials })
}
