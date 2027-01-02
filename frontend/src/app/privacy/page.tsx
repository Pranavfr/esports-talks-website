import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { PrivacyPolicyView } from '@/components/legal/PrivacyPolicyView'

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy & Data Rules',
  description: 'EsportsTalks privacy policy, authorized data integrations, and anti-scraping data protection rules.',
  path: '/privacy',
})

export default function PrivacyPage() {
  return <PrivacyPolicyView />
}
