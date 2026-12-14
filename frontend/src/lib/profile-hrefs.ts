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
