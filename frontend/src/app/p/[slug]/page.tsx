import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPageBySlug } from '@esportstalks/backend'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (!page) return { title: 'Page Not Found' }
  return {
    title: `${page.title} — EsportsTalks`,
    description: page.metaDescription ?? undefined,
  }
}

export default async function CmsDynamicPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (!page) notFound()

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl font-black text-white sm:text-4xl">
        {page.title}
      </h1>
      <div className="rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-sm leading-7 text-purple-100/85 whitespace-pre-line">
        {page.bodyMarkdown}
      </div>
    </div>
  )
}
