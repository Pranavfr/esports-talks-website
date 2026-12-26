import type { Metadata } from 'next'
import { PrivacyPolicyView } from '@/components/legal/PrivacyPolicyView'

export const metadata: Metadata = {
  title: 'Privacy Policy & Data Rules',
  description:
    'EsportsTalks privacy policy, strict no-API notice, and anti-scraping data protection rules.',
}

export default function PrivacyPage() {
  return <PrivacyPolicyView />
}
