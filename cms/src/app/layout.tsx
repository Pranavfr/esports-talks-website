import type { Metadata } from 'next'
import { Outfit, Inter, JetBrains_Mono } from 'next/font/google'
import { getCmsActor } from '@/lib/auth'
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
}

export default async function CmsRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const actor = await getCmsActor()

  return (
    <html
      lang="en"
      className={`${outfit.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F5F3FA] font-sans text-[14px] text-[#1A1233] antialiased">
        <CmsLayoutFrame
          actor={actor ? { email: actor.email, role: actor.role } : null}
        >
          {children}
        </CmsLayoutFrame>
      </body>
    </html>
  )
}
