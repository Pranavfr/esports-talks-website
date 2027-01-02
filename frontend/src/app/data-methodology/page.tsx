import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { InformationPage } from '@/components/legal/InformationPage'

export const metadata: Metadata = buildPageMetadata({
  title: 'Data Methodology',
  description: 'How EsportsTalks sources, reviews, updates, and corrects esports records across games.',
  path: '/data-methodology',
})

export default function DataMethodologyPage() {
  return (
    <InformationPage
      content={{
        title: 'Data Methodology',
        eyebrow: 'Sources, Verification & Updates',
        description:
          'Esports data differs by game, competition, and source. We aim to publish traceable records, preserve context, and make uncertainty visible instead of implying every field has the same coverage.',
        sections: [
          {
            title: 'Sources we prioritize',
            paragraphs: [
              'For each record, we seek the most direct and reliable source available. Source availability differs by title, and an API connection is not assumed just because a game has an API program.',
            ],
            bullets: [
              'Publisher, game, or platform APIs only after access is approved and the applicable terms allow our use.',
              'Official tournament organizers, competition broadcasts, and published match or standings pages.',
              'Official team, player, and creator announcements for identity, roster, and profile changes.',
              'Licensed data providers and contributor submissions supported by a source link or other reviewable evidence.',
            ],
          },
          {
            title: 'Review and corrections',
            paragraphs: [
              'Records may be entered or updated by the editorial team, authorized integrations, or community contributors. Submissions that require approval remain in a review queue until an editor decides them. If sources conflict or a field cannot be verified, we may leave it blank, label the limitation, or request more evidence.',
              'To request a correction, include the page or entity, the exact field, the proposed value, and a source that supports the change. Use the Submit Data workflow for public record corrections.',
            ],
          },
          {
            title: 'Game-specific definitions',
            paragraphs: [
              'A kill, assist, map score, placement, event appearance, or ranking point can mean different things in different games. We retain game and event context and do not claim that raw numbers across separate titles are directly comparable.',
              'Ranking methodology can vary by board and game. Where a board has a published scoring explanation, use that explanation alongside the displayed snapshot and date; do not assume one universal formula applies to every ranking.',
            ],
          },
          {
            title: 'Update timing and limitations',
            paragraphs: [
              'There is no single automatic sync interval for every game or field. Update timing depends on the source, approved integration, event schedule, and editorial review. Live data may be delayed, incomplete, or corrected after an event.',
              'We do not guarantee real-time coverage, complete historical records, or error-free data. Check the linked source and event context when making time-sensitive decisions.',
            ],
          },
        ],
        action: { label: 'Request a data correction', href: '/data-requests' },
      }}
    />
  )
}
