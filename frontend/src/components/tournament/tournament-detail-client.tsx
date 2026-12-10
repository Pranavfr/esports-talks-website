'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Media } from '@/components/ui/media'
import { Card, Chip, EmptyState } from '@/components/ui/primitives'
import { formatPrizePool } from '@/lib/format'
import type { PublicTournamentDetail } from './types'
import { BattleRoyaleEngine } from './engines/battle-royale-engine'
import { SeriesBracketEngine } from './engines/series-bracket-engine'
import { TeamMatchEngine } from './engines/team-match-engine'
import { SoloDuelEngine } from './engines/solo-duel-engine'
import { LeaguePointsEngine } from './engines/league-points-engine'

export function TournamentDetailClient({
  tournament,
}: {
  tournament: PublicTournamentDetail
}) {
  const [selectedStage, setSelectedStage] = useState('all')
  const [view, setView] = useState<'results' | 'participants'>('results')

  function renderEngine() {
    switch (tournament.engineType) {
      case 'battle_royale':
        return (
          <BattleRoyaleEngine
            tournament={tournament}
            selectedStage={selectedStage}
          />
        )
      case 'series_bracket':
        return (
          <SeriesBracketEngine
            tournament={tournament}
            selectedStage={selectedStage}
          />
        )
      case 'moba_5v5':
      case 'team_match':
        return (
          <TeamMatchEngine
            tournament={tournament}
            selectedStage={selectedStage}
          />
        )
      case 'solo_1v1':
        return (
          <SoloDuelEngine
            tournament={tournament}
            selectedStage={selectedStage}
          />
        )
      case 'league_points':
        return <LeaguePointsEngine tournament={tournament} />
      default:
        return (
          <BattleRoyaleEngine
            tournament={tournament}
            selectedStage={selectedStage}
          />
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* View + Stage Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#232B3D] bg-[#141925] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Chip
            active={view === 'results'}
            onClick={() => setView('results')}
          >
            Standings &amp; Matches
          </Chip>
          <Chip
            active={view === 'participants'}
            onClick={() => setView('participants')}
          >
            Participants ({tournament.participants.length})
          </Chip>
        </div>

        {view === 'results' && tournament.stages.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <Chip
              active={selectedStage === 'all'}
              onClick={() => setSelectedStage('all')}
            >
              All Stages
            </Chip>
            {tournament.stages.map((st) => (
              <Chip
                key={st.id}
                active={selectedStage === st.name}
                onClick={() => setSelectedStage(st.name)}
              >
                {st.name}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {view === 'results' ? (
        renderEngine()
      ) : tournament.participants.length === 0 ? (
        <EmptyState title="No participants registered yet" />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tournament.participants.map((p) => (
            <Card key={p.id} hover className="flex items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Media
                  src={p.teamLogoUrl}
                  alt={p.teamName}
                  slug={p.teamSlug || p.id}
                  fallbackText={p.teamTag}
                  variant="logo"
                  className="h-10 w-10 shrink-0"
                  sizes="40px"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {p.finalPlacement && (
                      <span className="font-mono text-xs font-bold text-[var(--game-accent,#C6F135)]">
                        #{p.finalPlacement}
                      </span>
                    )}
                    <Link
                      href={
                        p.teamSlug
                          ? `/${tournament.gameSlug}/teams/${p.teamSlug}`
                          : `/${tournament.gameSlug}/teams`
                      }
                      className="truncate font-display text-sm font-bold text-[#E8ECF4] hover:text-[var(--game-accent,#C6F135)]"
                    >
                      {p.teamName}
                    </Link>
                  </div>
                  <p className="mt-1 text-xs text-[#9AA6BF]">
                    {p.teamTag} · {p.seedType || 'Invited'}
                  </p>
                </div>
              </div>
              {p.prizeWonInr > 0 && (
                <span className="shrink-0 font-mono text-xs font-semibold text-[#E8ECF4]">
                  {formatPrizePool(p.prizeWonInr, 'INR')}
                </span>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
