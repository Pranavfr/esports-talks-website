'use client'

import { useState } from 'react'
import type { DemoSiteSettings, DemoHomeSection } from '@esportstalks/backend'

export function SiteEditor({
  initialSettings,
  initialSections,
}: {
  initialSettings: DemoSiteSettings
  initialSections: DemoHomeSection[]
}) {
  const [siteName, setSiteName] = useState(initialSettings.siteName)
  const [tagline, setTagline] = useState(initialSettings.tagline)
  const [announcementText, setAnnouncementText] = useState(
    initialSettings.announcementText ?? ''
  )
  const [announcementUrl, setAnnouncementUrl] = useState(
    initialSettings.announcementUrl ?? '/'
  )
  const [announcementActive, setAnnouncementActive] = useState(
    initialSettings.announcementActive
  )
  const [heroHeadline, setHeroHeadline] = useState(initialSettings.heroHeadline)
  const [heroSubheadline, setHeroSubheadline] = useState(
    initialSettings.heroSubheadline
  )
  const [defaultRegion, setDefaultRegion] = useState(
    initialSettings.defaultRegion
  )
  const [sections, setSections] = useState(initialSections)
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch('/api/site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteName,
          tagline,
          announcementText,
          announcementUrl,
          announcementActive,
          heroHeadline,
          heroSubheadline,
          defaultRegion,
          sections,
        }),
      })
      const data = (await res.json()) as { error?: string }
      setStatus(res.ok ? 'Saved & pushed to frontend!' : data.error ?? 'Failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSave} className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-purple-500/20 bg-[#100822] p-5 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Site Name
          </label>
          <input
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Default Region
          </label>
          <select
            value={defaultRegion}
            onChange={(e) => setDefaultRegion(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          >
            <option value="IN">India (IN)</option>
            <option value="GLOBAL">Global</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Tagline Pill
          </label>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Hero Headline
          </label>
          <input
            value={heroHeadline}
            onChange={(e) => setHeroHeadline(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Hero Subheadline
          </label>
          <textarea
            rows={2}
            value={heroSubheadline}
            onChange={(e) => setHeroSubheadline(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Announcement Ticker Text
          </label>
          <input
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-purple-200">
            Announcement Link
          </label>
          <input
            value={announcementUrl}
            onChange={(e) => setAnnouncementUrl(e.target.value)}
            className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-purple-200">
          <input
            type="checkbox"
            checked={announcementActive}
            onChange={(e) => setAnnouncementActive(e.target.checked)}
          />
          Show Announcement Bar on Frontend
        </label>
      </div>

      <div className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5">
        <h2 className="text-sm font-bold text-white">Homepage Sections</h2>
        {sections.map((sec, i) => (
          <div
            key={sec.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-500/15 bg-[#080412] p-3"
          >
            <input
              value={sec.title}
              onChange={(e) => {
                const next = [...sections]
                next[i] = { ...sec, title: e.target.value }
                setSections(next)
              }}
              className="rounded-lg border border-purple-500/25 bg-transparent px-2.5 py-1 text-sm font-semibold text-white"
            />
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 text-purple-200">
                Order
                <input
                  type="number"
                  value={sec.sortOrder}
                  onChange={(e) => {
                    const next = [...sections]
                    next[i] = { ...sec, sortOrder: Number(e.target.value) }
                    setSections(next)
                  }}
                  className="w-16 rounded border border-purple-500/25 bg-[#100822] px-2 py-1 text-white"
                />
              </label>
              <label className="flex items-center gap-1.5 text-purple-200">
                <input
                  type="checkbox"
                  checked={sec.isEnabled}
                  onChange={(e) => {
                    const next = [...sections]
                    next[i] = { ...sec, isEnabled: e.target.checked }
                    setSections(next)
                  }}
                />
                Enabled
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-500 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save & Publish Changes'}
        </button>
        {status && <span className="text-xs text-purple-300">{status}</span>}
      </div>
    </form>
  )
}
