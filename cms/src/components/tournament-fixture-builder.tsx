'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { normalizeBracketMetadata } from '@esportstalks/backend/brackets'

export type FixtureBracketSide =
  | 'group'
  | 'swiss'
  | 'play_in'
  | 'upper'
  | 'lower'
  | 'grand_final'
  | 'single_elim'
  | 'third_place'

export interface FixtureMatchDraft {
  localKey: string
  id?: string
  stageName: string
  groupName: string
  title: string
  status: 'scheduled' | 'live' | 'completed'
  streamUrl: string
  teamAId: string | null
  teamBId: string | null
  teamATbdLabel: string
  teamBTbdLabel: string
  teamAScore: number
  teamBScore: number
  round: string
  roundOrder: number
  bracketSide: FixtureBracketSide
  slotOrder: number
  maps: { map: string; teamA: number; teamB: number }[]
  matchUrl?: string | null
}

export interface FixtureExistingMatch {
  id: string
  stageId: string | null
  groupName: string | null
  matchNumber: number
  title: string
  mapName: string | null
  status: string
  streamUrl: string | null
  teamAId: string | null
  teamBId: string | null
  teamAScore: number
  teamBScore: number
  seriesDetails: {
    maps?: { map: string; teamA: number; teamB: number }[]
    round?: string
    roundOrder?: number
    bracketSide?: FixtureBracketSide
    slotOrder?: number
    group?: string | null
    teamATbdLabel?: string | null
    teamBTbdLabel?: string | null
    matchUrl?: string | null
  }
}

interface ParticipatingTeamRef {
  teamId: string
  teamName: string
  teamTag: string
}

interface StageRef {
  id: string
  name: string
  stageType: string
}

const SIDE_OPTIONS: { value: FixtureBracketSide; label: string }[] = [
  { value: 'upper', label: 'Upper Bracket' },
  { value: 'lower', label: 'Lower Bracket' },
  { value: 'grand_final', label: 'Grand Final' },
  { value: 'single_elim', label: 'Single Elim' },
  { value: 'group', label: 'Group Stage' },
  { value: 'swiss', label: 'Swiss Stage' },
  { value: 'play_in', label: 'Play-In' },
  { value: 'third_place', label: '3rd Place' },
]

function makeKey(prefix = 'fx') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function buildTemplate(
  templateKey: string,
  teams: ParticipatingTeamRef[]
): FixtureMatchDraft[] {
  const t = (i: number) => teams[i]?.teamId ?? null
  const mk = (
    stageName: string,
    bracketSide: FixtureBracketSide,
    round: string,
    roundOrder: number,
    slotOrder: number,
    title: string,
    teamAIdx: number | null,
    teamBIdx: number | null,
    tbdA: string,
    tbdB: string,
    groupName = ''
  ): FixtureMatchDraft => ({
    localKey: makeKey(),
    stageName,
    groupName,
    title,
    status: 'scheduled',
    streamUrl: '',
    teamAId: teamAIdx !== null ? t(teamAIdx) : null,
    teamBId: teamBIdx !== null ? t(teamBIdx) : null,
    teamATbdLabel: teamAIdx !== null && t(teamAIdx) ? '' : tbdA,
    teamBTbdLabel: teamBIdx !== null && t(teamBIdx) ? '' : tbdB,
    teamAScore: 0,
    teamBScore: 0,
    round,
    roundOrder,
    bracketSide,
    slotOrder,
    maps: [],
  })

  if (templateKey === 'de8') {
    return [
      mk('Playoffs', 'upper', 'Upper Quarterfinals', 2, 0, 'Upper QF 1', 0, 7, 'Seed 1', 'Seed 8'),
      mk('Playoffs', 'upper', 'Upper Quarterfinals', 2, 1, 'Upper QF 2', 3, 4, 'Seed 4', 'Seed 5'),
      mk('Playoffs', 'upper', 'Upper Quarterfinals', 2, 2, 'Upper QF 3', 1, 6, 'Seed 2', 'Seed 7'),
      mk('Playoffs', 'upper', 'Upper Quarterfinals', 2, 3, 'Upper QF 4', 2, 5, 'Seed 3', 'Seed 6'),
      mk('Playoffs', 'upper', 'Upper Semifinals', 3, 0, 'Upper SF 1', null, null, 'Winner UQF1', 'Winner UQF2'),
      mk('Playoffs', 'upper', 'Upper Semifinals', 3, 1, 'Upper SF 2', null, null, 'Winner UQF3', 'Winner UQF4'),
      mk('Playoffs', 'upper', 'Upper Final', 4, 0, 'Upper Final', null, null, 'Winner USF1', 'Winner USF2'),
      mk('Playoffs', 'lower', 'Lower Round 1', 0, 0, 'Lower R1-1', null, null, 'Loser UQF1', 'Loser UQF2'),
      mk('Playoffs', 'lower', 'Lower Round 1', 0, 1, 'Lower R1-2', null, null, 'Loser UQF3', 'Loser UQF4'),
      mk('Playoffs', 'lower', 'Lower Round 2', 1, 0, 'Lower R2-1', null, null, 'Loser USF2', 'Winner LR1-1'),
      mk('Playoffs', 'lower', 'Lower Round 2', 1, 1, 'Lower R2-2', null, null, 'Loser USF1', 'Winner LR1-2'),
      mk('Playoffs', 'lower', 'Lower Round 3', 2, 0, 'Lower R3', null, null, 'Winner LR2-1', 'Winner LR2-2'),
      mk('Playoffs', 'lower', 'Lower Final', 4, 0, 'Lower Final', null, null, 'Loser UB Final', 'Winner LR3'),
      mk('Playoffs', 'grand_final', 'Grand Final', 10, 0, 'Grand Final', null, null, 'Winner UB Final', 'Winner LB Final'),
    ]
  }
  if (templateKey === 'de4') {
    return [
      mk('Playoffs', 'upper', 'Upper Semifinals', 2, 0, 'Upper SF 1', 0, 3, 'Seed 1', 'Seed 4'),
      mk('Playoffs', 'upper', 'Upper Semifinals', 2, 1, 'Upper SF 2', 1, 2, 'Seed 2', 'Seed 3'),
      mk('Playoffs', 'upper', 'Upper Final', 3, 0, 'Upper Final', null, null, 'Winner USF1', 'Winner USF2'),
      mk('Playoffs', 'lower', 'Lower Round 1', 0, 0, 'Lower R1', null, null, 'Loser USF1', 'Loser USF2'),
      mk('Playoffs', 'lower', 'Lower Final', 3, 0, 'Lower Final', null, null, 'Loser UB Final', 'Winner LR1'),
      mk('Playoffs', 'grand_final', 'Grand Final', 10, 0, 'Grand Final', null, null, 'Winner UB Final', 'Winner LB Final'),
    ]
  }
  if (templateKey === 'se16') {
    return [
      ...Array.from({ length: 8 }, (_, idx) =>
        mk('Playoffs', 'single_elim', 'Round of 16', 1, idx, `R16 #${idx + 1}`, idx * 2, idx * 2 + 1, `Team ${idx * 2 + 1}`, `Team ${idx * 2 + 2}`)
      ),
      ...Array.from({ length: 4 }, (_, idx) =>
        mk('Playoffs', 'single_elim', 'Quarterfinals', 2, idx, `QF ${idx + 1}`, null, null, `Winner R16-${idx * 2 + 1}`, `Winner R16-${idx * 2 + 2}`)
      ),
      mk('Playoffs', 'single_elim', 'Semifinals', 3, 0, 'SF 1', null, null, 'Winner QF1', 'Winner QF2'),
      mk('Playoffs', 'single_elim', 'Semifinals', 3, 1, 'SF 2', null, null, 'Winner QF3', 'Winner QF4'),
      mk('Playoffs', 'grand_final', 'Grand Final', 10, 0, 'Grand Final', null, null, 'Winner SF1', 'Winner SF2'),
    ]
  }
  if (templateKey === 'gsl4') {
    return [
      mk('Group Stage', 'group', 'Opening', 0, 0, 'Opening (A) #1', 0, 3, 'Seed 1', 'Seed 4', 'A'),
      mk('Group Stage', 'group', 'Opening', 0, 1, 'Opening (A) #2', 1, 2, 'Seed 2', 'Seed 3', 'A'),
      mk('Group Stage', 'group', "Winner's", 1, 0, "Winner's (A)", null, null, 'Winner Op1', 'Winner Op2', 'A'),
      mk('Group Stage', 'group', 'Elimination', 1, 1, 'Elimination (A)', null, null, 'Loser Op1', 'Loser Op2', 'A'),
      mk('Group Stage', 'group', 'Decider', 2, 0, 'Decider (A)', null, null, "Loser Winner's", 'Winner Elim', 'A'),
    ]
  }
  // Default: 8-Team Single Elim
  return [
    mk('Playoffs', 'single_elim', 'Quarterfinals', 2, 0, 'QF 1', 0, 7, 'Seed 1', 'Seed 8'),
    mk('Playoffs', 'single_elim', 'Quarterfinals', 2, 1, 'QF 2', 3, 4, 'Seed 4', 'Seed 5'),
    mk('Playoffs', 'single_elim', 'Quarterfinals', 2, 2, 'QF 3', 1, 6, 'Seed 2', 'Seed 7'),
    mk('Playoffs', 'single_elim', 'Quarterfinals', 2, 3, 'QF 4', 2, 5, 'Seed 3', 'Seed 6'),
    mk('Playoffs', 'single_elim', 'Semifinals', 3, 0, 'SF 1', null, null, 'Winner QF1', 'Winner QF2'),
    mk('Playoffs', 'single_elim', 'Semifinals', 3, 1, 'SF 2', null, null, 'Winner QF3', 'Winner QF4'),
    mk('Playoffs', 'grand_final', 'Grand Final', 10, 0, 'Grand Final', null, null, 'Winner SF1', 'Winner SF2'),
  ]
}

export function TournamentFixtureBuilder({
  tournamentId,
  initialMatches,
  stages,
  participatingTeams,
  availableMaps,
  onSynced,
}: {
  tournamentId: string
  initialMatches: FixtureExistingMatch[]
  stages: StageRef[]
  participatingTeams: ParticipatingTeamRef[]
  availableMaps: string[]
  onSynced?: () => void
}) {
  const router = useRouter()
  const stageMap = useMemo(
    () => new Map(stages.map((s) => [s.id, s.name])),
    [stages]
  )
  const stageTypeMap = useMemo(
    () => new Map(stages.map((s) => [s.id, s.stageType])),
    [stages]
  )
  const teamMap = useMemo(
    () => new Map(participatingTeams.map((t) => [t.teamId, t])),
    [participatingTeams]
  )

  const [drafts, setDrafts] = useState<FixtureMatchDraft[]>(() =>
    initialMatches.map((m) => {
      const stageName = (m.stageId && stageMap.get(m.stageId)) || 'Playoffs'
      const bracket = normalizeBracketMetadata({
        title: m.title,
        stageName,
        stageType: m.stageId ? stageTypeMap.get(m.stageId) : null,
        round: m.seriesDetails?.round,
        bracketSide: m.seriesDetails?.bracketSide,
        roundOrder: m.seriesDetails?.roundOrder,
        slotOrder: m.seriesDetails?.slotOrder,
      })
      return {
        localKey: m.id || makeKey(),
        id: m.id,
        stageName,
        groupName: m.groupName ?? m.seriesDetails?.group ?? '',
        title: m.title,
        status:
          m.status === 'live' || m.status === 'completed'
            ? m.status
            : 'scheduled',
        streamUrl: m.streamUrl ?? '',
        teamAId: m.teamAId ?? null,
        teamBId: m.teamBId ?? null,
        teamATbdLabel: m.seriesDetails?.teamATbdLabel ?? '',
        teamBTbdLabel: m.seriesDetails?.teamBTbdLabel ?? '',
        teamAScore: m.teamAScore ?? 0,
        teamBScore: m.teamBScore ?? 0,
        round: bracket.round,
        roundOrder: bracket.roundOrder,
        bracketSide: bracket.bracketSide,
        slotOrder: bracket.slotOrder ?? Math.max(0, m.matchNumber - 1),
        maps: m.seriesDetails?.maps ?? [],
        matchUrl: m.seriesDetails?.matchUrl ?? null,
      }
    })
  )

  const [selectedKey, setSelectedKey] = useState<string | null>(
    drafts[0]?.localKey ?? null
  )
  const [templateKey, setTemplateKey] = useState('de8')
  const [replaceOnSave, setReplaceOnSave] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const selected = drafts.find((d) => d.localKey === selectedKey) ?? null

  function updateDraft(localKey: string, patch: Partial<FixtureMatchDraft>) {
    setDrafts((prev) =>
      prev.map((d) => (d.localKey === localKey ? { ...d, ...patch } : d))
    )
  }

  function applyTemplate() {
    const generated = buildTemplate(templateKey, participatingTeams)
    setDrafts((prev) =>
      replaceOnSave || prev.length === 0 ? generated : [...prev, ...generated]
    )
    setSelectedKey(generated[0]?.localKey ?? null)
    setMsg(
      `Generated ${generated.length} skeleton fixture matches (${replaceOnSave ? 'will replace existing on save' : 'appended'}). Click "Save Fixture Bracket" to persist.`
    )
    setErr(null)
  }

  function addCustomSlot() {
    const item: FixtureMatchDraft = {
      localKey: makeKey(),
      stageName: 'Playoffs',
      groupName: '',
      title: `Series ${drafts.length + 1}`,
      status: 'scheduled',
      streamUrl: '',
      teamAId: null,
      teamBId: null,
      teamATbdLabel: 'TBD',
      teamBTbdLabel: 'TBD',
      teamAScore: 0,
      teamBScore: 0,
      round: 'Quarterfinals',
      roundOrder: 1,
      bracketSide: 'upper',
      slotOrder: drafts.length,
      maps: [],
    }
    setDrafts((prev) => [...prev, item])
    setSelectedKey(item.localKey)
  }

  function advanceWinner(src: FixtureMatchDraft) {
    if (src.status !== 'completed' || src.teamAScore === src.teamBScore) {
      setErr('Mark the match completed with a non-tied score first.')
      return
    }
    const winId = src.teamAScore > src.teamBScore ? src.teamAId : src.teamBId
    const winLabel =
      src.teamAScore > src.teamBScore ? src.teamATbdLabel : src.teamBTbdLabel
    // Find first match in same bracket side (or grand_final) with higher roundOrder and an open slot!
    const nextMatch = drafts
      .filter(
        (d) =>
          d.localKey !== src.localKey &&
          ((d.bracketSide === src.bracketSide &&
            d.roundOrder > src.roundOrder) ||
            (src.bracketSide === 'upper' && d.bracketSide === 'grand_final'))
      )
      .sort((a, b) => a.roundOrder - b.roundOrder || a.slotOrder - b.slotOrder)[0]
    if (!nextMatch) {
      setErr('No later-round fixture slot found to advance into.')
      return
    }
    if (!nextMatch.teamAId && !nextMatch.teamATbdLabel.includes('(Adv)')) {
      updateDraft(nextMatch.localKey, {
        teamAId: winId,
        teamATbdLabel: winId ? '' : `${winLabel || 'Winner'} (Adv)`,
      })
    } else {
      updateDraft(nextMatch.localKey, {
        teamBId: winId,
        teamBTbdLabel: winId ? '' : `${winLabel || 'Winner'} (Adv)`,
      })
    }
    setMsg(`Advanced winner of "${src.title}" → "${nextMatch.title}". Remember to save!`)
    setErr(null)
  }

  async function saveAllFixture() {
    if (drafts.length === 0) return
    setSaving(true)
    setMsg(null)
    setErr(null)
    try {
      const res = await fetch('/api/tournaments/fixture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId,
          replaceExisting: replaceOnSave,
          matches: drafts.map((d) => ({
            ...(d.id && !replaceOnSave ? { id: d.id } : {}),
            stageName: d.stageName || 'Playoffs',
            groupName: d.groupName || null,
            title: d.title || d.round || 'Match',
            status: d.status,
            streamUrl: d.streamUrl || null,
            teamAId: d.teamAId || null,
            teamBId: d.teamBId || null,
            teamAScore: Number(d.teamAScore) || 0,
            teamBScore: Number(d.teamBScore) || 0,
            seriesDetails: {
              maps: d.maps,
              round: d.round || d.title,
              roundOrder: Number(d.roundOrder) || 0,
              bracketSide: d.bracketSide,
              slotOrder: Number(d.slotOrder) || 0,
              group: d.groupName || null,
              teamATbdLabel: d.teamATbdLabel || null,
              teamBTbdLabel: d.teamBTbdLabel || null,
              matchUrl: d.matchUrl || null,
            },
          })),
        }),
      })
      const data = (await res.json()) as {
        error?: string
        matches?: FixtureExistingMatch[]
      }
      if (!res.ok) {
        setErr(data.error ?? 'Failed to save fixture bracket')
        return
      }
      if (data.matches) {
        setDrafts((prev) =>
          prev.map((d, idx) => ({
            ...d,
            id: data.matches?.[idx]?.id ?? d.id,
          }))
        )
      }
      setReplaceOnSave(false)
      setMsg(`Saved ${drafts.length} fixture match slots to database!`)
      router.refresh()
      onSynced?.()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Network error')
    } finally {
      setSaving(false)
    }
  }

  const labelFor = (d: FixtureMatchDraft, side: 'A' | 'B') => {
    const id = side === 'A' ? d.teamAId : d.teamBId
    if (id && teamMap.has(id)) return teamMap.get(id)!.teamName
    return (side === 'A' ? d.teamATbdLabel : d.teamBTbdLabel) || 'TBD'
  }

  // Group into Upper / Lower / Grand Final / Single Elim / Group / Swiss / Play-In columns
  const sections = useMemo(() => {
    const order: { side: FixtureBracketSide; title: string; color: string }[] = [
      { side: 'upper', title: 'Upper Bracket', color: 'text-[#C4B5FD]' },
      { side: 'single_elim', title: 'Single Elim Playoffs', color: 'text-[#C4B5FD]' },
      { side: 'grand_final', title: 'Grand Final', color: 'text-[#FCD34D]' },
      { side: 'lower', title: 'Lower Bracket', color: 'text-[#FCA5A5]' },
      { side: 'third_place', title: '3rd Place', color: 'text-[#E2DCF2]' },
      { side: 'swiss', title: 'Swiss Stage', color: 'text-[#6EE7B7]' },
      { side: 'play_in', title: 'Play-In', color: 'text-[#6EE7B7]' },
      { side: 'group', title: 'Group Stage', color: 'text-[#6EE7B7]' },
    ]
    return order
      .map((sec) => {
        const items = drafts.filter((d) => d.bracketSide === sec.side)
        if (items.length === 0) return null
        const colMap = new Map<string, { order: number; label: string; list: FixtureMatchDraft[] }>()
        for (const it of items) {
          const k = `${it.roundOrder}::${it.groupName || ''}::${it.round}`
          if (!colMap.has(k)) {
            colMap.set(k, {
              order: it.roundOrder,
              label: it.groupName ? `${it.round} (${it.groupName})` : it.round,
              list: [],
            })
          }
          colMap.get(k)!.list.push(it)
        }
        const cols = [...colMap.values()]
          .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
          .map((c) => ({
            ...c,
            list: c.list.sort((a, b) => a.slotOrder - b.slotOrder),
          }))
        return { ...sec, cols }
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
  }, [drafts])

  return (
    <div className="space-y-4 rounded-xl border border-[#24242F] bg-[#0F0F15] p-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E29] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#C4B5FD]" />
            <h3 className="text-sm font-bold text-[#F4F1FA]">
              Tournament Fixture / Bracket Skeleton Builder
            </h3>
            <span className="rounded bg-[#1E1E29] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD]">
              {drafts.length} matches
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#9A96A8]">
            Generate a bracket skeleton or click any match node to edit teams,
            scores, maps, VODs, and advance winners from start to finish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={templateKey}
            onChange={(e) => setTemplateKey(e.target.value)}
            className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-3 py-1.5 text-xs text-[#F4F1FA]"
          >
            <option value="de8">8-Team Double Elim</option>
            <option value="de4">4-Team Double Elim</option>
            <option value="se8">8-Team Single Elim</option>
            <option value="se16">16-Team Single Elim</option>
            <option value="gsl4">4-Team GSL Group (A)</option>
          </select>
          <label className="flex items-center gap-1.5 text-[11px] text-[#9A96A8]">
            <input
              type="checkbox"
              checked={replaceOnSave}
              onChange={(e) => setReplaceOnSave(e.target.checked)}
            />
            Replace existing
          </label>
          <button
            type="button"
            onClick={applyTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9] bg-[#1E1E29] px-3 py-1.5 text-xs font-bold text-[#C4B5FD] hover:bg-[#6B2CD9] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Skeleton
          </button>
          <button
            type="button"
            onClick={addCustomSlot}
            className="inline-flex items-center gap-1 rounded-lg border border-[#24242F] bg-[#16161F] px-3 py-1.5 text-xs font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Slot
          </button>
          <button
            type="button"
            disabled={saving || drafts.length === 0}
            onClick={saveAllFixture}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B2CD9] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Fixture Bracket'}
          </button>
        </div>
      </div>

      {msg && (
        <p className="rounded-lg bg-[#123828] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          {msg}
        </p>
      )}
      {err && (
        <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
          {err}
        </p>
      )}

      {/* Visual Skeleton Bracket Canvas */}
      {drafts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#24242F] bg-[#0B0B10] p-8 text-center text-xs text-[#9A96A8]">
          No bracket fixture slots yet. Pick a template above and click{' '}
          <strong className="text-[#F4F1FA]">Generate Skeleton</strong> (or{' '}
          <strong className="text-[#F4F1FA]">Add Slot</strong>).
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5 overflow-x-auto rounded-xl border border-[#22222E] bg-[#0B0B10] p-4">
            {sections.map((sec) => (
              <div key={sec.side} className="space-y-2.5">
                <p
                  className={`font-mono text-[10px] font-bold tracking-wider uppercase ${sec.color}`}
                >
                  {sec.title}
                </p>
                <div className="flex min-w-max items-stretch gap-5">
                  {sec.cols.map((col, ci) => (
                    <div key={`${col.label}-${ci}`} className="w-[210px] space-y-2">
                      <p className="rounded bg-[#16161F] px-2 py-1 text-center font-mono text-[9px] font-bold tracking-wider text-[#9A96A8] uppercase">
                        {col.label}
                      </p>
                      <div className="flex flex-col justify-around gap-2">
                        {col.list.map((d) => {
                          const isSel = d.localKey === selectedKey
                          const aWon =
                            d.status === 'completed' && d.teamAScore > d.teamBScore
                          const bWon =
                            d.status === 'completed' && d.teamBScore > d.teamAScore
                          return (
                            <button
                              key={d.localKey}
                              type="button"
                              onClick={() => setSelectedKey(d.localKey)}
                              className={`w-full overflow-hidden rounded-lg border text-left text-[11px] transition ${
                                isSel
                                  ? 'border-[#A78BFA] bg-[#211542] ring-1 ring-[#A78BFA]'
                                  : d.bracketSide === 'grand_final'
                                    ? 'border-[#B45309]/60 bg-[#1B1228] hover:border-[#F59E0B]'
                                    : 'border-[#24242F] bg-[#0F0F15] hover:border-[#6B2CD9]'
                              }`}
                            >
                              <div className="flex items-center justify-between border-b border-[#1E1E29] px-2 py-1 font-mono text-[9px] text-[#9A96A8]">
                                <span className="flex items-center gap-1 truncate">
                                  {d.bracketSide === 'grand_final' && (
                                    <Trophy className="h-2.5 w-2.5 text-[#FBBF24]" />
                                  )}
                                  {d.title}
                                </span>
                                <span className="uppercase">{d.status.slice(0, 4)}</span>
                              </div>
                              <div
                                className={`flex items-center justify-between border-b border-[#1E1736] px-2 py-1.5 ${
                                  aWon ? 'bg-[#123828]/60 font-bold text-[#6EE7B7]' : 'text-[#E2DCF2]'
                                }`}
                              >
                                <span className="truncate">{labelFor(d, 'A')}</span>
                                <span className="ml-2 font-mono">{d.teamAScore}</span>
                              </div>
                              <div
                                className={`flex items-center justify-between px-2 py-1.5 ${
                                  bWon ? 'bg-[#123828]/60 font-bold text-[#6EE7B7]' : 'text-[#E2DCF2]'
                                }`}
                              >
                                <span className="truncate">{labelFor(d, 'B')}</span>
                                <span className="ml-2 font-mono">{d.teamBScore}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Right Inspector Editor for Selected Match Slot */}
          {selected && (
            <div className="space-y-3 rounded-xl border border-[#24242F] bg-[#16161F] p-4 text-xs">
              <div className="flex items-center justify-between border-b border-[#22222E] pb-2">
                <h4 className="font-bold text-[#F4F1FA]">Edit Slot: {selected.title}</h4>
                <button
                  type="button"
                  onClick={() => {
                    setDrafts((prev) =>
                      prev.filter((d) => d.localKey !== selected.localKey)
                    )
                    setSelectedKey(null)
                  }}
                  className="rounded border border-[#5C1D2B] bg-[#3A121B] p-1 text-[#FCA5A5]"
                  title="Remove slot"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Stage Name
                  </label>
                  <input
                    value={selected.stageName}
                    onChange={(e) =>
                      updateDraft(selected.localKey, { stageName: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Section
                  </label>
                  <select
                    value={selected.bracketSide}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        bracketSide: e.target.value as FixtureBracketSide,
                      })
                    }
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1.5 text-[#F4F1FA]"
                  >
                    {SIDE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Match Title
                  </label>
                  <input
                    value={selected.title}
                    onChange={(e) =>
                      updateDraft(selected.localKey, { title: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Round Header
                  </label>
                  <input
                    value={selected.round}
                    onChange={(e) =>
                      updateDraft(selected.localKey, { round: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-[#F4F1FA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Round #
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={selected.roundOrder}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        roundOrder: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1.5 font-mono text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Slot #
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={selected.slotOrder}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        slotOrder: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1.5 font-mono text-[#F4F1FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold text-[#9A96A8] uppercase">
                    Group
                  </label>
                  <input
                    value={selected.groupName}
                    onChange={(e) =>
                      updateDraft(selected.localKey, { groupName: e.target.value })
                    }
                    placeholder="A / B"
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1.5 text-[#F4F1FA]"
                  />
                </div>
              </div>

              {/* Team A */}
              <div className="space-y-1.5 rounded-lg border border-[#22222E] bg-[#0F0F15] p-2.5">
                <label className="block text-[10px] font-bold text-[#9A96A8] uppercase">
                  Team A &amp; Score
                </label>
                <div className="grid grid-cols-[minmax(0,1fr)_62px] gap-2">
                  <SearchableSelect
                    value={selected.teamAId ?? ''}
                    onChange={(val) =>
                      updateDraft(selected.localKey, {
                        teamAId: val || null,
                      })
                    }
                    placeholder="— TBD —"
                    className="h-9 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 text-xs text-[#F4F1FA]"
                    options={[
                      { value: '', label: '— TBD / Label —' },
                      ...participatingTeams.map((t) => ({
                        value: t.teamId,
                        label: t.teamName,
                        subtitle: t.teamTag,
                        keywords: `${t.teamName} ${t.teamTag}`,
                      })),
                    ]}
                  />
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={selected.teamAScore}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        teamAScore: Number(e.target.value) || 0,
                      })
                    }
                    className="rounded-lg border border-[#6B2CD9] bg-[#0B0B10] px-2 text-center font-mono font-bold text-[#F4F1FA]"
                  />
                </div>
                {!selected.teamAId && (
                  <input
                    value={selected.teamATbdLabel}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        teamATbdLabel: e.target.value,
                      })
                    }
                    placeholder="Placeholder label (e.g. Winner UQF1)"
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 text-[11px] text-[#F4F1FA]"
                  />
                )}
              </div>

              {/* Team B */}
              <div className="space-y-1.5 rounded-lg border border-[#22222E] bg-[#0F0F15] p-2.5">
                <label className="block text-[10px] font-bold text-[#9A96A8] uppercase">
                  Team B &amp; Score
                </label>
                <div className="grid grid-cols-[minmax(0,1fr)_62px] gap-2">
                  <SearchableSelect
                    value={selected.teamBId ?? ''}
                    onChange={(val) =>
                      updateDraft(selected.localKey, {
                        teamBId: val || null,
                      })
                    }
                    placeholder="— TBD —"
                    className="h-9 rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 text-xs text-[#F4F1FA]"
                    options={[
                      { value: '', label: '— TBD / Label —' },
                      ...participatingTeams.map((t) => ({
                        value: t.teamId,
                        label: t.teamName,
                        subtitle: t.teamTag,
                        keywords: `${t.teamName} ${t.teamTag}`,
                      })),
                    ]}
                  />
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={selected.teamBScore}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        teamBScore: Number(e.target.value) || 0,
                      })
                    }
                    className="rounded-lg border border-[#6B2CD9] bg-[#0B0B10] px-2 text-center font-mono font-bold text-[#F4F1FA]"
                  />
                </div>
                {!selected.teamBId && (
                  <input
                    value={selected.teamBTbdLabel}
                    onChange={(e) =>
                      updateDraft(selected.localKey, {
                        teamBTbdLabel: e.target.value,
                      })
                    }
                    placeholder="Placeholder label (e.g. Winner UQF2)"
                    className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2 py-1 text-[11px] text-[#F4F1FA]"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selected.status}
                  onChange={(e) =>
                    updateDraft(selected.localKey, {
                      status: e.target.value as 'scheduled' | 'live' | 'completed',
                    })
                  }
                  className="rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-[#F4F1FA]"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                </select>
                <button
                  type="button"
                  onClick={() => advanceWinner(selected)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#1E6B4B] bg-[#123828] px-2.5 py-1.5 font-bold text-[#6EE7B7] hover:bg-[#194d38]"
                >
                  Advance Winner <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <input
                type="url"
                value={selected.streamUrl}
                onChange={(e) =>
                  updateDraft(selected.localKey, { streamUrl: e.target.value })
                }
                placeholder="YouTube VOD URL (optional)"
                className="w-full rounded-lg border border-[#24242F] bg-[#0B0B10] px-2.5 py-1.5 text-[11px] text-[#F4F1FA]"
              />

              {/* Quick Per-Map Scores */}
              <div className="space-y-1.5 border-t border-[#22222E] pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#C4B5FD] uppercase">
                    Map Scores ({selected.maps.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft(selected.localKey, {
                        maps: [
                          ...selected.maps,
                          {
                            map:
                              availableMaps[
                                selected.maps.length % Math.max(availableMaps.length, 1)
                              ] ?? 'Ascent',
                            teamA: 13,
                            teamB: 9,
                          },
                        ],
                      })
                    }
                    className="rounded border border-[#24242F] bg-[#0F0F15] px-2 py-0.5 text-[10px] font-bold text-[#F4F1FA]"
                  >
                    + Map
                  </button>
                </div>
                {selected.maps.map((mp, idx) => (
                  <div key={idx} className="grid grid-cols-[minmax(0,1fr)_48px_48px_24px] gap-1.5">
                    <input
                      value={mp.map}
                      onChange={(e) => {
                        const next = [...selected.maps]
                        next[idx] = { ...mp, map: e.target.value }
                        updateDraft(selected.localKey, { maps: next })
                      }}
                      className="rounded border border-[#24242F] bg-[#0B0B10] px-2 py-1 text-[11px] text-[#F4F1FA]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={mp.teamA}
                      onChange={(e) => {
                        const next = [...selected.maps]
                        next[idx] = { ...mp, teamA: Number(e.target.value) || 0 }
                        updateDraft(selected.localKey, { maps: next })
                      }}
                      className="rounded border border-[#24242F] bg-[#0B0B10] px-1 text-center font-mono text-[11px] text-[#F4F1FA]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={mp.teamB}
                      onChange={(e) => {
                        const next = [...selected.maps]
                        next[idx] = { ...mp, teamB: Number(e.target.value) || 0 }
                        updateDraft(selected.localKey, { maps: next })
                      }}
                      className="rounded border border-[#24242F] bg-[#0B0B10] px-1 text-center font-mono text-[11px] text-[#F4F1FA]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(selected.localKey, {
                          maps: selected.maps.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded bg-[#3A121B] text-[#FCA5A5]"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              {selected.status === 'completed' && selected.teamAScore !== selected.teamBScore && (
                <p className="flex items-center gap-1 text-[10px] text-[#6EE7B7]">
                  <CheckCircle2 className="h-3 w-3" />
                  Winner:{' '}
                  <strong>
                    {selected.teamAScore > selected.teamBScore
                      ? labelFor(selected, 'A')
                      : labelFor(selected, 'B')}
                  </strong>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
