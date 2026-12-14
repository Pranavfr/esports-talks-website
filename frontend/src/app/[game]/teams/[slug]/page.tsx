import { redirect } from 'next/navigation'
import { teamProfileHref } from '@/lib/profile-hrefs'

export default async function GameScopedTeamProfileRedirect({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  redirect(teamProfileHref(game, slug))
}
