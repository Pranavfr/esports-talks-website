import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { InformationPage } from '@/components/legal/InformationPage'

export const metadata: Metadata = buildPageMetadata({
  title: 'Third-Party Disclaimer',
  description: 'EsportsTalks independence, trademark, data-source, and third-party API disclaimer.',
  path: '/third-party-disclaimer',
})

export default function ThirdPartyDisclaimerPage() {
  return (
    <InformationPage
      content={{
        title: 'Third-Party Disclaimer',
        eyebrow: 'Independence & Attribution',
        description:
          'EsportsTalks is an independent esports information platform. This notice explains how to understand references to games, publishers, teams, events, platforms, and external data sources.',
        sections: [
          {
            title: 'No implied affiliation or endorsement',
            paragraphs: [
              'Unless a page or agreement expressly says otherwise, EsportsTalks is not affiliated with, sponsored by, or endorsed by game publishers, platform operators, tournament organizers, teams, leagues, players, or creators mentioned on the site.',
              'Game titles, names, logos, marks, and other third-party materials belong to their respective owners. Their appearance is for identification and informational context and does not transfer ownership to EsportsTalks.',
            ],
          },
          {
            title: 'Sources and accuracy',
            paragraphs: [
              'Records may be compiled from official announcements, competition sources, approved data integrations, licensed providers, and reviewed community submissions. Sources and coverage vary by game and event. A record is not an official publisher statement unless it is clearly identified as one.',
              'We aim to correct errors, but match data, schedules, rankings, rosters, and statistics can be delayed, incomplete, or revised. Confirm time-sensitive information with the relevant organizer or rights holder.',
            ],
          },
          {
            title: 'APIs, data providers, and links',
            paragraphs: [
              'Any publisher or platform API integration is subject to that provider’s access approval, terms, attribution rules, and technical limits. We do not imply that an API partnership exists unless it has been confirmed, and we do not claim rights over third-party services or their data.',
              'Links to external websites are provided for convenience. EsportsTalks does not control and is not responsible for their content, availability, or privacy practices.',
            ],
          },
          {
            title: 'Corrections and rights concerns',
            paragraphs: [
              'If you represent a rights holder or believe a record, attribution, or asset needs review, send the page URL, the specific material, your relationship to it, and supporting details through our contact channel.',
            ],
          },
        ],
        action: { label: 'Contact EsportsTalks', href: '/contact' },
      }}
    />
  )
}
