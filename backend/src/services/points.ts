import type { BrScoringRules } from '../db/schema/tournaments.js'

export interface BrMatchEntryInput {
  teamId: string
  teamName: string
  teamTag: string
  teamLogoUrl?: string | null
  placement: number
  elims: number
}

export interface BrStandingRow {
  rank: number
  teamId: string
  teamName: string
  teamTag: string
  teamLogoUrl?: string | null
  matchesPlayed: number
  wwcd: number
  placementPoints: number
  elimPoints: number
  totalPoints: number
}

export const DEFAULT_BR_SCORING_RULES: BrScoringRules = {
  elimPoints: 1,
  placementPoints: {
    '1': 10,
    '2': 6,
    '3': 5,
    '4': 4,
    '5': 3,
    '6': 2,
    '7': 1,
    '8': 1,
  },
}

export function scoreBrEntry(
  placement: number,
  elims: number,
  rules: BrScoringRules = DEFAULT_BR_SCORING_RULES
) {
  const placePts = rules.placementPoints[String(placement)] ?? 0
  const elimPts = Math.max(0, elims) * rules.elimPoints
  return {
    placementPoints: placePts,
    elimPoints: elimPts,
    totalPoints: placePts + elimPts,
    isWwcd: placement === 1,
  }
}

/**
 * Aggregates match entries into an official Battle Royale leaderboard
 * sorted by Total Points -> WWCD -> Placement Points -> Elims.
 */
export function computeBrStandings(
  entries: BrMatchEntryInput[],
  rules: BrScoringRules = DEFAULT_BR_SCORING_RULES
): BrStandingRow[] {
  const map = new Map<string, Omit<BrStandingRow, 'rank'>>()

  for (const entry of entries) {
    const scored = scoreBrEntry(entry.placement, entry.elims, rules)
    const existing = map.get(entry.teamId)
    if (!existing) {
      map.set(entry.teamId, {
        teamId: entry.teamId,
        teamName: entry.teamName,
        teamTag: entry.teamTag,
        teamLogoUrl: entry.teamLogoUrl ?? null,
        matchesPlayed: 1,
        wwcd: scored.isWwcd ? 1 : 0,
        placementPoints: scored.placementPoints,
        elimPoints: scored.elimPoints,
        totalPoints: scored.totalPoints,
      })
    } else {
      existing.matchesPlayed += 1
      existing.wwcd += scored.isWwcd ? 1 : 0
      existing.placementPoints += scored.placementPoints
      existing.elimPoints += scored.elimPoints
      existing.totalPoints += scored.totalPoints
    }
  }

  const sorted = Array.from(map.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
    if (b.wwcd !== a.wwcd) return b.wwcd - a.wwcd
    if (b.placementPoints !== a.placementPoints)
      return b.placementPoints - a.placementPoints
    return b.elimPoints - a.elimPoints
  })

  return sorted.map((row, index) => ({
    ...row,
    rank: index + 1,
  }))
}
