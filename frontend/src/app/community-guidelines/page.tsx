import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { InformationPage } from '@/components/legal/InformationPage'

export const metadata: Metadata = buildPageMetadata({
  title: 'Community Guidelines',
  description: 'Standards for respectful participation, evidence-based esports submissions, and responsible community contributions.',
  path: '/community-guidelines',
})

export default function CommunityGuidelinesPage() {
  return (
    <InformationPage
      content={{
        title: 'Community Guidelines',
        eyebrow: 'Help Keep EsportsTalks Useful',
        description:
          'Our community works best when competitive records are accurate, discussions are respectful, and every contributor can explain where information came from.',
        sections: [
          {
            title: 'Submit evidence, not guesses',
            paragraphs: [
              'Use official match pages, organizer announcements, team or player statements, and other credible sources. Add direct links and enough context for an editor to verify the event, date, game, and people involved. Clearly distinguish confirmed facts from rumors or predictions.',
            ],
          },
          {
            title: 'Respect people and their privacy',
            paragraphs: [
              'Do not post threats, harassment, hate speech, doxxing, private contact details, account credentials, or personal information that is not necessary to document a public esports record. Critique performances and public information without targeting people abusively.',
            ],
          },
          {
            title: 'Keep contributions independent and relevant',
            paragraphs: [
              'Do not impersonate a player, team, organizer, publisher, or EsportsTalks editor. Disclose conflicts of interest, avoid promotional spam, and do not use submissions to manipulate rankings or promote unsupported claims.',
            ],
          },
          {
            title: 'Respect source and platform rules',
            paragraphs: [
              'Do not bypass access controls, scrape EsportsTalks, or submit material that you do not have permission to share. Publisher and platform API terms apply to any approved integration; community participation does not grant API access or permission to republish third-party material.',
            ],
          },
          {
            title: 'Moderation and appeals',
            paragraphs: [
              'We may edit, hold, reject, or remove submissions that are unsupported, abusive, misleading, unsafe, or outside our scope. If a submission is rejected or a public record appears wrong, contact us with the tracking code or page URL and supporting evidence.',
            ],
          },
        ],
        action: { label: 'Submit a supported correction', href: '/submit' },
      }}
    />
  )
}
