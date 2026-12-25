import type { Metadata } from 'next'
import { CheckCircle2, Lock, Sparkles, Trophy } from 'lucide-react'
import { cachedOrgsList } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import {
  PickemArenaClient,
  type LeaderboardEntry,
  type PickemContest,
} from '@/components/pickem/PickemArenaClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: "Pick'Em & Predictions",
  description: 'Predict tournament winners before the lock time and climb the leaderboard.',
}

export default async function PickemPage() {
  const orgs = await cachedOrgsList()
  const logoFor = (slugOrName: string) => {
    const key = slugOrName.toLowerCase()
    return (
      orgs.find(
        (o) =>
          o.slug.toLowerCase() === key ||
          o.name.toLowerCase().includes(key) ||
          o.shortCode.toLowerCase() === key
      )?.logoUrl ?? null
    )
  }

  const contests: PickemContest[] = [
    {
      id: 'bgmi-finals-winner',
      title: 'BGMI Pro Series — Grand Finals Champion',
      eventLabel: 'Grand Finals · 18 Matches',
      gameTag: 'BGMI',
      closesIn: 'Locks in 2d 14h',
      pointsReward: 500,
      type: 'winner',
      options: [
        {
          id: 'godl',
          label: 'GodLike Esports',
          sublabel: '26.4 avg pts / day',
          logoUrl: logoFor('godlike'),
          communityPct: 38,
        },
        {
          id: 's8ul',
          label: 'S8UL Esports',
          sublabel: '3 WWCDs in Semis',
          logoUrl: logoFor('s8ul'),
          communityPct: 34,
        },
        {
          id: 'rntx',
          label: 'Revenant XSpark',
          sublabel: 'Defending LAN Contender',
          logoUrl: logoFor('revenant'),
          communityPct: 18,
        },
        {
          id: 'apex',
          label: 'Team Apex Gaming',
          sublabel: 'Dark Horse Qualifier',
          logoUrl: logoFor('apex'),
          communityPct: 10,
        },
      ],
    },
    {
      id: 'matchday-h2h',
      title: 'Head-to-Head Lobby Points: GodLike vs S8UL',
      eventLabel: 'Matchday 01 · Erangel & Miramar',
      gameTag: 'BGMI',
      closesIn: 'Locks in 6h 20m',
      pointsReward: 250,
      type: 'versus',
      options: [
        {
          id: 'h2h-godl',
          label: 'GodLike Esports',
          sublabel: 'Higher finishes in Day 1 lobbies',
          logoUrl: logoFor('godlike'),
          communityPct: 53,
        },
        {
          id: 'h2h-s8ul',
          label: 'S8UL Esports',
          sublabel: 'Higher finishes in Day 1 lobbies',
          logoUrl: logoFor('s8ul'),
          communityPct: 47,
        },
      ],
    },
    {
      id: 'weekend-mvp',
      title: 'MVP Top Fragger of the Weekend',
      eventLabel: 'Eliminations Leaderboard',
      gameTag: 'BGMI',
      closesIn: 'Locks in 1d 08h',
      pointsReward: 350,
      type: 'mvp',
      options: [
        {
          id: 'mvp-spower',
          label: 'Spower',
          sublabel: 'GodLike Esports · Entry Fragger',
          logoUrl: logoFor('godlike'),
          communityPct: 36,
        },
        {
          id: 'mvp-admino',
          label: 'Admino',
          sublabel: 'GodLike Esports · Assaulter',
          logoUrl: logoFor('godlike'),
          communityPct: 24,
        },
        {
          id: 'mvp-jonathan',
          label: 'Jonathan',
          sublabel: 'Assaulter · Clutch Specialist',
          logoUrl: null,
          communityPct: 27,
        },
        {
          id: 'mvp-manya',
          label: 'Manya',
          sublabel: 'GodLike Esports · IGL',
          logoUrl: logoFor('godlike'),
          communityPct: 13,
        },
      ],
    },
  ]

  const leaderboard: LeaderboardEntry[] = [
    { rank: 1, handle: '@DraculaET', accuracy: '84%', streak: 6, points: 2450 },
    { rank: 2, handle: '@AnshClutch', accuracy: '79%', streak: 4, points: 2180 },
    { rank: 3, handle: '@SushantIGL', accuracy: '76%', streak: 3, points: 1940 },
    { rank: 4, handle: '@RiyaazValo', accuracy: '71%', streak: 2, points: 1620 },
    { rank: 5, handle: '@CravenGG', accuracy: '68%', streak: 1, points: 1410 },
  ]

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Neon Purple Esports Predictions Arena.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs items={[{ label: 'Predictions' }]} />
      </div>

      {/* HERO HEADER */}
      <header className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Season 01 · Coming Soon
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Predictions &amp; Pick&apos;Em
          </h1>
          <p className="mt-1.5 text-sm text-white/75 sm:text-base">
            Lock in your tournament champions, head-to-head winners, and MVP fraggers before kickoff. Interactive preview below — fan profiles and live scoring launch soon.
          </p>
        </div>

        {/* 3-Step How It Works */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
              <p className="font-heading text-sm font-bold text-white">
                1. Pick Winners
              </p>
            </div>
            <p className="mt-1 text-xs text-white/65">
              Select tournament winners, 1v1 lobbies, and MVP fraggers.
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <p className="font-heading text-sm font-bold text-white">
                2. Beat the Lock
              </p>
            </div>
            <p className="mt-1 text-xs text-white/65">
              Update your picks anytime before the matchday timer locks.
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <p className="font-heading text-sm font-bold text-white">
                3. Climb the Board
              </p>
            </div>
            <p className="mt-1 text-xs text-white/65">
              Correct calls earn points and win-streaks on the season leaderboard.
            </p>
          </div>
        </div>
      </header>

      <PickemArenaClient contests={contests} leaderboard={leaderboard} />
    </div>
  )
}
