export function teamProfileHref(gameSlug: string, teamSlug: string): string {
  return `/team/${encodeURIComponent(teamSlug)}?game=${encodeURIComponent(gameSlug)}`
}

export function tournamentProfileHref(
  gameSlug: string,
  tournamentSlug: string,
  stage?: string
): string {
  const searchParams = new URLSearchParams({ game: gameSlug })
  if (stage) searchParams.set('stage', stage)
  return `/tournament/${encodeURIComponent(tournamentSlug)}?${searchParams}`
}

export function resolveTeamOrg<
  TTeam extends { slug: string; name: string; logoUrl?: string | null },
  TOrg extends { slug: string; name: string; logoUrl?: string | null },
>(team: TTeam, orgs: TOrg[]): { org: TOrg | null; logoUrl: string | null } {
  const teamSlugLower = team.slug.toLowerCase()
  const teamNameLower = team.name.toLowerCase()
  const org =
    orgs.find((o) => o.slug.toLowerCase() === teamSlugLower) ??
    orgs.find((o) => o.name.toLowerCase() === teamNameLower) ??
    orgs.find((o) => teamSlugLower.startsWith(`${o.slug.toLowerCase()}-`)) ??
    null

  return {
    org,
    logoUrl: team.logoUrl || org?.logoUrl || null,
  }
}

const REGION_TO_COUNTRY: Record<string, string> = {
  IN: 'India',
  IND: 'India',
  INDIA: 'India',
  TR: 'Turkey',
  TUR: 'Turkey',
  TURKEY: 'Turkey',
  SEA: 'Southeast Asia',
  EMEA: 'EMEA',
  NA: 'North America',
  EU: 'Europe',
  KR: 'South Korea',
  JP: 'Japan',
  CN: 'China',
  ID: 'Indonesia',
  PH: 'Philippines',
  MY: 'Malaysia',
  SG: 'Singapore',
  TH: 'Thailand',
  VN: 'Vietnam',
  BR: 'Brazil',
  LATAM: 'Latin America',
  MENA: 'MENA',
  CIS: 'CIS',
  APAC: 'APAC',
  GLOBAL: 'Global',
}

/**
 * Resolves the display country for an organization, preventing the CMS default
 * ("India") from overriding non-Indian region codes such as "TR" or "EMEA".
 */
export function resolveOrgCountry(
  region?: string | null,
  country?: string | null
): string {
  const cleanCountry = (country ?? '').trim()
  const cleanRegion = (region ?? '').trim().toUpperCase()
  const isDefaultIndia = !cleanCountry || cleanCountry.toLowerCase() === 'india'

  if (cleanRegion && !['IN', 'IND', 'INDIA'].includes(cleanRegion) && isDefaultIndia) {
    return REGION_TO_COUNTRY[cleanRegion] ?? cleanRegion
  }

  return cleanCountry || REGION_TO_COUNTRY[cleanRegion] || cleanRegion || 'Global'
}
