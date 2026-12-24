'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Flame, Crosshair } from 'lucide-react'
import { PowerLeaderboardMark } from '@/components/home/EditorialMarks'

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
  elims: number
  matchesPlayed: number
}

function MiniLogo({ name, logoUrl, large = false }: { name: string; logoUrl?: string | null; large?: boolean }) {
  const cls = large ? 'h-11 w-11 rounded-xl text-xs' : 'h-9 w-9 rounded-lg text-[10px]'
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()

  if (logoUrl) {
    return (
      <span className={`flex shrink-0 items-center justify-center overflow-hidden border border-[#E2DAF2] bg-white p-1 ${cls}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={name} className="h-full w-full object-contain" />
      </span>
    )
  }

  return (
    <span className={`flex shrink-0 items-center justify-center border border-[#DDD2F7] bg-[#F3EEFC] font-mono font-bold text-[#5B2FA3] ${cls}`}>
      {initials || 'ET'}
    </span>
  )
}

export function PowerIndexCard({
  gameSlug,
  squads,
  fraggers,
  isPreviewSquads,
  isPreviewFraggers,
}: {
  gameSlug: string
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
    <div className="et-card overflow-hidden p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#190D33] text-white">
            <PowerLeaderboardMark className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-widest text-[#5B2FA3] uppercase">
                {gameSlug.toUpperCase()} · ET India Power Ranking
              </span>
              {isPreview && (
                <span className="rounded bg-[#F3EEFC] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5B2FA3]">
                  PREVIEW
                </span>
              )}
            </div>
            <h2 className="font-heading text-xl font-extrabold text-[#190D33]">
              {tab === 'squads' ? 'Top Ranked Organizations' : 'Top Individual Fraggers'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2DAF2] bg-[#FAF8FE] p-1">
            <button
              type="button"
              onClick={() => setTab('squads')}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                tab === 'squads'
                  ? 'bg-[#190D33] text-white shadow-xs'
                  : 'text-[#5B5373] hover:text-[#190D33]'
              }`}
            >
              Squads
            </button>
            <button
              type="button"
              onClick={() => setTab('fraggers')}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                tab === 'fraggers'
                  ? 'bg-[#190D33] text-white shadow-xs'
                  : 'text-[#5B5373] hover:text-[#190D33]'
              }`}
            >
              Top Fraggers
            </button>
          </div>

          <Link
            href={tab === 'squads' ? `/${gameSlug}/rankings` : `/${gameSlug}/rankings?board=players`}
            className="hidden text-xs font-bold text-[#5B2FA3] hover:underline sm:inline"
          >
            Full table →
          </Link>
        </div>
      </div>

      {tab === 'squads' && topSquad && (
        <div className="mt-5 space-y-3">
          <Link
            href={topSquad.teamSlug ? `/${gameSlug}/teams/${topSquad.teamSlug}` : `/${gameSlug}/rankings`}
            className="group flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#190D33] via-[#2B1459] to-[#4A228C] p-4 text-white shadow-md transition hover:brightness-110"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 font-mono text-sm font-extrabold text-[#190D33]">
                #01
              </span>
              <MiniLogo name={topSquad.teamName} logoUrl={topSquad.logoUrl} large />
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
              <p className="font-mono text-[10px] text-white/70 uppercase">pts</p>
            </div>
          </Link>

          <div className="divide-y divide-[#EFEAF9]">
            {runnerUpSquads.map((row) => {
              const pct = Math.max(12, Math.round((row.points / maxSquadPts) * 100))
              return (
                <Link
                  key={row.teamId}
                  href={row.teamSlug ? `/${gameSlug}/teams/${row.teamSlug}` : `/${gameSlug}/rankings`}
                  className="group flex items-center justify-between gap-4 py-3 transition hover:px-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-7 font-mono text-xs font-bold tabular-nums text-[#8B82A3]">
                      #{String(row.rank).padStart(2, '0')}
                    </span>
                    <MiniLogo name={row.teamName} logoUrl={row.logoUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-heading text-sm font-bold text-[#190D33] group-hover:text-[#5B2FA3]">
                        {row.teamName}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-[#EFEAF9]">
                        <div className="et-bar-fill h-full rounded-full bg-[#5B2FA3]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#190D33]">
                    {row.points} pts
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'fraggers' && topFragger && (
        <div className="mt-5 space-y-3">
          <Link
            href={topFragger.playerSlug ? `/${gameSlug}/players/${topFragger.playerSlug}` : `/${gameSlug}/rankings`}
            className="group flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#190D33] via-[#2B1459] to-[#4A228C] p-4 text-white shadow-md transition hover:brightness-110"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 font-mono text-sm font-extrabold text-[#190D33]">
                #01
              </span>
              <MiniLogo name={topFragger.teamName ?? topFragger.ign} logoUrl={topFragger.teamLogoUrl} large />
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  <Crosshair className="h-3 w-3" aria-hidden="true" />
                  MVP Fragger · {topFragger.teamName ?? 'Free Agent'}
                </span>
                <p className="truncate font-heading text-lg font-extrabold text-white">
                  {topFragger.ign}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-lg font-extrabold tabular-nums text-white">
                {topFragger.elims}
              </p>
              <p className="font-mono text-[10px] text-white/70 uppercase">elims</p>
            </div>
          </Link>

          <div className="divide-y divide-[#EFEAF9]">
            {runnerUpFraggers.map((row) => {
              const pct = Math.max(12, Math.round((row.elims / maxElims) * 100))
              return (
                <Link
                  key={row.playerId}
                  href={row.playerSlug ? `/${gameSlug}/players/${row.playerSlug}` : `/${gameSlug}/rankings`}
                  className="group flex items-center justify-between gap-4 py-3 transition hover:px-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-7 font-mono text-xs font-bold tabular-nums text-[#8B82A3]">
                      #{String(row.rank).padStart(2, '0')}
                    </span>
                    <MiniLogo name={row.teamName ?? row.ign} logoUrl={row.teamLogoUrl} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-heading text-sm font-bold text-[#190D33] group-hover:text-[#5B2FA3]">
                          {row.ign}
                        </p>
                        {row.teamName && (
                          <span className="truncate font-mono text-[10px] text-[#5B5373]">
                            {row.teamName}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-[#EFEAF9]">
                        <div className="et-bar-fill h-full rounded-full bg-[#5B2FA3]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#190D33]">
                    {row.elims} elims
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
