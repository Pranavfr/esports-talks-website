import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import { getCachedShellData } from '@/lib/shell-cache'
import { AnnouncementBar } from '@/components/announcement-bar'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import './globals.css'

export const revalidate = 60

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-inter',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-space-grotesk',
})

export async function generateMetadata(): Promise<Metadata> {
  if (process.env.REVAMP_ONLY_MODE === 'true') {
    return {
      title: 'EsportsTalks — Major Revamp Coming Soon',
      description:
        'India’s esports future deserves a home. Become an EsportsTalks editorial contributor.',
    }
  }
  const { settings } = await getCachedShellData()
  return {
    title: {
      default: `${settings.siteName} — Esports News, Live Points Tables & Wiki`,
      template: `%s | ${settings.siteName}`,
    },
    description:
      settings.heroSubheadline ||
      settings.tagline ||
      'India-first, global-ready esports news, live points tables, power rankings, and wiki.',
    openGraph: settings.heroBannerUrl
      ? {
          images: [{ url: settings.heroBannerUrl }],
        }
      : undefined,
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const isRevampOnly = process.env.REVAMP_ONLY_MODE === 'true'
  if (isRevampOnly) {
    return (
      <html lang="en" className="dark" suppressHydrationWarning>
        <body
          className={`${inter.variable} ${spaceGrotesk.variable} min-h-screen bg-[#0B0E14] font-sans text-[#E8ECF4] antialiased`}
          suppressHydrationWarning
        >
          {children}
        </body>
      </html>
    )
  }

  const shell = await getCachedShellData()

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} min-h-screen bg-[#0B0E14] font-sans text-[#E8ECF4] antialiased`}
        suppressHydrationWarning
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-[#C6F135] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[#0B0E14]"
        >
          Skip to content
        </a>
        <div className="flex min-h-screen flex-col">
          <AnnouncementBar settings={shell.settings} />
          <SiteHeader shell={shell} />
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-8"
          >
            {children}
          </main>
          <SiteFooter shell={shell} />
        </div>
      </body>
    </html>
  )
}
