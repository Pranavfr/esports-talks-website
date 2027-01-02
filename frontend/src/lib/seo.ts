import type { Metadata } from 'next'

export const DEFAULT_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://www.esportstalks.com'

export const DEFAULT_OG_IMAGE = '/hero-banner.webp'

export function resolveOgImage(image?: string | null): string {
  const trimmed = image?.trim()
  if (!trimmed) return DEFAULT_OG_IMAGE
  return trimmed
}

export function buildPageMetadata({
  title,
  description,
  path,
  image,
  type = 'website',
  noIndex = false,
}: {
  title: string
  description: string
  path?: string
  image?: string | null
  type?: 'website' | 'article' | 'profile'
  noIndex?: boolean
}): Metadata {
  const ogImage = resolveOgImage(image)
  const fullTitle = title.includes('EsportsTalks') ? title : `${title} | EsportsTalks`

  return {
    title,
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      title: fullTitle,
      description,
      type,
      siteName: 'EsportsTalks',
      ...(path ? { url: path } : {}),
      images: [
        {
          url: ogImage,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImage],
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  }
}
