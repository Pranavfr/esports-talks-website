import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'EsportsTalks CMS — Admin Portal',
  description: 'Content Management System for EsportsTalks v2.0',
}

export default function CmsRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07040E] text-white antialiased">
        {children}
      </body>
    </html>
  )
}
