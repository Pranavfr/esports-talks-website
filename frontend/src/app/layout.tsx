import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Inter } from 'next/font/google'
import './globals.css'
import { cachedShellData } from '@/lib/cache'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { CommandPalette } from '@/components/layout/CommandPalette'

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'EsportsTalks — Esports, explained simply',
    template: '%s | EsportsTalks',
  },
  description:
    'Tournaments, live scores, player profiles, team rankings, and plain-language esports guides.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.esportstalks.in'
  ),
  openGraph: {
    title: 'EsportsTalks — Esports, explained simply',
    description:
      'Tournaments, live scores, player profiles, team rankings, and plain-language esports guides.',
    images: ['/logo.png'],
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const shell = await cachedShellData()

  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col bg-[#F6F3FC] text-[#1E1633]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#2A1556] focus:shadow"
        >
          Skip to main content
        </a>
        <SiteHeader
          settings={shell.settings}
          navItems={shell.navItems}
          gameSlugs={shell.games.map((game) => game.slug)}
        />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter
          settings={shell.settings}
          navItems={shell.navItems}
          games={shell.games}
        />
        <CommandPalette />
      </body>
    </html>
  )
}
