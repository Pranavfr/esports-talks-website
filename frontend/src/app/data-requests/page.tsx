import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { InformationPage } from '@/components/legal/InformationPage'

export const metadata: Metadata = buildPageMetadata({
  title: 'Data Requests',
  description: 'Request an esports record correction, publisher API integration, data partnership, or privacy review from EsportsTalks.',
  path: '/data-requests',
})

export default function DataRequestsPage() {
  return (
    <InformationPage
      content={{
        title: 'Data Requests',
        eyebrow: 'Corrections, Access & Partnerships',
        description:
          'Tell us what data you need and why. The right route depends on whether you are correcting a public record, asking about an official integration, or raising a privacy concern.',
        sections: [
          {
            title: 'Correct or add a public record',
            paragraphs: [
              'Use Submit Data to report a missing player, team, organization, tournament, roster move, or other supported record. Include the page URL, the field that needs attention, the proposed correction, and the strongest source you can provide.',
              'Submissions are reviewed and may be declined or edited when evidence is incomplete, sources conflict, or the request is outside our coverage.',
            ],
            bullets: [
              'Submit public esports-record corrections through the Submit Data form.',
              'For privacy, removal, or account-related requests, contact us with the relevant page and a way to verify your request.',
            ],
          },
          {
            title: 'Publisher APIs and official data access',
            paragraphs: [
              'Publishers, tournament organizers, and authorized data providers can contact us to discuss API access, permitted use, attribution, rate limits, retention, and display requirements. We will not claim or use access that has not been granted.',
              'Please identify the game or competition, the official program or documentation, the fields requested, the intended product use, expected request volume, and the organization or team making the request. Do not send API keys, passwords, or other secrets through a public submission.',
            ],
          },
          {
            title: 'What happens next',
            paragraphs: [
              'We review requests for scope, source quality, and applicable terms. Sending a request does not guarantee coverage, API access, a particular response time, or publication. If the request is an urgent correction for an active event, include that context.',
            ],
          },
        ],
        action: {
          label: 'Discuss an API or data partnership',
          href: '/contact#partnerships',
        },
        secondaryAction: { label: 'Submit a record correction', href: '/submit' },
      }}
    />
  )
}
