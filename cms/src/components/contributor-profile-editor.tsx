'use client'

import { useRef, useState } from 'react'
import { Check, Image as ImageIcon, Link2, Loader2, Save, Smile, Upload, User } from 'lucide-react'

const SOCIAL_FIELDS = [
  { key: 'x', label: 'X / Twitter', placeholder: 'https://x.com/yourhandle' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourhandle' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel' },
  { key: 'twitch', label: 'Twitch', placeholder: 'https://twitch.tv/yourhandle' },
  { key: 'discord', label: 'Discord', placeholder: 'username or https://discord.gg/...' },
  { key: 'website', label: 'Website / Portfolio', placeholder: 'https://yoursite.com' },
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

  const initials =
    displayName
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
    <form onSubmit={onSave} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          {error}
        </div>
      )}

      {/* 1. Visuals: Banner + Avatar */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0F0F15]">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#A78BFA]" />
            <h2 className="font-display text-sm font-bold text-white">
              1. Banner &amp; Profile Picture
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            PNG · JPG · WebP · GIF
          </span>
        </div>

        {/* Interactive Unified Banner + Avatar Preview */}
        <div className="relative h-32 w-full bg-[#16161F] sm:h-40">
          {bannerUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={bannerUrl}
              alt="Profile banner preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#16161F] via-[#12121A] to-[#0B0B10] text-xs text-slate-500">
              No custom banner — uses default artwork
            </div>
          )}
          <div className="absolute right-3 bottom-3">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black/95 disabled:opacity-60"
            >
              {uploadingBanner ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploadingBanner ? 'Uploading…' : 'Change Banner'}
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {/* Avatar overlapping bottom edge */}
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="relative z-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#0F0F15] bg-[#1A1A24] text-xl font-extrabold text-white shadow-lg">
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
              <div className="pb-1">
                <p className="font-display text-base font-bold text-white">
                  {publicName.trim() || displayName}
                </p>
                <p className="font-mono text-xs text-slate-400">
                  @{handle}
                  {pronouns.trim() ? ` · ${pronouns.trim()}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pb-1">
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
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 text-xs font-semibold text-white transition hover:bg-white/[0.12] disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploading ? 'Uploading…' : 'Upload Avatar'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Avatar Image URL
              </label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://cdn.esportstalks.com/..."
                className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 text-xs text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Banner Image / GIF URL
              </label>
              <input
                type="url"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://cdn.esportstalks.com/..."
                className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 text-xs text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Identity & Status */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-white/[0.07] pb-3">
          <User className="h-4 w-4 text-[#A78BFA]" />
          <h2 className="font-display text-sm font-bold text-white">
            2. Identity &amp; Status
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Username (locked)
            </label>
            <input
              type="text"
              value={`@${handle}`}
              disabled
              readOnly
              className="h-10 w-full cursor-not-allowed rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 font-mono text-xs font-semibold text-slate-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Display Name
            </label>
            <input
              type="text"
              maxLength={80}
              value={publicName}
              onChange={(e) => setPublicName(e.target.value)}
              placeholder="e.g. Pranav Rathore"
              className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 text-sm text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Pronouns <span className="font-normal text-slate-600">(optional)</span>
            </label>
            <input
              type="text"
              maxLength={32}
              value={pronouns}
              onChange={(e) => setPronouns(e.target.value)}
              placeholder="e.g. he/him, she/her, they/them"
              className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 text-sm text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Smile className="h-3.5 w-3.5 text-slate-500" />
              Custom Status
            </label>
            <input
              type="text"
              maxLength={100}
              value={customStatus}
              onChange={(e) => setCustomStatus(e.target.value)}
              placeholder="e.g. Grinding BGIS 2027 stats"
              className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 text-sm text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                About Me / Bio
              </label>
              <span className="font-mono text-[10px] text-slate-500">
                {bio.length}/400
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. BGMI & Valorant researcher covering Tier-1/Tier-2 Indian esports."
              className="w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 3. Social Links */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#0F0F15] p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-white/[0.07] pb-3">
          <Link2 className="h-4 w-4 text-[#A78BFA]" />
          <h2 className="font-display text-sm font-bold text-white">
            3. Social &amp; Portfolio Links
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SOCIAL_FIELDS.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {f.label}
              </label>
              <input
                type="text"
                value={socials[f.key] ?? ''}
                onChange={(e) =>
                  setSocials((prev) => ({ ...prev, [f.key]: e.target.value }))
                }
                placeholder={f.placeholder}
                className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#07060B] px-3 text-sm text-white placeholder:text-slate-600 focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Save Action Footer */}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.10] bg-[#0B0B10]/95 px-5 py-3.5 shadow-2xl backdrop-blur-md">
        <p className="text-xs text-slate-400">
          Updates appear live on{' '}
          <a
            href={`https://esportstalks.com/contributors/${encodeURIComponent(handle)}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-[#C4B5FD] hover:underline"
          >
            esportstalks.com/contributors/{handle}
          </a>
        </p>

        <div className="flex items-center gap-2">
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="h-9 rounded-lg border border-white/10 px-3.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              Skip for now
            </button>
          )}
          <button
            type="submit"
            disabled={saving || uploading || uploadingBanner}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6B2CD9] px-5 text-xs font-bold text-white transition hover:bg-[#7C3AED] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : saved ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving
              ? 'Saving…'
              : saved
                ? 'Saved!'
                : isOnboarding
                  ? 'Save & Continue'
                  : 'Save Changes'}
          </button>
        </div>
      </div>
    </form>
  )
}
