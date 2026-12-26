import type { Metadata } from 'next'
import { AboutUsView } from '@/components/legal/AboutUsView'

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about EsportsTalks — the esports intelligence hub for tournaments, organizations, players, rankings, and news.',
}

export default function AboutPage() {
  return <AboutUsView />
}
