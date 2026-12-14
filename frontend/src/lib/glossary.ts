export interface GlossaryEntry {
  term: string
  aliases?: string[]
  definition: string
  usedOn: { label: string; href: string }[]
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'WWCD',
    aliases: ['Winner Winner Chicken Dinner'],
    definition:
      'A 1st-place finish in a Battle Royale match (such as BGMI or PUBG Mobile). Usually awards 10 placement points on top of elimination points.',
    usedOn: [
      { label: 'BGMI Tournaments', href: '/bgmi/tournaments' },
      { label: 'Rankings', href: '/bgmi/rankings' },
    ],
  },
  {
    term: 'IGL',
    aliases: ['In-Game Leader'],
    definition:
      'The team captain during a match who calls rotations, engages, strategy, and mid-round adjustments.',
    usedOn: [
      { label: 'Players', href: '/players' },
      { label: 'BGMI Players', href: '/bgmi/players' },
    ],
  },
  {
    term: 'Assaulter',
    aliases: ['Entry Fragger', 'Fragger'],
    definition:
      'The frontline player who initiates close-range fights and creates space for the rest of the squad.',
    usedOn: [{ label: 'Players', href: '/players' }],
  },
  {
    term: 'Support',
    definition:
      'A player focused on utility, revives, crossfires, and trading eliminations to enable star fraggers.',
    usedOn: [{ label: 'Players', href: '/players' }],
  },
  {
    term: 'Sniper',
    aliases: ['Scout'],
    definition:
      'A long-range specialist who gathers information, secures opening knocks, and controls sightlines.',
    usedOn: [{ label: 'Players', href: '/players' }],
  },
  {
    term: 'Finish Points',
    aliases: ['Kill Points', 'Elimination Points'],
    definition:
      'Points earned for each opponent eliminated in a Battle Royale lobby (typically 1 point per finish).',
    usedOn: [{ label: 'Tournaments', href: '/bgmi/tournaments' }],
  },
  {
    term: 'Placement Points',
    definition:
      'Points awarded based on how high a team finishes in a Battle Royale match, with 1st place (WWCD) earning the highest bonus.',
    usedOn: [{ label: 'Tournaments', href: '/bgmi/tournaments' }],
  },
  {
    term: 'Power Rating',
    definition:
      'A composite score reflecting a team’s recent tournament placements, consistency, and strength of competition.',
    usedOn: [{ label: 'Rankings', href: '/bgmi/rankings' }],
  },
  {
    term: 'Rostermania',
    definition:
      'The busy off-season or mid-season window when organisations sign, release, loan, or trade players.',
    usedOn: [{ label: 'Transfers', href: '/bgmi/transfers' }],
  },
  {
    term: 'Confirmed',
    definition:
      'An official transfer or roster change announced by the organisation, player, or tournament organiser.',
    usedOn: [{ label: 'Transfers', href: '/bgmi/transfers' }],
  },
  {
    term: 'Rumour',
    definition:
      'A reported or leaked roster move that has not yet been officially confirmed by the teams involved.',
    usedOn: [{ label: 'Transfers', href: '/bgmi/transfers' }],
  },
  {
    term: 'BO1 / BO3 / BO5 / BO7',
    aliases: ['Best-of-N'],
    definition:
      'Series length in head-to-head esports. A BO3 requires winning 2 maps/games; a BO5 requires 3; a BO7 requires 4.',
    usedOn: [{ label: 'Tournaments', href: '/valorant/tournaments' }],
  },
  {
    term: 'Gyroscope',
    aliases: ['Gyro'],
    definition:
      'A mobile phone sensor feature that lets players aim and control recoil by tilting their device rather than only swiping.',
    usedOn: [{ label: 'Players', href: '/players' }],
  },
  {
    term: 'Tier (S / A / B / C)',
    definition:
      'Tournament classification by prize pool, prestige, and international stakes. S-Tier events are the biggest championships of the year.',
    usedOn: [{ label: 'Tournaments', href: '/bgmi/tournaments' }],
  },
  {
    term: 'Codex',
    definition:
      'EsportsTalks’ plain-language reference guide to weapons, maps, agents, and mechanics for each game.',
    usedOn: [{ label: 'BGMI Codex', href: '/bgmi/codex' }],
  },
]

const GLOSSARY_MAP = new Map<string, GlossaryEntry>()
for (const entry of GLOSSARY_ENTRIES) {
  GLOSSARY_MAP.set(entry.term.toLowerCase(), entry)
  for (const alias of entry.aliases ?? []) {
    GLOSSARY_MAP.set(alias.toLowerCase(), entry)
  }
}

export function lookupGlossaryTerm(term: string): GlossaryEntry | undefined {
  return GLOSSARY_MAP.get(term.trim().toLowerCase())
}
