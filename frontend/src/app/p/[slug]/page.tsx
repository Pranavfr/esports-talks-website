import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cachedPageBySlug } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { MarkdownBody } from '@/components/ui/MarkdownBody'
import { PrivacyPolicyView } from '@/components/legal/PrivacyPolicyView'
import { AboutUsView } from '@/components/legal/AboutUsView'
import { ContactPartnershipsView } from '@/components/legal/ContactPartnershipsView'

export const revalidate = 300

const PRIVACY_SLUGS = new Set(['privacy', 'privacy-policy', 'data-policy'])
const ABOUT_SLUGS = new Set(['about', 'about-us'])
const CONTACT_SLUGS = new Set(['contact', 'contact-us', 'partnerships', 'sponsorships'])

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const lower = slug.toLowerCase()
  if (PRIVACY_SLUGS.has(lower)) {
    return {
      title: 'Privacy Policy & Data Rules',
      description:
        'EsportsTalks privacy policy, authorized data integrations, and anti-scraping data protection rules.',
    }
  }
  if (ABOUT_SLUGS.has(lower)) {
    return {
      title: 'About Us',
      description: 'Learn about EsportsTalks — verified esports tournaments, orgs, players, and rankings.',
    }
  }
  if (CONTACT_SLUGS.has(lower)) {
    return {
      title: 'Contact, Sponsorships & Partnerships',
      description: 'Partner with EsportsTalks for sponsorships, brand engagement, and editorial inquiries.',
    }
  }

  const page = await cachedPageBySlug(slug)
  if (!page) return { title: 'Page not found' }

  const img = page.coverImageUrl || '/hero-banner.webp'
  const desc = page.metaDescription || `${page.title} — EsportsTalks`
  return {
    title: page.title,
    description: page.metaDescription || undefined,
    alternates: { canonical: `/p/${slug}` },
    openGraph: {
      title: page.title,
      description: desc,
      siteName: 'EsportsTalks',
      url: `/p/${slug}`,
      images: [{ url: img, alt: page.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title,
      description: desc,
      images: [img],
    },
  }
}

export default async function CmsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const lower = slug.toLowerCase()
  if (PRIVACY_SLUGS.has(lower)) return <PrivacyPolicyView />
  if (ABOUT_SLUGS.has(lower)) return <AboutUsView />
  if (CONTACT_SLUGS.has(lower)) return <ContactPartnershipsView />

  const page = await cachedPageBySlug(slug)
  if (!page) notFound()

  return (
    <article className="relative z-0 mx-auto max-w-[880px] px-4 py-8 sm:px-6">
      <PageBackdrop src="/Moody Purple Esports Arena Background.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: page.title }]} />
      </div>

      <header className="mb-6 rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white shadow-2xl sm:p-8">
        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
          EsportsTalks Info
        </p>
        <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {page.title}
        </h1>
        {page.metaDescription && (
          <p className="mt-2 text-sm text-white/75 sm:text-base">
            {page.metaDescription}
          </p>
        )}
      </header>

      <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6 text-white/90 shadow-xl sm:p-8 [&_a]:text-[#C4A8FF] [&_blockquote]:border-[#8E5CF6] [&_blockquote]:text-white/75 [&_code]:bg-white/10 [&_code]:text-[#C4A8FF] [&_h1]:text-white [&_h2]:text-white [&_h3]:text-white [&_h4]:text-white [&_hr]:border-white/[0.08] [&_li]:text-white/85 [&_p]:text-white/85 [&_strong]:text-white">
        <MarkdownBody content={page.bodyMarkdown} />
      </div>
    </article>
  )
}
