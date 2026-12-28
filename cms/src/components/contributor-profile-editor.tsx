'use client'

import { useState } from 'react'
import { Check, Loader2, Save, UserCircle2 } from 'lucide-react'

const SOCIAL_FIELDS = [
  { key: 'x', label: 'X / Twitter URL', placeholder: 'https://x.com/yourhandle' },
  { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/yourhandle' },
  { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel' },
  { key: 'twitch', label: 'Twitch URL', placeholder: 'https://twitch.tv/yourhandle' },
  { key: 'discord', label: 'Discord Handle or Invite', placeholder: 'username or https://discord.gg/...' },
  { key: 'website', label: 'Portfolio / Website URL', placeholder: 'https://yoursite.com' },
] as const

export function ContributorProfileEditor({
  displayName,
  initialAvatarUrl,
  initialBio,
  initialSocials,
}: {
  displayName: string
  initialAvatarUrl: string | null
  initialBio: string | null
  initialSocials: Record<string, string>
}) {
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? '')
  const [bio, setBio] = useState(initialBio ?? '')
  const [socials, setSocials] = useState<Record<string, string>>(initialSocials ?? {})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handle = displayName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          avatarUrl: avatarUrl.trim() || null,
          bio: bio.trim() || null,
          socials,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to save profile')
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={onSave}
      className="rounded-xl border border-[#3B315E] bg-[#130F21] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <UserCircle2 className="h-6 w-6 text-[#C4A8FF]" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-[#F4F1FA]">
              My Public Contributor Profile
            </h2>
            <p className="text-xs text-[#A79EC2]">
              Shown directly on{' '}
              <a
                href={`https://esportstalks.com/contributors/${encodeURIComponent(handle)}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[#C4A8FF] underline"
              >
                esportstalks.com/contributors/{handle}
              </a>
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7E3DF0] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Profile'}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
            Profile Photo URL (HTTPS)
          </label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://cdn.esportstalks.com/..."
            className="w-full rounded-lg border border-[#3B315E] bg-[#0D0917] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
            Short Bio (max 400 characters)
          </label>
          <textarea
            rows={2}
            maxLength={400}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="e.g. BGMI & Valorant researcher covering Tier-1/Tier-2 Indian esports."
            className="w-full rounded-lg border border-[#3B315E] bg-[#0D0917] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
          />
        </div>

        {SOCIAL_FIELDS.map((f) => (
          <div key={f.key}>
            <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
              {f.label}
            </label>
            <input
              type="text"
              value={socials[f.key] ?? ''}
              onChange={(e) =>
                setSocials((prev) => ({ ...prev, [f.key]: e.target.value }))
              }
              placeholder={f.placeholder}
              className="w-full rounded-lg border border-[#3B315E] bg-[#0D0917] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
            />
          </div>
        ))}
      </div>
    </form>
  )
}
