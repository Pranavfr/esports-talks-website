import type { Metadata } from 'next'
import { RevampScreen } from '@/components/revamp-screen'

export const metadata: Metadata = {
  title: 'EsportsTalks — Major Revamp Coming Soon',
  description:
    'India’s esports future deserves a home. Become an EsportsTalks contributor and help build what’s next.',
}

export default function RevampLandingPage() {
  return <RevampScreen />
}
