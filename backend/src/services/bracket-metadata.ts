export const BRACKET_SIDES = [
  'group',
  'swiss',
  'play_in',
  'upper',
  'lower',
  'grand_final',
  'single_elim',
  'third_place',
] as const

export type BracketSide = (typeof BRACKET_SIDES)[number]

export interface BracketMetadataInput {
  title?: string | null
  stageName?: string | null
  stageType?: string | null
  round?: string | null
  bracketRound?: string | null
  bracketSide?: string | null
  roundOrder?: number | null
  slotOrder?: number | null
  matchCode?: string | null
}

export interface BracketMetadata {
  round: string
  roundOrder: number
  bracketSide: BracketSide
  slotOrder?: number
}

function firstNonEmpty(...values: (string | null | undefined)[]): string | undefined {
  return values.find((value) => typeof value === 'string' && value.trim())?.trim()
}

function inferRoundLabel(input: BracketMetadataInput): string {
  const isGeneric = (value: string) => /^(playoffs?|bracket|knockouts?)$/i.test(value)
  const round = firstNonEmpty(input.round)
  const bracketRound = firstNonEmpty(input.bracketRound)
  const explicit =
    [round, bracketRound].find((value) => value && !isGeneric(value)) ??
    round ??
    bracketRound
  const genericRound = explicit ? isGeneric(explicit) : false
  if (explicit && !genericRound) return explicit

  const hints = `${input.matchCode ?? ''} ${input.title ?? ''}`.trim()
  const text = hints.toLowerCase()
  if (/grand[\s-]*final|\bgf\b/.test(text)) return 'Grand Final'
  if (/3rd[\s-]*place|third[\s-]*place/.test(text)) return '3rd Place'

  const lowerCodeRound = text.match(/\blb[-\s]*r(\d+)/)
  if (lowerCodeRound) return `Lower Round ${lowerCodeRound[1]}`
  const upperCodeRound = text.match(/\bub[-\s]*r(\d+)/)
  if (upperCodeRound) return `Upper Round ${upperCodeRound[1]}`
  const lowerRound = text.match(/\blower\b.*?\bround\s*(\d+)|\blr\s*(\d+)\b/)
  if (/lower/.test(text) && /final/.test(text)) return 'Lower Final'
  if (lowerRound) return `Lower Round ${lowerRound[1] ?? lowerRound[2]}`
  if (/upper/.test(text) && /final/.test(text)) return 'Upper Final'
  if (/quarter[\s-]*final|\bqf(?:[\s#-]*\d+)?/.test(text)) {
    return /upper/.test(text) ? 'Upper Quarterfinals' : 'Quarterfinals'
  }
  if (/semi[\s-]*final|\bsf(?:[\s#-]*\d+)?/.test(text)) {
    return /upper/.test(text) ? 'Upper Semifinals' : 'Semifinals'
  }
  const numberedRound = text.match(/\bround\s*of\s*(\d+)/)
  if (numberedRound) return `Round of ${numberedRound[1]}`
  if (/\bfinal\b/.test(text)) return 'Final'
  if (/opening/.test(text)) return 'Opening'
  if (/winner'?s/.test(text)) return "Winner's"
  if (/elimination/.test(text)) return 'Elimination'
  if (/decider/.test(text)) return 'Decider'

  const title = firstNonEmpty(input.title)
  const trimmedTitle = title?.replace(/\s*(?:#\s*\d+|(?:match|game)\s+\d+)\s*$/i, '').trim()
  if (trimmedTitle && !/^match$/i.test(trimmedTitle)) return trimmedTitle
  return explicit || firstNonEmpty(input.stageName) || title || 'Round'
}

function inferBracketSide(input: BracketMetadataInput, round: string): BracketSide {
  const stageType = input.stageType?.trim().toLowerCase()
  if (stageType === 'group_stage' || stageType === 'lobby_points') return 'group'
  if (stageType === 'swiss') return 'swiss'

  const explicit = input.bracketSide?.trim().toLowerCase()
  if (explicit === 'playin') return 'play_in'
  if (explicit === 'decider') return 'group'
  if (BRACKET_SIDES.includes(explicit as BracketSide)) return explicit as BracketSide

  const text = `${round} ${input.stageName ?? ''} ${input.title ?? ''} ${input.matchCode ?? ''}`.toLowerCase()
  if (/grand[\s-]*final|\bgf\b/.test(text)) return 'grand_final'
  if (/3rd[\s-]*place|third[\s-]*place/.test(text)) return 'third_place'
  if (/\blower\b|\blb[-\s]/.test(text)) return 'lower'
  if (/\bupper\b|\bub[-\s]/.test(text)) return 'upper'
  if (/swiss/.test(text)) return 'swiss'
  if (/play[\s-]?in|\bpi[-\s]/.test(text)) return 'play_in'
  if (/group|opening|elimination|decider|winner'?s|regular/.test(text)) return 'group'
  return 'single_elim'
}

function inferRoundOrder(round: string, side: BracketSide): number {
  const text = round.toLowerCase()
  if (side === 'grand_final') return 10
  if (side === 'third_place') return 11
  if (side === 'lower') {
    if (/final/.test(text)) return 4
    const lowerRound = text.match(/round\s*(\d+)/)
    if (lowerRound) return Math.max(0, Number(lowerRound[1]) - 1)
  }
  if (side === 'upper') {
    const upperRound = text.match(/round\s*(\d+)/)
    if (upperRound) return Math.max(0, Number(upperRound[1]) - 1)
  }
  if (/round\s*of\s*16/.test(text)) return 1
  if (/round\s*of\s*(?:32|64|128)/.test(text)) return 0
  if (/quarter[\s-]*final|\bqf(?:[\s#-]*\d+)?/.test(text)) return 2
  if (/semi[\s-]*final|\bsf(?:[\s#-]*\d+)?/.test(text)) return 3
  if (/final/.test(text)) return 4
  if (/decider/.test(text)) return 2
  if (/winner'?s|elimination/.test(text)) return 1
  return 0
}

function inferSlotOrder(input: BracketMetadataInput): number | undefined {
  const indexedMatch = (value: string | null | undefined): number | undefined => {
    if (!value) return undefined
    const match =
      value.match(/#\s*(\d+)\s*$/i) ??
      value.match(/\b(?:qf|sf|gf|match|game)[\s#-]*(\d+)\s*$/i) ??
      value.match(/\br\d+\s*[-/]\s*(\d+)\s*$/i)
    return match ? Math.max(0, Number(match[1]) - 1) : undefined
  }
  return indexedMatch(input.matchCode) ?? indexedMatch(input.title)
}

export function normalizeBracketMetadata(input: BracketMetadataInput): BracketMetadata {
  const round = inferRoundLabel(input)
  const bracketSide = inferBracketSide(input, round)
  const roundOrder =
    typeof input.roundOrder === 'number' && Number.isFinite(input.roundOrder)
      ? input.roundOrder
      : inferRoundOrder(round, bracketSide)
  const slotOrder =
    typeof input.slotOrder === 'number' && Number.isFinite(input.slotOrder)
      ? input.slotOrder
      : inferSlotOrder(input)

  return {
    round,
    roundOrder,
    bracketSide,
    ...(slotOrder !== undefined ? { slotOrder } : {}),
  }
}
