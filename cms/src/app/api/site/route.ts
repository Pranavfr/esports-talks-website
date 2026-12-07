import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import {
  getDb,
  isDatabaseConfigured,
  siteSettings,
  homeSections,
  triggerFrontendRevalidate,
} from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const session = await getCmsSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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
    heroHeadline: string
    heroSubheadline: string
    heroBannerUrl?: string
    defaultRegion: string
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
      heroHeadline: body.heroHeadline,
      heroSubheadline: body.heroSubheadline,
      heroBannerUrl: body.heroBannerUrl || null,
      defaultRegion: body.defaultRegion,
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
        heroHeadline: body.heroHeadline,
        heroSubheadline: body.heroSubheadline,
        heroBannerUrl: body.heroBannerUrl || null,
        defaultRegion: body.defaultRegion,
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
