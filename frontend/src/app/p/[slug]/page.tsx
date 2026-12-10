import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getDynamicPages, getPageBySlug } from '@esportstalks/backend'
import { Breadcrumbs, Card } from '@/components/ui/primitives'

export const revalidate = 60
export const dynamicParams = true

export async function generateStaticParams() {
  const pages = await getDynamicPages()
  return pages.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (!page) return { title: 'Page Not Found' }
  return {
    title: page.title,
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
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: page.title }]}
      />
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#E8ECF4] sm:text-4xl">
        {page.title}
      </h1>
      <Card className="p-6 sm:p-8">
        <div className="prose prose-invert max-w-none space-y-4 text-sm leading-relaxed text-[#E8ECF4] [&_a]:text-[#C6F135] [&_a]:underline [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {page.bodyMarkdown}
          </ReactMarkdown>
        </div>
      </Card>
    </div>
  )
}
