export type TierBucket = 'S' | 'A' | 'B' | 'C'

export interface HonoursTierInfo {
  bucket: TierBucket
  label: string
  multiplier: number
}

export function resolveTierMultiplier(rawTier?: string | null, nameHint?: string | null): HonoursTierInfo {
  const hay = `${rawTier ?? ''} ${nameHint ?? ''}`.toLowerCase()
  if (
    /\bs[-\s]?tier\b|\bglobal\b|\binternational\b|\bworld\s*cup\b|\bewc\b|\bpmgc\b|\bmajors?\b|\bchampions\b|\bmasters\b|\bti\b|\bworlds\b|\bbgis\b|\bbmps\b/.test(
      hay
    )
  ) {
    return { bucket: 'S', label: 'S-Tier', multiplier: 3.0 }
  }
  if (/\ba[-\s]?tier\b|\bofficial\b|\bpro\s*series\b|\bleague\b|\bregional\b|\bpremier\b/.test(hay)) {
    return { bucket: 'A', label: 'A-Tier', multiplier: 2.0 }
  }
  if (/\bb[-\s]?tier\b|\bshowdown\b|\binvitational\b|\bcup\b/.test(hay)) {
    return { bucket: 'B', label: 'B-Tier', multiplier: 1.0 }
  }
  return { bucket: 'C', label: 'C-Tier', multiplier: 0.5 }
}

export function placementBasePoints(placement: number | null | undefined): number {
  if (!placement || placement <= 0) return 0
  if (placement === 1) return 100 // Titles carry the highest priority
  if (placement === 2) return 45
  if (placement === 3) return 25
  if (placement <= 8) return 10
  return 0
}

export function awardBasePoints(title: string, category?: string | null): number {
  const hay = `${title} ${category ?? ''}`.toLowerCase()
  if (/\bfmvp\b|\bfinals?\s*mvp\b|\bmvp\b|\bplayer of the year\b|\bmost valuable\b/.test(hay)) {
    return 35
  }
  if (/\bbest\b|\btop\s*(fragger|elim|killer|igl|support|assaulter|entry)\b|\bfragger\b|\bsharp\s*shooter\b/.test(hay)) {
    return 20
  }
  return 10
}

export interface ComputedHonoursScore {
  placementScore: number
  awardScore: number
  totalScore: number
  sTierTitles: number
  aTierTitles: number
  bTierTitles: number
  totalTitles: number
  tierCounts: Record<TierBucket, number>
}

export function computeWeightedHonoursScore(
  events: Array<{ teamPlacement: number | null; tournamentTier?: string | null; tournamentName?: string | null }>,
  awards: Array<{ title: string; category?: string | null; tournamentName?: string | null; tournamentTier?: string | null }>
): ComputedHonoursScore {
  let placementScore = 0
  let sTierTitles = 0
  let aTierTitles = 0
  let bTierTitles = 0
  let totalTitles = 0
  const tierCounts: Record<TierBucket, number> = { S: 0, A: 0, B: 0, C: 0 }

  for (const ev of events) {
    const tier = resolveTierMultiplier(ev.tournamentTier, ev.tournamentName)
    const base = placementBasePoints(ev.teamPlacement)
    if (base > 0) {
      placementScore += Math.round(base * tier.multiplier)
      tierCounts[tier.bucket] += 1
    }
    if (ev.teamPlacement === 1) {
      totalTitles += 1
      if (tier.bucket === 'S') sTierTitles += 1
      else if (tier.bucket === 'A') aTierTitles += 1
      else if (tier.bucket === 'B') bTierTitles += 1
    }
  }

  let awardScore = 0
  for (const aw of awards) {
    const tier = resolveTierMultiplier(aw.tournamentTier, aw.tournamentName || aw.title)
    const base = awardBasePoints(aw.title, aw.category)
    awardScore += Math.round(base * tier.multiplier)
  }

  return {
    placementScore,
    awardScore,
    totalScore: placementScore + awardScore,
    sTierTitles,
    aTierTitles,
    bTierTitles,
    totalTitles,
    tierCounts,
  }
}
