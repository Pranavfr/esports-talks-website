import { redirect } from 'next/navigation'
import { listArticlesAll, getPublicShellData, hasPermission } from '@esportstalks/backend'
import { getCmsActor } from '@/lib/auth'
import { NewsEditor } from '@/components/news-editor'

export const dynamic = 'force-dynamic'

export default async function CmsNewsPage() {
  const actor = await getCmsActor()
  if (!actor) redirect('/login')

  if (!hasPermission(actor, 'manage_articles')) {
    return (
      <div className="rounded-2xl border border-[#7F1D1D] bg-[#3A121B] p-6 text-sm font-semibold text-[#FCA5A5]">
        Access denied: your role does not allow managing Newsroom articles.
      </div>
    )
  }

  const [articles, shell] = await Promise.all([
    listArticlesAll(),
    getPublicShellData(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
          Content / Newsroom
        </p>
        <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight text-[#F4F1FA]">
          Newsroom
        </h1>
        <p className="mt-1 text-sm text-[#A79EC2]">
          Write, edit, and publish breaking esports stories with Cloudflare R2
          cover art.
        </p>
      </div>
      <NewsEditor
        initialArticles={articles}
        games={shell.games}
        canDelete={hasPermission(actor, 'hard_delete')}
        canPublish={hasPermission(actor, 'publish_articles')}
      />
    </div>
  )
}
