import { redirect } from 'next/navigation'
import { getPublishedArticles, getPublicShellData } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { NewsEditor } from '@/components/news-editor'

export const dynamic = 'force-dynamic'

export default async function CmsNewsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  const [articles, shell] = await Promise.all([
    getPublishedArticles(),
    getPublicShellData(),
  ])

  return (
    <>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-[#F4F1FA]">Newsroom</h1>
          <p className="text-xs text-[#A79EC2]">
            Write, edit, and push breaking news straight to the live frontend.
          </p>
        </div>
        <NewsEditor initialArticles={articles} games={shell.games} />
      </div>
    </>
  )
}
