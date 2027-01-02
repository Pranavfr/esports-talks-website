import type { Metadata } from 'next'
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { cachedShellData } from '@/lib/cache'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { SplashLoader } from '@/components/layout/SplashLoader'
import { FirebaseAnalytics } from '@/components/analytics/FirebaseAnalytics'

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
  weight: ['500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'EsportsTalks — Esports, explained simply',
    template: '%s | EsportsTalks',
  },
  description:
    'Tournaments, live scores, player profiles, team rankings, and plain-language esports guides.',
  referrer: 'no-referrer',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.esportstalks.com'
  ),
  openGraph: {
    title: 'EsportsTalks — Esports, explained simply',
    description:
      'Tournaments, live scores, player profiles, team rankings, and plain-language esports guides.',
    siteName: 'EsportsTalks',
    type: 'website',
    url: '/',
    images: [
      {
        url: '/hero-banner.webp',
        width: 1344,
        height: 756,
        alt: 'EsportsTalks — Esports, explained simply',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EsportsTalks — Esports, explained simply',
    description:
      'Tournaments, live scores, player profiles, team rankings, and plain-language esports guides.',
    images: ['/hero-banner.webp'],
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const shell = await cachedShellData()

  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      style={{ backgroundColor: '#07060B', color: '#FFFFFF' }}
      suppressHydrationWarning
    >
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: `html,body{background:#07060B;color:#fff;margin:0;padding:0;}@layer base{img{max-width:100%;}}`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('et_splash_seen_v3')==='1'){document.documentElement.dataset.etSplash='done';}}catch(e){}`,
          }}
        />
      </head>
      <body
        className="flex min-h-screen flex-col text-white"
        style={{ backgroundColor: '#07060B', color: '#FFFFFF' }}
        suppressHydrationWarning
      >
        <SplashLoader />
        <FirebaseAnalytics />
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
