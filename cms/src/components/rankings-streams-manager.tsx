'use client'

import { useState } from 'react'
import { BarChart3, Plus, Radio, Trash2 } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { SearchableSelect } from '@/components/ui/searchable-select'

interface GameOption {
  id: string
  shortName: string
  name: string
}

interface TeamOption {
  id: string
  name: string
  tag: string
  gameId: string
}

interface PlayerOption {
  id: string
  ign: string
  gameId: string
}

interface TournamentOption {
  id: string
  name: string
}

interface RankingSnapshotItem {
  id: string
  gameName: string
  boardType: string
  circuitName: string
  snapshotLabel: string
  decayPercent: number | null
  isLatest: boolean
  entries: {
    id: string
    rank: number
    previousRank: number | null
    points: number
    eventsCount: number
    teamName: string | null
    playerIgn: string | null
  }[]
}

interface LiveStreamItem {
  id: string
  tournamentId: string | null
  tournamentName: string | null
  title: string
  platform: string
  channelName: string
  embedUrl: string
  streamUrl: string
  isOfficial: boolean
  isLive: boolean
  currentViewers: number
  peakViewers: number
}

interface DraftEntryRow {
  teamId: string
  playerId: string
  rank: number
  previousRank: string
  points: number
  eventsCount: number
}

export function RankingsStreamsManager({
  games,
  teams,
  players,
  tournaments,
  initialRankings,
  initialStreams,
  canDelete = false,
}: {
  games: GameOption[]
  teams: TeamOption[]
  players: PlayerOption[]
  tournaments: TournamentOption[]
  initialRankings: RankingSnapshotItem[]
  initialStreams: LiveStreamItem[]
  canDelete?: boolean
}) {
  const [activeTab, setActiveTab] = useState<'rankings' | 'streams'>('rankings')

  // Rankings state
  const [rankings, setRankings] = useState(initialRankings)
  const [rankModalOpen, setRankModalOpen] = useState(false)
  const [gameId, setGameId] = useState(games[0]?.id ?? '')
  const [boardType, setBoardType] = useState<'teams' | 'players'>('teams')
  const [circuitName, setCircuitName] = useState('ET Power Index')
  const [snapshotLabel, setSnapshotLabel] = useState('Week 1 · Dec 2026')
  const [decayPercent, setDecayPercent] = useState(75)
  const [rows, setRows] = useState<DraftEntryRow[]>([
    {
      teamId: '',
      playerId: '',
      rank: 1,
      previousRank: '',
      points: 1000,
      eventsCount: 3,
    },
  ])
  const [rankMsg, setRankMsg] = useState<string | null>(null)
  const [savingRank, setSavingRank] = useState(false)

  // Live Streams state
  const [streams, setStreams] = useState(initialStreams)
  const [streamModalOpen, setStreamModalOpen] = useState(false)
  const [streamTitle, setStreamTitle] = useState('')
  const [streamTournamentId, setStreamTournamentId] = useState('')
  const [platform, setPlatform] = useState<
    'youtube' | 'twitch' | 'kick' | 'loco'
  >('youtube')
  const [channelName, setChannelName] = useState('')
  const [embedUrl, setEmbedUrl] = useState('')
  const [streamUrl, setStreamUrl] = useState('')
  const [isOfficial, setIsOfficial] = useState(true)
  const [isLive, setIsLive] = useState(true)
  const [currentViewers, setCurrentViewers] = useState(0)
  const [savingStream, setSavingStream] = useState(false)
  const [streamMsg, setStreamMsg] = useState<string | null>(null)

  const gameTeams = teams.filter((t) => t.gameId === gameId)
  const gamePlayers = players.filter((p) => p.gameId === gameId)

  async function onPublishRanking(e: React.FormEvent) {
    e.preventDefault()
    setSavingRank(true)
    setRankMsg(null)
    try {
      const payloadEntries = rows
        .map((r) => ({
          teamId: boardType === 'teams' ? r.teamId || null : null,
          playerId: boardType === 'players' ? r.playerId || null : null,
          rank: Number(r.rank),
          previousRank: r.previousRank ? Number(r.previousRank) : null,
          points: Number(r.points),
          eventsCount: Number(r.eventsCount),
        }))
        .filter((e) => (boardType === 'teams' ? e.teamId : e.playerId))

      const res = await fetch('/api/rankings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId,
          boardType,
          circuitName,
          snapshotLabel,
          decayPercent: Number(decayPercent),
          entries: payloadEntries,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setRankMsg(data.error ?? 'Failed to publish snapshot')
        return
      }
      const listRes = await fetch('/api/rankings')
      const listData = (await listRes.json()) as {
        rankings?: RankingSnapshotItem[]
      }
      if (listData.rankings) setRankings(listData.rankings)
      setRankModalOpen(false)
    } finally {
      setSavingRank(false)
    }
  }

  async function onSaveStream(e: React.FormEvent) {
    e.preventDefault()
    setSavingStream(true)
    setStreamMsg(null)
    try {
      const res = await fetch('/api/streams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId: streamTournamentId || null,
          title: streamTitle,
          platform,
          channelName,
          embedUrl,
          streamUrl,
          isOfficial,
          isLive,
          currentViewers: Number(currentViewers) || 0,
          peakViewers: Number(currentViewers) || 0,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setStreamMsg(data.error ?? 'Failed to add stream')
        return
      }
      const listRes = await fetch('/api/streams')
      const listData = (await listRes.json()) as { streams?: LiveStreamItem[] }
      if (listData.streams) setStreams(listData.streams)
      setStreamTitle('')
      setChannelName('')
      setEmbedUrl('')
      setStreamUrl('')
      setStreamModalOpen(false)
    } finally {
      setSavingStream(false)
    }
  }

  async function onToggleStreamLive(s: LiveStreamItem) {
    const res = await fetch('/api/streams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: s.id,
        tournamentId: s.tournamentId,
        title: s.title,
        platform: s.platform,
        channelName: s.channelName,
        embedUrl: s.embedUrl,
        streamUrl: s.streamUrl,
        isOfficial: s.isOfficial,
        isLive: !s.isLive,
        currentViewers: s.currentViewers,
        peakViewers: s.peakViewers,
      }),
    })
    if (res.ok) {
      setStreams((prev) =>
        prev.map((item) =>
          item.id === s.id ? { ...item, isLive: !item.isLive } : item
        )
      )
    }
  }

  async function onDeleteStream(id: string) {
    const res = await fetch(`/api/streams?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) setStreams((prev) => prev.filter((s) => s.id !== id))
  }

  return (
    <div className="space-y-6">
      {/* Tab Bar + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] px-6 py-2">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('rankings')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'rankings'
                ? 'text-[#F4F1FA]'
                : 'text-[#A79EC2] hover:text-[#F4F1FA]'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Rankings Snapshots</span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'rankings'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'bg-[#1A142D] text-[#A79EC2]'
              }`}
            >
              {rankings.length}
            </span>
            {activeTab === 'rankings' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('streams')}
            className={`relative flex h-14 items-center gap-2 text-sm font-semibold transition ${
              activeTab === 'streams'
                ? 'text-[#F4F1FA]'
                : 'text-[#A79EC2] hover:text-[#F4F1FA]'
            }`}
          >
            <Radio className="h-4 w-4" />
            <span>Live Broadcast Streams</span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'streams'
                  ? 'bg-[#6B2CD9] text-white'
                  : 'bg-[#1A142D] text-[#A79EC2]'
              }`}
            >
              {streams.length}
            </span>
            {activeTab === 'streams' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6B2CD9]" />
            )}
          </button>
        </div>

        <div className="py-2">
          {activeTab === 'rankings' ? (
            <button
              type="button"
              onClick={() => {
                setRankMsg(null)
                setRankModalOpen(true)
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
            >
              <Plus className="h-4 w-4" />
              <span>Publish Snapshot</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStreamMsg(null)
                setStreamModalOpen(true)
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 text-xs font-semibold text-white transition hover:bg-[#5A22BD]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Live Stream</span>
            </button>
          )}
        </div>
      </div>

      {/* Rankings Grid */}
      {activeTab === 'rankings' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {rankings.map((snap) => (
            <div
              key={snap.id}
              className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#3B315E] pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F4F1FA]">
                    {snap.gameName} · {snap.circuitName}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A79EC2]">
                    {snap.snapshotLabel} · {snap.boardType}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {snap.isLatest && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#123828] px-2.5 py-1 text-xs font-semibold text-[#6EE7B7]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6EE7B7]" />
                      LIVE BOARD
                    </span>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Permanently delete ranking snapshot "${snap.gameName} · ${snap.circuitName} (${snap.snapshotLabel})"?`)) return
                        const res = await fetch(`/api/rankings?id=${encodeURIComponent(snap.id)}`, { method: 'DELETE' })
                        if (res.ok) {
                          setRankings((prev) => prev.filter((item) => item.id !== snap.id))
                        } else {
                          const data = (await res.json().catch(() => ({}))) as { error?: string }
                          alert(data.error ?? 'Failed to delete ranking snapshot')
                        }
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7F1D1D] bg-[#3A121B] px-2.5 text-[11px] font-semibold text-[#FCA5A5] transition hover:bg-[#5B1A29]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                {snap.entries.slice(0, 6).map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 py-2"
                  >
                    <span className="font-semibold text-[#F4F1FA]">
                      <span className="mr-2 font-mono text-[#A79EC2]">
                        #{e.rank}
                      </span>
                      {e.teamName ?? e.playerIgn ?? 'Entry'}
                    </span>
                    <span className="font-mono font-bold text-[#C4B5FD]">
                      {e.points} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Streams List */}
      {activeTab === 'streams' && (
        <div className="space-y-3">
          {streams.length === 0 ? (
            <div className="rounded-xl border border-[#3B315E] bg-[#130F21] p-10 text-center text-sm text-[#A79EC2]">
              No broadcast streams added yet.
            </div>
          ) : (
            streams.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#1A142D] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#C4B5FD]">
                      {s.platform}
                    </span>
                    <p className="font-display text-base font-bold text-[#F4F1FA]">
                      {s.title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-[#A79EC2]">
                    {s.channelName}
                    {s.tournamentName ? ` · ${s.tournamentName}` : ''} ·{' '}
                    {s.currentViewers.toLocaleString('en-IN')} viewers
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleStreamLive(s)}
                    className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition ${
                      s.isLive
                        ? 'bg-[#FFC93C] text-[#231048]'
                        : 'border border-[#3B315E] bg-[#0B0816] text-[#A79EC2]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        s.isLive ? 'bg-[#231048]' : 'bg-[#A79EC2]'
                      }`}
                    />
                    {s.isLive ? 'LIVE (Click to End)' : 'Offline'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteStream(s.id)}
                    aria-label={`Delete ${s.title}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#3A121B] text-[#FCA5A5] transition hover:bg-[#B3223A] hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Publish Ranking Snapshot Modal */}
      <ModalDialog
        open={rankModalOpen}
        onClose={() => setRankModalOpen(false)}
        title="Publish Ranking Snapshot"
        subtitle="Official Circuit or ET Power Index leaderboard snapshot."
        maxWidth="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRankModalOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="publish-ranking-form"
              disabled={savingRank}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingRank ? 'Publishing...' : 'Publish Snapshot'}
            </button>
          </>
        }
      >
        <form
          id="publish-ranking-form"
          onSubmit={onPublishRanking}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SearchableSelect
              value={gameId}
              onChange={setGameId}
              ariaLabel="Select game"
              searchPlaceholder="Search game..."
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              options={games.map((g) => ({
                value: g.id,
                label: g.shortName,
                subtitle: g.name,
                keywords: `${g.shortName} ${g.name}`,
              }))}
            />
            <select
              value={boardType}
              onChange={(e) =>
                setBoardType(e.target.value as 'teams' | 'players')
              }
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            >
              <option value="teams">Teams</option>
              <option value="players">Players</option>
            </select>
            <input
              required
              placeholder="Circuit Name"
              value={circuitName}
              onChange={(e) => setCircuitName(e.target.value)}
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
            <input
              required
              placeholder="Snapshot Label"
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={decayPercent}
              onChange={(e) => setDecayPercent(Number(e.target.value))}
              placeholder="Decay %"
              className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="space-y-2.5 rounded-lg border border-[#3B315E] bg-[#1A142D] p-3.5">
            {rows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 gap-2 md:grid-cols-6"
              >
                <input
                  type="number"
                  min={1}
                  value={row.rank}
                  onChange={(e) => {
                    const next = [...rows]
                    next[idx] = { ...row, rank: Number(e.target.value) }
                    setRows(next)
                  }}
                  placeholder="Rank #"
                  className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2.5 font-mono text-xs text-[#F4F1FA]"
                />
                {boardType === 'teams' ? (
                  <div className="md:col-span-2">
                    <SearchableSelect
                      value={row.teamId}
                      onChange={(tid) => {
                        const next = [...rows]
                        next[idx] = { ...row, teamId: tid }
                        setRows(next)
                      }}
                      ariaLabel="Select team"
                      searchPlaceholder="Search team name or tag..."
                      className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2.5 text-xs text-[#F4F1FA]"
                      options={[
                        { value: '', label: 'Select Team...' },
                        ...gameTeams.map((t) => ({
                          value: t.id,
                          label: t.name,
                          subtitle: t.tag,
                          keywords: `${t.name} ${t.tag}`,
                        })),
                      ]}
                    />
                  </div>
                ) : (
                  <div className="md:col-span-2">
                    <SearchableSelect
                      value={row.playerId}
                      onChange={(pid) => {
                        const next = [...rows]
                        next[idx] = { ...row, playerId: pid }
                        setRows(next)
                      }}
                      ariaLabel="Select player"
                      searchPlaceholder="Search player IGN..."
                      className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2.5 text-xs text-[#F4F1FA]"
                      options={[
                        { value: '', label: 'Select Player...' },
                        ...gamePlayers.map((p) => ({
                          value: p.id,
                          label: p.ign,
                        })),
                      ]}
                    />
                  </div>
                )}
                <input
                  type="number"
                  min={0}
                  value={row.points}
                  onChange={(e) => {
                    const next = [...rows]
                    next[idx] = { ...row, points: Number(e.target.value) }
                    setRows(next)
                  }}
                  placeholder="Points"
                  className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2.5 font-mono text-xs text-[#F4F1FA]"
                />
                <input
                  type="number"
                  min={0}
                  value={row.eventsCount}
                  onChange={(e) => {
                    const next = [...rows]
                    next[idx] = { ...row, eventsCount: Number(e.target.value) }
                    setRows(next)
                  }}
                  placeholder="Events"
                  className="h-10 rounded-lg border border-[#4C4075] bg-[#0B0816] px-2.5 font-mono text-xs text-[#F4F1FA]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setRows((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="h-10 rounded-lg bg-[#3A121B] px-2.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#B3223A] hover:text-white"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setRows((prev) => [
                  ...prev,
                  {
                    teamId: '',
                    playerId: '',
                    rank: prev.length + 1,
                    previousRank: '',
                    points: Math.max(
                      0,
                      (prev[prev.length - 1]?.points ?? 500) - 50
                    ),
                    eventsCount: 3,
                  },
                ])
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-xs font-semibold text-[#F4F1FA]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Row</span>
            </button>
          </div>

          {rankMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {rankMsg}
            </p>
          )}
        </form>
      </ModalDialog>

      {/* Add Live Stream Modal */}
      <ModalDialog
        open={streamModalOpen}
        onClose={() => setStreamModalOpen(false)}
        title="Add Tournament Broadcast Stream"
        subtitle="Link YouTube, Twitch, Kick, or Loco streams to live tournaments."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStreamModalOpen(false)}
              className="h-11 rounded-lg border border-[#3B315E] bg-[#0B0816] px-5 text-sm font-semibold text-[#F4F1FA] hover:border-[#6B2CD9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-stream-form"
              disabled={savingStream}
              className="h-11 rounded-lg bg-[#6B2CD9] px-5 text-sm font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-60"
            >
              {savingStream ? 'Adding...' : 'Add Live Stream'}
            </button>
          </>
        }
      >
        <form id="add-stream-form" onSubmit={onSaveStream} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Stream Title
            </label>
            <input
              required
              placeholder="BGIS 2026 Grand Finals Day 1"
              value={streamTitle}
              onChange={(e) => setStreamTitle(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Tournament (Optional)
              </label>
              <SearchableSelect
                value={streamTournamentId}
                onChange={setStreamTournamentId}
                ariaLabel="Select tournament"
                searchPlaceholder="Search tournament..."
                className="h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
                options={[
                  { value: '', label: 'None' },
                  ...tournaments.map((t) => ({
                    value: t.id,
                    label: t.name,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) =>
                  setPlatform(
                    e.target.value as 'youtube' | 'twitch' | 'kick' | 'loco'
                  )
                }
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]"
              >
                <option value="youtube">YouTube</option>
                <option value="twitch">Twitch</option>
                <option value="kick">Kick</option>
                <option value="loco">Loco</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Channel Name
              </label>
              <input
                required
                placeholder="e.g. KRAFTON India Esports"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
                Current Viewers
              </label>
              <input
                type="number"
                min={0}
                value={currentViewers}
                onChange={(e) => setCurrentViewers(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 font-mono text-sm text-[#F4F1FA]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Embed URL
            </label>
            <input
              required
              type="url"
              placeholder="https://www.youtube.com/embed/..."
              value={embedUrl}
              onChange={(e) => setEmbedUrl(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-[#A79EC2]">
              Watch URL
            </label>
            <input
              required
              type="url"
              placeholder="https://youtube.com/watch?v=..."
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3.5 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="flex items-center gap-6 text-sm text-[#F4F1FA]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isOfficial}
                onChange={(e) => setIsOfficial(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              Official
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isLive}
                onChange={(e) => setIsLive(e.target.checked)}
                className="h-4 w-4 accent-[#6B2CD9]"
              />
              Live Now
            </label>
          </div>

          {streamMsg && (
            <p className="rounded-lg bg-[#3A121B] px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {streamMsg}
            </p>
          )}
        </form>
      </ModalDialog>
    </div>
  )
}
