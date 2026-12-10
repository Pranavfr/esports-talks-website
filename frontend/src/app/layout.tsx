import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import { getPublicShellData } from '@esportstalks/backend'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import './globals.css'

export const revalidate = 60

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
})

export async function generateMetadata(): Promise<Metadata> {
  if (process.env.REVAMP_ONLY_MODE === 'true') {
    return {
      title: 'EsportsTalks — Major Revamp Coming Soon',
      description:
        'India’s esports future deserves a home. Pitch to become an EsportsTalks editorial contributor.',
    }
  }
  const { settings } = await getPublicShellData()
  return {
    title: `${settings.siteName} — Esports News, Live Points Tables & Rankings`,
    description: settings.heroSubheadline,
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
          className={`${inter.variable} ${spaceGrotesk.variable} min-h-screen bg-[#06030D] font-sans text-white antialiased`}
          suppressHydrationWarning
        >
          {children}
        </body>
      </html>
    )
  }

  const shell = await getPublicShellData()

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} min-h-screen bg-[#06030D] font-sans text-white antialiased`}
        suppressHydrationWarning
      >
        <div className="flex min-h-screen flex-col">
          <SiteHeader shell={shell} />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
          <SiteFooter shell={shell} />
        </div>
      </body>
    </html>
  )
}
