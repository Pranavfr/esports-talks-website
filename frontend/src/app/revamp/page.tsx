import type { Metadata } from 'next'
import { RevampScreen } from '@/components/revamp-screen'

export const metadata: Metadata = {
  title: 'EsportsTalks — Major Revamp Coming Soon',
  description:
    'India’s esports future deserves a home. EsportsTalks is undergoing a full revamp — pitch to join our editorial team while we build what’s next.',
}

export default function RevampLandingPage() {
  return <RevampScreen />
}
