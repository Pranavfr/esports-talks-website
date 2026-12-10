import type { getPublicTournamentDetail } from '@esportstalks/backend'

export type PublicTournamentDetail = NonNullable<
  Awaited<ReturnType<typeof getPublicTournamentDetail>>
>
