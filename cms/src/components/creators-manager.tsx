'use client'

import { useState } from 'react'
import { Archive, Pencil, Plus, Sparkles } from 'lucide-react'
import type { SocialProfiles } from '@esportstalks/backend'
import { ImageUploadField } from './image-upload-field'
import { SocialIconsRow, SocialLinksFields } from './social-links-fields'

const CREATOR_CATEGORIES = [
  'Content Creator',
  'Streamer',
  'YouTuber',
  'Coach / Analyst',
  'Caster',
] as const

interface OrgOption {
  id: string
  name: string
  shortCode: string
}

interface GameOption {
  id: string
  shortName: string
  name: string
}

interface CreatorItem {
  id: string
  orgId: string | null
  orgName: string | null
  orgShortCode: string | null
  primaryGameId: string | null
  gameName: string
  name: string
  realName: string | null
  category: string
  nationality: string
  photoUrl: string | null
  bio: string | null
  socials: SocialProfiles
  status: string
  sourceUrl: string | null
}

export function CreatorsManager({
  initialCreators,
  orgs,
  games,
}: {
  initialCreators: CreatorItem[]
  orgs: OrgOption[]
  games: GameOption[]
}) {
  const [creators, setCreators] = useState(initialCreators)
  const [filterOrgId, setFilterOrgId] = useState<string>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [realName, setRealName] = useState('')
  const [orgId, setOrgId] = useState<string>(orgs[0]?.id ?? '')
  const [primaryGameId, setPrimaryGameId] = useState<string>('')
  const [category, setCategory] = useState<string>('Content Creator')
  const [nationality, setNationality] = useState('India')
  const [photoUrl, setPhotoUrl] = useState('')
  const [bio, setBio] = useState('')
  const [socials, setSocials] = useState<SocialProfiles>({})
  const [status, setStatus] = useState<'active' | 'former' | 'hiatus'>('active')
  const [sourceUrl, setSourceUrl] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function resetForm() {
    setEditingId(null)
    setName('')
    setRealName('')
    setOrgId(orgs[0]?.id ?? '')
    setPrimaryGameId('')
    setCategory('Content Creator')
    setNationality('India')
    setPhotoUrl('')
    setBio('')
    setSocials({})
    setStatus('active')
    setSourceUrl('')
    setMsg(null)
    setErrorMsg(null)
  }

  function startEdit(c: CreatorItem) {
    setEditingId(c.id)
    setName(c.name)
    setRealName(c.realName ?? '')
    setOrgId(c.orgId ?? '')
    setPrimaryGameId(c.primaryGameId ?? '')
    setCategory(c.category)
    setNationality(c.nationality || 'India')
    setPhotoUrl(c.photoUrl ?? '')
    setBio(c.bio ?? '')
    setSocials(c.socials ?? {})
    setStatus((c.status as 'active' | 'former' | 'hiatus') ?? 'active')
    setSourceUrl(c.sourceUrl ?? '')
    setMsg(null)
    setErrorMsg(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/creators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          orgId: orgId || null,
          primaryGameId: primaryGameId || null,
          name,
          realName: realName || null,
          category,
          nationality,
          photoUrl: photoUrl || null,
          bio: bio || null,
          socials,
          status,
          sourceUrl: sourceUrl || null,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to save creator')
        return
      }
      const listRes = await fetch('/api/creators')
      const listData = (await listRes.json()) as { creators?: CreatorItem[] }
      if (listData.creators) setCreators(listData.creators)
      setMsg(
        editingId
          ? `Updated ${name}!`
          : `Added ${name} to Content Creators!`
      )
      if (!editingId) resetForm()
    } finally {
      setSaving(false)
    }
  }

  async function onArchive(c: CreatorItem) {
    if (!confirm(`Archive ${c.name}? You can restore later if needed.`)) return
    const res = await fetch('/api/archive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType: 'creator', id: c.id }),
    })
    if (res.ok) {
      setCreators((prev) => prev.filter((item) => item.id !== c.id))
      if (editingId === c.id) resetForm()
    }
  }

  const visibleCreators =
    filterOrgId === 'all'
      ? creators
      : filterOrgId === 'independent'
        ? creators.filter((c) => !c.orgId)
        : creators.filter((c) => c.orgId === filterOrgId)

  return (
    <div className="space-y-6">
      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-[#DCD6EC] bg-[#FFFFFF] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEBF9] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#6B2CD9]" />
            <h2 className="text-sm font-bold text-[#1A1233]">
              {editingId
                ? `Editing Creator: ${name}`
                : '+ Add Organization Content Creator / Streamer'}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] px-3 py-1 text-xs font-semibold text-[#1A1233]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Creator
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Creator / Streamer Name
            </label>
            <input
              required
              placeholder="e.g. Mortal, Regaltos, KaashPlays"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Real Name
            </label>
            <input
              placeholder="Optional full name"
              value={realName}
              onChange={(e) => setRealName(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1A1233]"
            >
              {CREATOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Signed Organization
            </label>
            <select
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="">Independent / No Org</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} [{o.shortCode}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Primary Game (optional)
            </label>
            <select
              value={primaryGameId}
              onChange={(e) => setPrimaryGameId(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="">All / Variety / IRL</option>
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Nationality
            </label>
            <input
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
              Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'active' | 'former' | 'hiatus')
              }
              className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
            >
              <option value="active">Active</option>
              <option value="hiatus">Hiatus</option>
              <option value="former">Former Creator</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <ImageUploadField
              label="Creator Photo / Avatar"
              value={photoUrl}
              onChange={setPhotoUrl}
              folder="creators"
            />
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
                Official Announcement / Proof URL (recommended)
              </label>
              <input
                type="url"
                placeholder="https://instagram.com/p/... or https://x.com/..."
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#5C5575]">
                Bio / Highlights
              </label>
              <textarea
                rows={3}
                placeholder="Short creator background, achievements, content focus..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1A1233]"
              />
            </div>
          </div>

          <SocialLinksFields socials={socials} onChange={setSocials} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : editingId
                ? 'Save Creator Changes'
                : 'Add Content Creator'}
          </button>
          {msg && <span className="text-xs font-semibold text-[#146B3E]">{msg}</span>}
          {errorMsg && (
            <span className="text-xs font-semibold text-[#B3223A]">
              {errorMsg}
            </span>
          )}
        </div>
      </form>

      {/* Creators List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#1A1233]">
            Content Creators &amp; Streamers ({visibleCreators.length})
          </h3>
          <select
            value={filterOrgId}
            onChange={(e) => setFilterOrgId(e.target.value)}
            className="rounded-lg border border-[#DCD6EC] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1A1233]"
          >
            <option value="all">All Organizations</option>
            <option value="independent">Independent Creators</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} [{o.shortCode}]
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleCreators.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#DCD6EC] bg-[#FFFFFF] p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {c.photoUrl ? (
                    <img
                      src={c.photoUrl}
                      alt={c.name}
                      className="h-12 w-12 rounded-lg border border-[#DCD6EC] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#EEE7FB] text-sm font-black text-[#6B2CD9]">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-[#1A1233]">{c.name}</p>
                      <span className="rounded bg-[#EEE7FB] px-2 py-0.5 text-[10px] font-bold text-[#6B2CD9]">
                        {c.category}
                      </span>
                      <span className="rounded bg-[#F5F3FA] px-2 py-0.5 text-[10px] font-semibold text-[#5C5575]">
                        {c.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5575]">
                      {c.orgName
                        ? `${c.orgName} [${c.orgShortCode}]`
                        : 'Independent'}{' '}
                      · {c.gameName} · {c.nationality}
                    </p>
                    {c.realName && (
                      <p className="text-[11px] text-[#5C5575]">{c.realName}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="rounded-lg border border-[#DCD6EC] bg-[#F5F3FA] p-1.5 text-[#1A1233] hover:border-[#6B2CD9]"
                    title="Edit creator"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onArchive(c)}
                    className="rounded-lg border border-[#F2C6CE] bg-[#FBE0E4] p-1.5 text-[#B3223A]"
                    title="Archive creator"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <SocialIconsRow socials={c.socials} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
