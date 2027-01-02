import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import { RulesPageClient } from '@/components/predictions/RulesPageClient'

export const dynamic = 'force-static'

export const metadata: Metadata = buildPageMetadata({
  title: 'Predictions Rules, Free-to-Play Notice & Claim Terms',
  description: 'Official rules, eligibility, free-to-play statement, anti-cheat guidelines, and reward claim terms for EsportsTalks Predictions.',
  path: '/predictions/rules',
})

export default async function PredictionsRulesPage() {
  return <RulesPageClient />
}
