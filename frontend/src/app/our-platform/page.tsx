import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { InformationPage } from '@/components/legal/InformationPage'

export const metadata: Metadata = buildPageMetadata({
  title: 'Our Platform',
  description: 'How EsportsTalks organizes esports competitions, teams, players, creators, and game data.',
  path: '/our-platform',
})

export default function OurPlatformPage() {
  return (
    <InformationPage
      content={{
        title: 'Our Platform',
        eyebrow: 'What We Are Building',
        description:
          'Our goal is to make esports easier to follow, understand, and verify: one connected place for competitions, teams, players, rankings, and useful game context.',
        sections: [
          {
            title: 'A connected esports reference',
            paragraphs: [
              'EsportsTalks connects game pages with tournament schedules, match results, brackets, standings, team and player profiles, roster history, rankings, news, and game guides. The aim is to make the context around a result as useful as the result itself.',
              'Coverage and available fields vary by game and event. A profile or match page may be incomplete while reliable sources are unavailable or a record is awaiting review.',
            ],
          },
          {
            title: 'Built around reliable records',
            paragraphs: [
              'We prioritize clear source trails, consistent definitions, and reviewable corrections. Community suggestions can help identify missing or outdated records; submissions are not automatically treated as verified facts.',
            ],
          },
          {
            title: 'Responsible game-data integrations',
            paragraphs: [
              'We are pursuing official API access and data partnerships across games. A publisher or platform integration is used only when access is approved and its rules permit the intended collection, storage, display, and attribution. This page does not claim that a particular API integration is already active.',
              'We do not treat every live channel as an esports creator. YouTube creator coverage is focused on gaming and IRL streamers; Twitch and Kick entries are also curated as streamer profiles rather than being added solely because a channel is live.',
            ],
          },
          {
            title: 'Who it is for',
            paragraphs: [
              'Fans can follow scenes and events, players can understand their competitive records, analysts can inspect structured match information where available, and organizers or publishers can discuss accurate, compliant ways to represent their competitions.',
            ],
          },
        ],
        action: { label: 'Read our data methodology', href: '/data-methodology' },
      }}
    />
  )
}
