import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cachedShellData, cachedTeamsList } from '@/lib/cache'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { ProMapStudioClient } from '@/components/maps/ProMapStudioClient'

export const revalidate = 300

const BR_MAP_GAMES = new Set(['bgmi', 'pubg', 'pubgm'])
const SITE_URL = 'https://esportstalks.com'

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams?: Promise<{ map?: string }>
}): Promise<Metadata> {
  const { game } = await params
  const qs = (await searchParams) ?? {}
  const gSlug = game.toLowerCase()
  const label = gSlug === 'pubgm' ? 'PUBG Mobile' : gSlug.toUpperCase()
  const mapSlug = (qs.map || 'erangel').toLowerCase()
  const validMap = ['erangel', 'miramar', 'rondo', 'taego', 'vikendi', 'sanhok'].includes(mapSlug)
    ? mapSlug
    : 'erangel'
  const mapTitle = validMap.charAt(0).toUpperCase() + validMap.slice(1)
  const canonicalUrl = `${SITE_URL}/${gSlug}/maps`
  const ogImage = `https://cdn.esportstalks.com/maps/${validMap}/0/0/0.webp`
  const title = `${label} Interactive 8K Map Studio — ${mapTitle}, Miramar, Rondo, Taego, Vikendi & Sanhok`
  const description = `Free broadcast-grade ${label} interactive 8K tactical map tool. Zero-blur deep zoom on Erangel, Miramar, Rondo, Taego, Vikendi & Sanhok with real team logo pinning, safe zones, rotation arrows, live chalk telestrator, distance ruler, and 2K JPG/PNG/WebP export.`

  return {
    title,
    description,
    keywords: [
      `${label} map`,
      `${label} interactive map`,
      `${label} ${mapTitle} map`,
      `${label} drop spots`,
      `${label} rotation planner`,
      `${label} strategy board`,
      `${label} esports map tool`,
      'Erangel 8K map',
      'Miramar 8K map',
      'Rondo 8K map',
      'Taego 8K map',
      'Vikendi 8K map',
      'Sanhok 8K map',
      'EsportsTalks Map Studio',
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      siteName: 'EsportsTalks',
      title,
      description,
      images: [
        {
          url: ogImage,
          width: 256,
          height: 256,
          alt: `${label} 8K Interactive Map Studio — ${mapTitle}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

export default async function GameMapsPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams?: Promise<{ map?: string }>
}) {
  const { game: gameSlug } = await params
  const qs = (await searchParams) ?? {}
  const gSlug = gameSlug.toLowerCase()
  if (!BR_MAP_GAMES.has(gSlug)) notFound()

  const [shell, teamsRaw] = await Promise.all([
    cachedShellData(),
    cachedTeamsList(gSlug).catch(() => []),
  ])

  const gameObj = shell.games.find((g) => g.slug === gSlug)
  const gameName = gameObj?.shortName || gameObj?.name || gameSlug.toUpperCase()

  const teams = (
    teamsRaw as Array<{ id: string; name: string; tag?: string | null; logoUrl?: string | null }>
  ).map((t) => ({
    id: t.id,
    name: t.name,
    tag: t.tag || t.name.slice(0, 4).toUpperCase(),
    logoUrl: t.logoUrl ?? null,
  }))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${gameName} 8K Tactical Map Studio — EsportsTalks`,
    url: `${SITE_URL}/${gSlug}/maps`,
    applicationCategory: 'SportsApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description: `Broadcast-grade interactive 8K deep-zoom ${gameName} maps (Erangel, Miramar, Rondo, Taego, Vikendi, Sanhok) with team logo pinning, safe zones, rotation routes, distance ruler, telestrator chalk draw, and 2K JPG/PNG/WebP export.`,
  }

  return (
    <div className="relative z-0 w-full px-3 pt-3 pb-8 sm:px-5 lg:px-6 xl:px-8">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.webp" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <ProMapStudioClient
        gameSlug={gSlug}
        gameName={gameName}
        availableTeams={teams}
        initialMap={qs.map || 'erangel'}
      />

      {/* Crawl-friendly concise summary for search engines */}
      <section className="sr-only">
        <h2>{gameName} Interactive 8K Maps — Erangel, Miramar, Rondo, Taego, Vikendi, Sanhok</h2>
        <p>
          Plan drop spots, rotation paths, safe zone phases, and compound fights with zero-blur 8K deep-zoom tiles on EsportsTalks. Pin official {gameName} team logos, measure distances in meters with travel time estimates, draw telestrator chalk lines live on stream, and export 2K JPG, PNG, or WebP snapshots for Instagram, X, Discord, and broadcasts.
        </p>
      </section>
    </div>
  )
}
