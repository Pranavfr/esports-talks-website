import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cachedPageBySlug } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { MarkdownBody } from '@/components/ui/MarkdownBody'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const page = await cachedPageBySlug(slug)
  if (!page) return { title: 'Page not found' }

  return {
    title: page.title,
    description: page.metaDescription || undefined,
    openGraph: {
      title: page.title,
      description: page.metaDescription || undefined,
      images: page.coverImageUrl ? [page.coverImageUrl] : ['/logo.png'],
    },
  }
}

export default async function CmsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const page = await cachedPageBySlug(slug)
  if (!page) notFound()

  return (
    <article className="mx-auto max-w-[780px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: page.title }]} />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-[#2A1556] sm:text-4xl">
          {page.title}
        </h1>
      </header>

      <div className="et-card p-6 sm:p-8">
        <MarkdownBody content={page.bodyMarkdown} />
      </div>
    </article>
  )
}
