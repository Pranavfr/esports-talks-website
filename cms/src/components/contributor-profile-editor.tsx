'use client'

import { useRef, useState } from 'react'
import { Check, Loader2, Save, Upload, UserCircle2 } from 'lucide-react'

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
  initialPublicName = null,
  initialAvatarUrl,
  initialBannerUrl = null,
  initialBio,
  initialPronouns = null,
  initialCustomStatus = null,
  initialSocials,
  isOnboarding = false,
  onSaved,
  onSkip,
}: {
  displayName: string
  initialPublicName?: string | null
  initialAvatarUrl: string | null
  initialBannerUrl?: string | null
  initialBio: string | null
  initialPronouns?: string | null
  initialCustomStatus?: string | null
  initialSocials: Record<string, string>
  isOnboarding?: boolean
  onSaved?: () => void
  onSkip?: () => void
}) {
  const [publicName, setPublicName] = useState(initialPublicName ?? '')
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? '')
  const [bannerUrl, setBannerUrl] = useState(initialBannerUrl ?? '')
  const [bio, setBio] = useState(initialBio ?? '')
  const [pronouns, setPronouns] = useState(initialPronouns ?? '')
  const [customStatus, setCustomStatus] = useState(initialCustomStatus ?? '')
  const [socials, setSocials] = useState<Record<string, string>>(initialSocials ?? {})
  const [uploading, setUploading] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const bannerInputRef = useRef<HTMLInputElement | null>(null)

  const handle = displayName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase() || 'ET'

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to upload photo')
      setAvatarUrl(data.url)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo')
    } finally {
      setUploading(false)
    }
  }

  const handleBannerChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingBanner(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('kind', 'banner')
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to upload banner')
      setBannerUrl(data.url)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload banner')
    } finally {
      setUploadingBanner(false)
    }
  }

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
          publicName: publicName.trim() || null,
          avatarUrl: avatarUrl.trim() || null,
          bannerUrl: bannerUrl.trim() || null,
          bio: bio.trim() || null,
          pronouns: pronouns.trim() || null,
          customStatus: customStatus.trim() || null,
          socials,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to save profile')
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
      onSaved?.()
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
              {isOnboarding ? 'Complete Your Contributor Profile' : 'My Public Contributor Profile'}
            </h2>
            <p className="text-xs text-[#A79EC2]">
              Shown live on{' '}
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
        <div className="flex items-center gap-2">
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="rounded-lg border border-[#3B315E] bg-transparent px-3.5 py-2 text-xs font-semibold text-[#A79EC2] transition hover:border-[#6B2CD9] hover:text-white"
            >
              Skip for now
            </button>
          )}
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6B2CD9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7E3DF0] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : saved ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving ? 'Saving…' : saved ? 'Saved!' : isOnboarding ? 'Save & Continue' : 'Save Profile'}
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      {/* Banner Upload Row */}
      <div className="mt-5 overflow-hidden rounded-xl border border-[#2C2449] bg-[#0D0917]">
        <div className="relative h-28 w-full bg-[#1A142D]">
          {bannerUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={bannerUrl}
              alt="Profile banner preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[#A79EC2]">
              No custom banner set — uses default arena artwork
            </div>
          )}
          <div className="absolute right-3 bottom-3 flex items-center gap-2">
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleBannerChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingBanner}
              onClick={() => bannerInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black/90 disabled:opacity-60"
            >
              {uploadingBanner ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploadingBanner ? 'Uploading…' : 'Upload Banner'}
            </button>
          </div>
        </div>
        <div className="p-3">
          <input
            type="url"
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            placeholder="Or paste a banner image / GIF URL (https://cdn.esportstalks.com/...)"
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
          />
        </div>
      </div>

      {/* Avatar Upload Row */}
      <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-[#2C2449] bg-[#0D0917] p-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#6B2CD9]/60 bg-[#1A142D] text-lg font-extrabold text-white">
          {avatarUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B2CD9]/60 bg-[#6B2CD9]/25 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6B2CD9]/45 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? 'Uploading…' : 'Upload Photo'}
            </button>
            <span className="text-[11px] text-[#A79EC2]">PNG, JPG, or WebP · Max 5 MB</span>
          </div>

          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="Or paste an HTTPS image URL (https://cdn.esportstalks.com/...)"
            className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
            Username (locked · assigned by admin)
          </label>
          <input
            type="text"
            value={`@${handle}`}
            disabled
            readOnly
            className="w-full cursor-not-allowed rounded-lg border border-[#2C2449] bg-[#0B0814] px-3 py-2 text-sm font-semibold text-[#8E84AE]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
            Display Name (shown on your profile)
          </label>
          <input
            type="text"
            maxLength={80}
            value={publicName}
            onChange={(e) => setPublicName(e.target.value)}
            placeholder="e.g. Pranav Rathore"
            className="w-full rounded-lg border border-[#3B315E] bg-[#0D0917] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
            Pronouns (optional · e.g. he/him, she/her, they/them)
          </label>
          <input
            type="text"
            maxLength={32}
            value={pronouns}
            onChange={(e) => setPronouns(e.target.value)}
            placeholder="e.g. he/him"
            className="w-full rounded-lg border border-[#3B315E] bg-[#0D0917] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#8E5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#A79EC2]">
            Custom Status (Discord-style · shown on your profile)
          </label>
          <input
            type="text"
            maxLength={100}
            value={customStatus}
            onChange={(e) => setCustomStatus(e.target.value)}
            placeholder="e.g. Grinding BGIS 2027 stats"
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
