import { NextRequest, NextResponse } from 'next/server'
import { searchPublicEntities } from '@/lib/direct-queries'
import { playerProfileHref } from '@/lib/player-profile'
import { teamProfileHref, tournamentProfileHref } from '@/lib/profile-hrefs'

interface SearchHit {
  id: string
  title: string
  subtitle?: string
  href: string
  group: 'Games' | 'Players' | 'Teams' | 'Orgs' | 'Tournaments' | 'Articles'
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim()

  try {
    const data = await searchPublicEntities(q)
    if (!data) {
      return NextResponse.json({ results: [] }, { status: 200 })
    }

    const results: SearchHit[] = [
      ...data.games.map((g) => ({
        id: g.id,
        title: g.name,
        subtitle: g.shortName,
        href: `/${g.slug}`,
        group: 'Games' as const,
      })),
      ...data.players.map((p) => ({
        id: p.id,
        title: p.ign,
        subtitle: [p.teamName, p.role, p.gameSlug.toUpperCase()]
          .filter(Boolean)
          .join(' · '),
        href: playerProfileHref(p.gameSlug, p.slug),
        group: 'Players' as const,
      })),
      ...data.teams.map((t) => ({
        id: t.id,
        title: t.name,
        subtitle: `${t.tag} · ${t.gameSlug.toUpperCase()}`,
        href: teamProfileHref(t.gameSlug, t.slug),
        group: 'Teams' as const,
      })),
      ...data.orgs.map((o) => ({
        id: o.id,
        title: o.name,
        subtitle: [o.shortCode, o.country].filter(Boolean).join(' · '),
        href: `/orgs/${o.slug}`,
        group: 'Orgs' as const,
      })),
      ...data.tournaments.map((tr) => ({
        id: tr.id,
        title: tr.name,
        subtitle: `${tr.gameSlug.toUpperCase()} · ${tr.tier}`,
        href: tournamentProfileHref(tr.gameSlug, tr.slug),
        group: 'Tournaments' as const,
      })),
      ...data.articles.map((a) => ({
        id: a.id,
        title: a.title,
        subtitle: a.category,
        href: `/news/${a.slug}`,
        group: 'Articles' as const,
      })),
    ]

    return NextResponse.json(
      { results },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    )
  } catch (err) {
    console.error('[api/search] failed:', err)
    return NextResponse.json({ results: [] }, { status: 200 })
  }
}
