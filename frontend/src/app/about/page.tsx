import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { AboutUsView } from '@/components/legal/AboutUsView'

export const metadata: Metadata = buildPageMetadata({
  title: 'About Us',
  description: 'Learn about EsportsTalks — the esports intelligence hub for tournaments, organizations, players, rankings, and news.',
  path: '/about',
})

export default function AboutPage() {
  return <AboutUsView />
}
