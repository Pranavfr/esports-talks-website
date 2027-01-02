import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { ContactPartnershipsView } from '@/components/legal/ContactPartnershipsView'

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact, Sponsorships & Partnerships',
  description: 'Partner with EsportsTalks for tournament sponsorships, brand engagement, editorial press, or community data submissions.',
  path: '/contact',
})

export default function ContactPage() {
  return <ContactPartnershipsView />
}
