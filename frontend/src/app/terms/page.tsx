import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { InformationPage } from '@/components/legal/InformationPage'

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service',
  description: 'Terms for accessing EsportsTalks, using its public information, and submitting community contributions.',
  path: '/terms',
})

export default function TermsPage() {
  return (
    <InformationPage
      content={{
        title: 'Terms of Service',
        eyebrow: 'Using EsportsTalks',
        description:
          'These terms describe the basic rules for using EsportsTalks. By using the site, you agree to use it lawfully and respect the rights and rules that apply to its content and sources.',
        sections: [
          {
            title: 'Informational service',
            paragraphs: [
              'EsportsTalks provides esports information, editorial material, community features, and tools for following competitions. Coverage can be incomplete or change as sources are updated. The site is not a substitute for official tournament rules, publisher announcements, or professional advice.',
            ],
          },
          {
            title: 'Responsible access and reuse',
            paragraphs: [
              'You may browse the site and share links to public pages. Do not interfere with the service, bypass access controls, scrape or harvest data in bulk, or copy, mirror, redistribute, or commercially reuse site content without written permission from the relevant rights holder.',
              'Use of a publisher or platform API is governed by that provider’s terms and requires any approval or credentials the provider requires. These terms do not grant API access to EsportsTalks or to third-party services.',
            ],
          },
          {
            title: 'Community submissions',
            paragraphs: [
              'When submitting a correction or contribution, provide accurate information, a source where possible, and only material you are authorized to share. Do not submit confidential or sensitive personal information. We may review, edit, publish, hold, or decline submissions and may credit contributors where appropriate.',
            ],
          },
          {
            title: 'Third-party services and availability',
            paragraphs: [
              'The site may link to third-party services and may depend on external hosting, data, or media providers. We do not control those services or guarantee their availability, accuracy, or policies. We may update, suspend, or remove site features as the service evolves.',
            ],
          },
          {
            title: 'Related policies',
            paragraphs: [
              'The Privacy Policy explains how personal information and technical data are handled. Prediction features, if available, have their own rules and notices; read the Predictions Rules before using them.',
            ],
          },
        ],
        action: { label: 'Read the third-party disclaimer', href: '/third-party-disclaimer' },
      }}
    />
  )
}
