import type { Metadata } from 'next'
import { RulesPageClient } from '@/components/predictions/RulesPageClient'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'Predictions Rules, Free-to-Play Notice & Claim Terms',
  description:
    'Official rules, eligibility, free-to-play statement, anti-cheat guidelines, and reward claim terms for EsportsTalks Predictions.',
}

export default async function PredictionsRulesPage() {
  return <RulesPageClient />
}
