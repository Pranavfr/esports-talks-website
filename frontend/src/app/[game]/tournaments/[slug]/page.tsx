import { redirect } from 'next/navigation'
import { tournamentProfileHref } from '@/lib/profile-hrefs'

export default async function GameScopedTournamentProfileRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ game: string; slug: string }>
  searchParams: Promise<{ stage?: string }>
}) {
  const [{ game, slug }, { stage }] = await Promise.all([params, searchParams])
  redirect(tournamentProfileHref(game, slug, stage))
}
