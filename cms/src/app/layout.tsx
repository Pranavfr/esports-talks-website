import type { Metadata } from 'next'
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from 'next/font/google'
import { eq } from 'drizzle-orm'
import { adminUsers, getDb, isDatabaseConfigured } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import {
  getEffectivePermissions,
  requiresApprovalQueue,
} from '@esportstalks/backend/rbac'
import { CmsLayoutFrame } from '@/components/cms-layout-frame'
import './globals.css'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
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
      className={`${bricolage.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      style={{ backgroundColor: '#08070D', color: '#F4F1FA' }}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[#08070D] text-[14px] text-[#F4F1FA] antialiased"
        style={{ backgroundColor: '#08070D', color: '#F4F1FA' }}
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
