import { redirect } from 'next/navigation'
import { getPublishedArticles, getPublicShellData } from '@esportstalks/backend'
import { getCmsSession } from '@/lib/auth'
import { CmsShell } from '@/components/cms-shell'
import { NewsEditor } from '@/components/news-editor'

export const dynamic = 'force-dynamic'

export default async function CmsNewsPage() {
  const session = await getCmsSession()
  if (!session) redirect('/login')

  const [articles, shell] = await Promise.all([
    getPublishedArticles(),
    getPublicShellData(),
  ])

  return (
    <CmsShell email={session.email}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black text-white">Newsroom</h1>
          <p className="text-xs text-purple-200/70">
            Write, edit, and push breaking news straight to the live frontend.
          </p>
        </div>
        <NewsEditor initialArticles={articles} games={shell.games} />
      </div>
    </CmsShell>
  )
}
