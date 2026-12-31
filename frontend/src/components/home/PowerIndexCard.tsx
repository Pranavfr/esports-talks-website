'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Flame, Crosshair } from 'lucide-react'
import { PowerLeaderboardMark } from '@/components/home/EditorialMarks'
import { StatPulseShell } from '@/components/ui/EsportsCards'

export interface SquadRankItem {
  rank: number
  teamId: string
  teamSlug: string
  teamName: string
  points: number
  logoUrl: string | null
}

export interface FraggerRankItem {
  rank: number
  playerId: string
  playerSlug: string
  ign: string
  teamName: string | null
  teamLogoUrl: string | null
  photoUrl?: string | null
  elims: number
  matchesPlayed: number
}

function PlayerAvatar({
  ign,
  photoUrl,
  large = false,
}: {
  ign: string
  photoUrl?: string | null
  large?: boolean
}) {
  const cls = large
    ? 'h-11 w-11 rounded-xl text-xs'
    : 'h-9 w-9 rounded-lg text-[10px]'
  const initials = ign
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase() || ign.slice(0, 2).toUpperCase()

  if (photoUrl) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden border border-white/20 bg-[#120926] ${cls}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl}
          alt={ign}
          className="h-full w-full object-cover object-top"
        />
      </span>
    )
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center border border-[#C4B5FD]/30 bg-[#15151A] font-mono font-bold text-[#C4A8FF] ${cls}`}
    >
      {initials || 'ET'}
    </span>
  )
}

function MiniLogo({
  name,
  logoUrl,
  large = false,
}: {
  name: string
  logoUrl?: string | null
  large?: boolean
}) {
  const cls = large
    ? 'h-11 w-11 rounded-xl text-xs'
    : 'h-9 w-9 rounded-lg text-[10px]'
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()

  if (logoUrl) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden border border-white/[0.08] bg-[#120926] p-1 ${cls}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={name} className="h-full w-full object-contain" />
      </span>
    )
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center border border-[#C4B5FD]/30 bg-[#15151A] font-mono font-bold text-[#C4A8FF] ${cls}`}
    >
      {initials || 'ET'}
    </span>
  )
}

export function PowerIndexCard({
  gameSlug,
  gameLogoUrl,
  gameName,
  squads,
  fraggers,
  isPreviewSquads,
  isPreviewFraggers,
}: {
  gameSlug: string
  gameLogoUrl?: string | null
  gameName?: string
  squads: SquadRankItem[]
  fraggers: FraggerRankItem[]
  isPreviewSquads: boolean
  isPreviewFraggers: boolean
}) {
  const [tab, setTab] = useState<'squads' | 'fraggers'>('squads')
  const topSquad = squads[0] ?? null
  const runnerUpSquads = squads.slice(1, 5)
  const maxSquadPts = topSquad?.points ? Math.max(topSquad.points, 1) : 1

  const topFragger = fraggers[0] ?? null
  const runnerUpFraggers = fraggers.slice(1, 5)
  const maxElims = topFragger?.elims ? Math.max(topFragger.elims, 1) : 1

  const isPreview = tab === 'squads' ? isPreviewSquads : isPreviewFraggers

  return (
    <StatPulseShell
      icon={
        gameLogoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={gameLogoUrl}
            alt={gameName ?? gameSlug}
            className="h-7 w-7 rounded-md object-contain"
          />
        ) : (
          <PowerLeaderboardMark className="h-5 w-5" />
        )
      }
      eyebrow={`${gameSlug.toUpperCase()} · ET India Power Ranking`}
      title={
        tab === 'squads'
          ? 'Top Ranked Organizations'
          : 'Top Individual Fraggers'
      }
      isPreview={isPreview}
      rightSlot={
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setTab('squads')}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                tab === 'squads'
                  ? 'bg-[#5B2FA3] text-white shadow-xs'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Squads
            </button>
            <button
              type="button"
              onClick={() => setTab('fraggers')}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                tab === 'fraggers'
                  ? 'bg-[#5B2FA3] text-white shadow-xs'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Top Fraggers
            </button>
          </div>

          <Link
            href={
              tab === 'squads'
                ? `/${gameSlug}/rankings`
                : `/${gameSlug}/rankings?type=players`
            }
            className="inline-flex shrink-0 items-center text-xs font-bold text-[#C4A8FF] hover:text-white hover:underline"
          >
            Full table →
          </Link>
        </div>
      }
    >
      {tab === 'squads' && topSquad && (
        <div className="space-y-3">
          <Link
            href={
              topSquad.teamSlug
                ? `/${gameSlug}/teams/${topSquad.teamSlug}`
                : `/${gameSlug}/rankings`
            }
            className="group flex items-center justify-between gap-4 rounded-2xl border border-[#C4B5FD]/30 bg-gradient-to-r from-[#2D145E] via-[#411E85] to-[#5B2FA3]/80 p-4 text-white shadow-lg transition hover:brightness-110"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 font-mono text-sm font-extrabold text-[#190D33]">
                #01
              </span>
              <MiniLogo
                name={topSquad.teamName}
                logoUrl={topSquad.logoUrl}
                large
              />
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  India #1 Squad
                </span>
                <p className="truncate font-heading text-lg font-extrabold text-white">
                  {topSquad.teamName}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-lg font-extrabold tabular-nums text-white">
                {topSquad.points}
              </p>
              <p className="font-mono text-[10px] text-white/70 uppercase">
                pts
              </p>
            </div>
          </Link>

          <div className="divide-y divide-white/10">
            {runnerUpSquads.map((row) => {
              const pct = Math.max(
                12,
                Math.round((row.points / maxSquadPts) * 100)
              )
              return (
                <Link
                  key={row.teamId}
                  href={
                    row.teamSlug
                      ? `/${gameSlug}/teams/${row.teamSlug}`
                      : `/${gameSlug}/rankings`
                  }
                  className="group flex items-center justify-between gap-4 py-3 transition hover:px-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-7 font-mono text-xs font-bold tabular-nums text-white/45">
                      #{String(row.rank).padStart(2, '0')}
                    </span>
                    <MiniLogo name={row.teamName} logoUrl={row.logoUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-heading text-sm font-bold text-white group-hover:text-[#C4A8FF]">
                        {row.teamName}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-white/10">
                        <div
                          className="et-bar-fill h-full rounded-full bg-[#8E5CF6]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-white/85">
                    {row.points} pts
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'fraggers' && topFragger && (
        <div className="space-y-3">
          <Link
            href={
              topFragger.playerSlug
                ? `/${gameSlug}/players/${topFragger.playerSlug}`
                : `/${gameSlug}/rankings`
            }
            className="group flex items-center justify-between gap-3 rounded-2xl border border-[#C4B5FD]/30 bg-gradient-to-r from-[#2D145E] via-[#411E85] to-[#5B2FA3]/80 p-3.5 text-white shadow-lg transition hover:brightness-110 sm:gap-4 sm:p-4"
          >
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 font-mono text-xs font-extrabold text-[#190D33] sm:h-10 sm:w-10 sm:text-sm">
                #01
              </span>
              <PlayerAvatar
                ign={topFragger.ign}
                photoUrl={topFragger.photoUrl}
                large
              />
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  <Crosshair className="h-3 w-3 shrink-0" aria-hidden="true" />
                  MVP Fragger
                </span>
                <p className="font-heading text-base font-extrabold leading-tight text-white sm:truncate sm:text-lg">
                  {topFragger.ign}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-lg font-extrabold tabular-nums text-white">
                {topFragger.elims}
              </p>
              <p className="font-mono text-[10px] text-white/70 uppercase">
                elims
              </p>
            </div>
          </Link>

          <div className="divide-y divide-white/10">
            {runnerUpFraggers.map((row) => {
              const pct = Math.max(
                12,
                Math.round((row.elims / maxElims) * 100)
              )
              return (
                <Link
                  key={row.playerId}
                  href={
                    row.playerSlug
                      ? `/${gameSlug}/players/${row.playerSlug}`
                      : `/${gameSlug}/rankings`
                  }
                  className="group flex items-center justify-between gap-2.5 py-3 transition hover:px-2 sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                    <span className="w-6 shrink-0 font-mono text-[11px] font-bold tabular-nums text-white/45 sm:w-7 sm:text-xs">
                      #{String(row.rank).padStart(2, '0')}
                    </span>
                    <PlayerAvatar
                      ign={row.ign}
                      photoUrl={row.photoUrl}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-heading text-sm font-bold leading-tight text-white group-hover:text-[#C4A8FF] sm:truncate">
                        {row.ign}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-white/10">
                        <div
                          className="et-bar-fill h-full rounded-full bg-[#8E5CF6]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-white/85">
                    {row.elims} elims
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </StatPulseShell>
  )
}
