import type { Metadata } from 'next'
import { ContactPartnershipsView } from '@/components/legal/ContactPartnershipsView'

export const metadata: Metadata = {
  title: 'Contact, Sponsorships & Partnerships',
  description:
    'Partner with EsportsTalks for tournament sponsorships, brand engagement, editorial press, or community data submissions.',
}

export default function ContactPage() {
  return <ContactPartnershipsView />
}
