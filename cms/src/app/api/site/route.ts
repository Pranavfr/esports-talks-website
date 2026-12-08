import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  getDb,
  isDatabaseConfigured,
  siteSettings,
  homeSections,
  triggerFrontendRevalidate,
  assertPermission,
  type SocialLinkConfig,
} from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const actor = await getCmsActor()
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    assertPermission(actor, 'manage_site')
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Forbidden' },
      { status: 403 }
    )
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Connect DATABASE_URL in .env to save CMS changes.' },
      { status: 400 }
    )
  }

  const body = (await request.json()) as {
    siteName: string
    tagline: string
    announcementText: string
    announcementUrl: string
    announcementActive: boolean
    logoUrl?: string | null
    heroHeadline: string
    heroSubheadline: string
    heroBannerUrl?: string | null
    defaultRegion: string
    primaryColor?: string
    socials?: SocialLinkConfig[]
    sections?: { id: string; title: string; isEnabled: boolean; sortOrder: number }[]
  }

  const db = getDb()
  await db
    .insert(siteSettings)
    .values({
      id: 'default',
      siteName: body.siteName,
      tagline: body.tagline,
      announcementText: body.announcementText,
      announcementUrl: body.announcementUrl,
      announcementActive: body.announcementActive,
      logoUrl: body.logoUrl || '/esportstalks-mark.jpg',
      heroHeadline: body.heroHeadline,
      heroSubheadline: body.heroSubheadline,
      heroBannerUrl: body.heroBannerUrl || null,
      defaultRegion: body.defaultRegion,
      primaryColor: body.primaryColor || '#7C3AED',
      socials: Array.isArray(body.socials) ? body.socials : [],
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        siteName: body.siteName,
        tagline: body.tagline,
        announcementText: body.announcementText,
        announcementUrl: body.announcementUrl,
        announcementActive: body.announcementActive,
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl || '/esportstalks-mark.jpg' } : {}),
        heroHeadline: body.heroHeadline,
        heroSubheadline: body.heroSubheadline,
        heroBannerUrl: body.heroBannerUrl || null,
        defaultRegion: body.defaultRegion,
        ...(body.primaryColor ? { primaryColor: body.primaryColor } : {}),
        ...(Array.isArray(body.socials) ? { socials: body.socials } : {}),
        updatedAt: new Date(),
      },
    })

  if (Array.isArray(body.sections)) {
    for (const sec of body.sections) {
      await db
        .update(homeSections)
        .set({
          title: sec.title,
          isEnabled: sec.isEnabled,
          sortOrder: sec.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(homeSections.id, sec.id))
    }
  }

  const reval = await triggerFrontendRevalidate(['/'])
  return NextResponse.json({ ok: true, revalidated: reval })
}
