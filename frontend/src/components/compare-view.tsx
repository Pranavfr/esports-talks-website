'use client'

import { useState } from 'react'
import type { DemoTeam } from '@esportstalks/backend'

export function CompareView({ teams }: { teams: DemoTeam[] }) {
  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? '')
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? teams[0]?.id ?? '')

  const teamA = teams.find((t) => t.id === teamAId)
  const teamB = teams.find((t) => t.id === teamBId)

  if (teams.length < 2) {
    return (
      <p className="text-sm text-purple-200/70">
        Add at least two teams in the CMS to run Head-to-Head comparisons.
      </p>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <select
          value={teamAId}
          onChange={(e) => setTeamAId(e.target.value)}
          className="rounded-xl border border-purple-500/30 bg-[#0D061B] px-4 py-3 text-sm text-white"
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} [{t.tag}]
            </option>
          ))}
        </select>

        <select
          value={teamBId}
          onChange={(e) => setTeamBId(e.target.value)}
          className="rounded-xl border border-purple-500/30 bg-[#0D061B] px-4 py-3 text-sm text-white"
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} [{t.tag}]
            </option>
          ))}
        </select>
      </div>

      {teamA && teamB && (
        <div className="grid grid-cols-3 gap-4 rounded-2xl border border-purple-500/20 bg-[#0D061B] p-6 text-center text-sm">
          <div>
            <p className="font-display text-lg font-black text-white">
              {teamA.name}
            </p>
            <p className="mt-4 font-mono text-2xl font-bold text-purple-300">
              {teamA.powerRating}
            </p>
            <p className="mt-4 font-mono text-base font-semibold text-white">
              ₹{teamA.totalEarningsInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="flex flex-col justify-center space-y-5 text-xs font-bold uppercase tracking-wider text-purple-300/65">
            <span>VS</span>
            <span>Power Rating</span>
            <span>Total Winnings</span>
          </div>
          <div>
            <p className="font-display text-lg font-black text-white">
              {teamB.name}
            </p>
            <p className="mt-4 font-mono text-2xl font-bold text-purple-300">
              {teamB.powerRating}
            </p>
            <p className="mt-4 font-mono text-base font-semibold text-white">
              ₹{teamB.totalEarningsInr.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
