import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
})

export const metadata: Metadata = {
  title: 'EsportsTalks — Major Revamp Coming Soon',
  description:
    "India's esports future deserves a home. We're building it. EsportsTalks is undergoing a full revamp.",
  openGraph: {
    title: 'EsportsTalks — Major Revamp Coming Soon',
    description:
      "India's esports future deserves a home. We're building it.",
    url: 'https://www.esportstalks.in',
    siteName: 'EsportsTalks',
    images: [
      {
        url: 'https://www.esportstalks.in/esportstalks-mark.jpg',
        width: 1200,
        height: 1200,
        type: 'image/jpeg',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EsportsTalks — Major Revamp Coming Soon',
    description:
      "India's esports future deserves a home. We're building it.",
    images: ['https://www.esportstalks.in/esportstalks-mark.jpg'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans bg-[#06030D] text-white antialiased`}
      >
        {children}
      </body>
    </html>
  )
}
