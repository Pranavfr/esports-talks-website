import type { Metadata } from 'next'
import { Outfit, Inter, JetBrains_Mono } from 'next/font/google'
import { eq } from 'drizzle-orm'
import { adminUsers, getDb, isDatabaseConfigured } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import {
  getEffectivePermissions,
  requiresApprovalQueue,
} from '@esportstalks/backend/rbac'
import { CmsLayoutFrame } from '@/components/cms-layout-frame'
import './globals.css'

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-outfit',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'Esports Talks! CMS — Editorial & Podcast Studio',
  description: 'Content Management System for Esports Talks!',
  referrer: 'no-referrer',
}

export default async function CmsRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const actor = await getCmsActor()
  let mustSetup2fa = false
  if (actor && actor.role === 'super_admin' && isDatabaseConfigured()) {
    try {
      const db = getDb()
      const [row] = await db
        .select({ totpEnabled: adminUsers.totpEnabled })
        .from(adminUsers)
        .where(eq(adminUsers.email, actor.email.toLowerCase()))
        .limit(1)
      mustSetup2fa = !Boolean(row?.totpEnabled)
    } catch {
      mustSetup2fa = false
    }
  }
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.FRONTEND_URL ||
    'http://localhost:3000'

  return (
    <html
      lang="en"
      className={`${outfit.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[#090710] text-[14px] text-[#F4F1FA] antialiased"
        suppressHydrationWarning
      >
        <CmsLayoutFrame
          actor={
            actor
              ? {
                  email: actor.email,
                  role: actor.role,
                  permissions: getEffectivePermissions(actor),
                  requireApproval: requiresApprovalQueue(actor),
                  mustSetup2fa,
                }
              : null
          }
          siteUrl={siteUrl}
        >
          {children}
        </CmsLayoutFrame>
      </body>
    </html>
  )
}
