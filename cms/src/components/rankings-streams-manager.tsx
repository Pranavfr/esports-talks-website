'use client'

import { useState } from 'react'
import { BarChart3, Plus, Radio, Trash2 } from 'lucide-react'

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
}: {
  games: GameOption[]
  teams: TeamOption[]
  players: PlayerOption[]
  tournaments: TournamentOption[]
  initialRankings: RankingSnapshotItem[]
  initialStreams: LiveStreamItem[]
}) {
  // Rankings state
  const [rankings, setRankings] = useState(initialRankings)
  const [gameId, setGameId] = useState(games[0]?.id ?? '')
  const [boardType, setBoardType] = useState<'teams' | 'players'>('teams')
  const [circuitName, setCircuitName] = useState('ET Power Index')
  const [snapshotLabel, setSnapshotLabel] = useState('Week 1 · Dec 2026')
  const [decayPercent, setDecayPercent] = useState(75)
  const [rows, setRows] = useState<DraftEntryRow[]>([
    { teamId: '', playerId: '', rank: 1, previousRank: '', points: 1000, eventsCount: 3 },
  ])
  const [rankMsg, setRankMsg] = useState<string | null>(null)
  const [savingRank, setSavingRank] = useState(false)

  // Live Streams state
  const [streams, setStreams] = useState(initialStreams)
  const [streamTitle, setStreamTitle] = useState('')
  const [streamTournamentId, setStreamTournamentId] = useState('')
  const [platform, setPlatform] = useState<'youtube' | 'twitch' | 'kick' | 'loco'>('youtube')
  const [channelName, setChannelName] = useState('')
  const [embedUrl, setEmbedUrl] = useState('')
  const [streamUrl, setStreamUrl] = useState('')
  const [isOfficial, setIsOfficial] = useState(true)
  const [isLive, setIsLive] = useState(true)
  const [currentViewers, setCurrentViewers] = useState(0)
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
      setRankMsg('Ranking snapshot published!')
    } finally {
      setSavingRank(false)
    }
  }

  async function onSaveStream(e: React.FormEvent) {
    e.preventDefault()
    setStreamMsg(null)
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
    setStreamMsg('Live stream published!')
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
    <div className="space-y-8">
      {/* Publish Rankings Snapshot */}
      <form
        onSubmit={onPublishRanking}
        className="space-y-4 rounded-2xl border border-[#3B315E] bg-[#130F21] p-6 shadow-sm"
      >
        <div className="flex items-center gap-2 border-b border-[#231B3B] pb-3">
          <BarChart3 className="h-4 w-4 text-[#C4B5FD]" />
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            Publish Ranking Snapshot (Official Circuit / ET Power Index)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <select
            value={gameId}
            onChange={(e) => setGameId(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          >
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <select
            value={boardType}
            onChange={(e) =>
              setBoardType(e.target.value as 'teams' | 'players')
            }
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          >
            <option value="teams">Teams Leaderboard</option>
            <option value="players">Players Leaderboard</option>
          </select>
          <input
            required
            placeholder="Circuit (e.g. ET Power Index)"
            value={circuitName}
            onChange={(e) => setCircuitName(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            required
            placeholder="Label (e.g. Q4 Split)"
            value={snapshotLabel}
            onChange={(e) => setSnapshotLabel(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={decayPercent}
            onChange={(e) => setDecayPercent(Number(e.target.value))}
            placeholder="Decay %"
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
        </div>

        <div className="space-y-2">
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
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
              />
              {boardType === 'teams' ? (
                <select
                  value={row.teamId}
                  onChange={(e) => {
                    const next = [...rows]
                    next[idx] = { ...row, teamId: e.target.value }
                    setRows(next)
                  }}
                  className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
                >
                  <option value="">Select Team...</option>
                  {gameTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} [{t.tag}]
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={row.playerId}
                  onChange={(e) => {
                    const next = [...rows]
                    next[idx] = { ...row, playerId: e.target.value }
                    setRows(next)
                  }}
                  className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
                >
                  <option value="">Select Player...</option>
                  {gamePlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.ign}
                    </option>
                  ))}
                </select>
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
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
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
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
              />
              <button
                type="button"
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                className="rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-2.5 py-2 text-xs font-semibold text-[#FCA5A5]"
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
                  points: Math.max(0, (prev[prev.length - 1]?.points ?? 500) - 50),
                  eventsCount: 3,
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#3B315E] bg-[#1A142D] px-3 py-1.5 text-xs font-semibold text-[#F4F1FA]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Row
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={savingRank}
            className="rounded-xl bg-[#6B2CD9] px-5 py-2 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {savingRank ? 'Publishing...' : 'Publish Ranking Snapshot'}
          </button>
          {rankMsg && <span className="text-xs text-[#C4B5FD]">{rankMsg}</span>}
        </div>
      </form>

      {/* Published Snapshots List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rankings.map((snap) => (
          <div
            key={snap.id}
            className="space-y-2 rounded-xl border border-[#3B315E] bg-[#130F21] p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-[#F4F1FA]">
                  {snap.gameName} · {snap.circuitName}
                </p>
                <p className="text-xs text-[#A79EC2]">
                  {snap.snapshotLabel} ({snap.boardType})
                </p>
              </div>
              {snap.isLatest && (
                <span className="rounded bg-[#123828] px-2 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                  LIVE BOARD
                </span>
              )}
            </div>
            <div className="space-y-1 text-xs">
              {snap.entries.slice(0, 5).map((e) => (
                <div
                  key={e.id}
                  className="flex justify-between rounded bg-[#171228] px-2.5 py-1"
                >
                  <span>
                    #{e.rank} {e.teamName ?? e.playerIgn ?? 'Entry'}
                  </span>
                  <strong className="text-[#C4B5FD]">{e.points} pts</strong>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Live Streams Manager */}
      <div className="space-y-4 rounded-2xl border border-[#3B315E] bg-[#130F21] p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-[#231B3B] pb-3">
          <Radio className="h-4 w-4 text-[#FCA5A5]" />
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            Live Tournament Broadcast Streams ({streams.length})
          </h2>
        </div>

        <form onSubmit={onSaveStream} className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            required
            placeholder="Stream Title (e.g. BGIS 2026 Grand Finals Day 1)"
            value={streamTitle}
            onChange={(e) => setStreamTitle(e.target.value)}
            className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <select
            value={streamTournamentId}
            onChange={(e) => setStreamTournamentId(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          >
            <option value="">Link Tournament (optional)</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={platform}
            onChange={(e) =>
              setPlatform(
                e.target.value as 'youtube' | 'twitch' | 'kick' | 'loco'
              )
            }
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          >
            <option value="youtube">YouTube</option>
            <option value="twitch">Twitch</option>
            <option value="kick">Kick</option>
            <option value="loco">Loco</option>
          </select>
          <input
            required
            placeholder="Channel Name"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            type="number"
            min={0}
            value={currentViewers}
            onChange={(e) => setCurrentViewers(Number(e.target.value))}
            placeholder="Current Viewers"
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            required
            type="url"
            placeholder="Embed URL (https://www.youtube.com/embed/...)"
            value={embedUrl}
            onChange={(e) => setEmbedUrl(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            required
            type="url"
            placeholder="Watch URL (https://youtube.com/watch?v=...)"
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <div className="flex items-center gap-4 text-xs text-[#F4F1FA]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isOfficial}
                onChange={(e) => setIsOfficial(e.target.checked)}
              />
              Official
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isLive}
                onChange={(e) => setIsLive(e.target.checked)}
              />
              Live Now
            </label>
          </div>
          <div className="md:col-span-3 flex items-center gap-3">
            <button
              type="submit"
              className="rounded-xl bg-[#6B2CD9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              Add Live Stream
            </button>
            {streamMsg && (
              <span className="text-xs text-[#C4B5FD]">{streamMsg}</span>
            )}
          </div>
        </form>

        <div className="space-y-2">
          {streams.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3B315E] bg-[#171228] px-3 py-2.5 text-xs"
            >
              <div>
                <p className="font-bold text-[#F4F1FA]">{s.title}</p>
                <p className="text-[#A79EC2]">
                  {s.platform.toUpperCase()} · {s.channelName}
                  {s.tournamentName ? ` · ${s.tournamentName}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleStreamLive(s)}
                  className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                    s.isLive
                      ? 'bg-[#3A121B] text-[#FCA5A5]'
                      : 'bg-[#1A142D] text-[#A79EC2]'
                  }`}
                >
                  {s.isLive ? '● LIVE (Click to End)' : 'Offline'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteStream(s.id)}
                  className="rounded border border-[#5C1D2B] bg-[#3A121B] p-1 text-[#FCA5A5]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
