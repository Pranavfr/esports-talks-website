import { redirect } from 'next/navigation'
import { playerProfileHref } from '@/lib/player-profile'

export default async function GameScopedPlayerProfileRedirect({
  params,
}: {
  params: Promise<{ game: string; slug: string }>
}) {
  const { game, slug } = await params
  redirect(playerProfileHref(game, slug))
}
