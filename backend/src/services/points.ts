import type { BrScoringRules } from '../db/schema/tournaments'

export interface BrMatchEntryInput {
  teamId: string
  teamName: string
  teamTag: string
  teamLogoUrl?: string | null
  placement: number
  elims: number
  bonusPoints?: number
  matchNumber?: number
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
  rawElims?: number
  bonusPoints: number
  totalPoints: number
  lastMatchPoints: number | null
  lastMatchLabel: string | null
  isTopLastMatch?: boolean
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
  rules: BrScoringRules = DEFAULT_BR_SCORING_RULES,
  bonusPoints = 0
) {
  const safeRules =
    rules && typeof rules === 'object' ? rules : DEFAULT_BR_SCORING_RULES
  const placeMap =
    safeRules.placementPoints && typeof safeRules.placementPoints === 'object'
      ? safeRules.placementPoints
      : DEFAULT_BR_SCORING_RULES.placementPoints
  const elimMultiplier =
    typeof safeRules.elimPoints === 'number' &&
    Number.isFinite(safeRules.elimPoints)
      ? safeRules.elimPoints
      : DEFAULT_BR_SCORING_RULES.elimPoints
  const placePts = placeMap[String(placement)] ?? 0
  const elimPts = Math.max(0, elims) * elimMultiplier
  const bonus = Number.isFinite(bonusPoints) ? bonusPoints : 0
  return {
    placementPoints: placePts,
    elimPoints: elimPts,
    bonusPoints: bonus,
    totalPoints: placePts + elimPts + bonus,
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
  const map = new Map<
    string,
    Omit<BrStandingRow, 'rank' | 'lastMatchPoints' | 'lastMatchLabel'>
  >()
  let latestMatchNumber = 0
  for (const entry of entries) {
    if ((entry.matchNumber ?? 0) > latestMatchNumber) {
      latestMatchNumber = entry.matchNumber ?? 0
    }
  }
  const lastMatchMap = new Map<string, number>()

  for (const entry of entries) {
    const scored = scoreBrEntry(
      entry.placement,
      entry.elims,
      rules,
      entry.bonusPoints ?? 0
    )
    if (
      latestMatchNumber > 0 &&
      (entry.matchNumber ?? 0) === latestMatchNumber
    ) {
      lastMatchMap.set(
        entry.teamId,
        (lastMatchMap.get(entry.teamId) ?? 0) + scored.totalPoints
      )
    }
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
        bonusPoints: scored.bonusPoints,
        totalPoints: scored.totalPoints,
      })
    } else {
      existing.matchesPlayed += 1
      existing.wwcd += scored.isWwcd ? 1 : 0
      existing.placementPoints += scored.placementPoints
      existing.elimPoints += scored.elimPoints
      existing.bonusPoints += scored.bonusPoints
      existing.totalPoints += scored.totalPoints
    }
  }

  let maxLastMatch = 0
  for (const val of lastMatchMap.values()) {
    if (val > maxLastMatch) maxLastMatch = val
  }
  const lastLabel = latestMatchNumber > 0 ? `M${latestMatchNumber}` : null

  const sorted = Array.from(map.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints
    if (b.wwcd !== a.wwcd) return b.wwcd - a.wwcd
    if (b.placementPoints !== a.placementPoints)
      return b.placementPoints - a.placementPoints
    return b.elimPoints - a.elimPoints
  })

  return sorted.map((row, index) => {
    const lm = latestMatchNumber > 0 ? (lastMatchMap.get(row.teamId) ?? 0) : null
    return {
      ...row,
      rank: index + 1,
      lastMatchPoints: lm,
      lastMatchLabel: lastLabel,
      isTopLastMatch: Boolean(lm !== null && maxLastMatch > 0 && lm === maxLastMatch),
    }
  })
}
