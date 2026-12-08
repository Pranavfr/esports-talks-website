'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type {
  DemoSiteSettings,
  DemoHomeSection,
  SocialLinkConfig,
} from '@esportstalks/backend'
import { ImageUploadField } from './image-upload-field'

interface NavItemRow {
  id: string
  label: string
  href: string
  location: string
  badgeText: string | null
  sortOrder: number
  isVisible: boolean
  openInNewTab: boolean
}

const SOCIAL_PLATFORMS: Array<SocialLinkConfig['platform']> = [
  'discord',
  'x',
  'instagram',
  'youtube',
  'twitch',
  'email',
]

export function SiteEditor({
  initialSettings,
  initialSections,
  initialNavItems = [],
}: {
  initialSettings: DemoSiteSettings
  initialSections: DemoHomeSection[]
  initialNavItems?: NavItemRow[]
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
  const [logoUrl, setLogoUrl] = useState(initialSettings.logoUrl ?? '')
  const [heroHeadline, setHeroHeadline] = useState(initialSettings.heroHeadline)
  const [heroSubheadline, setHeroSubheadline] = useState(
    initialSettings.heroSubheadline
  )
  const [heroBannerUrl, setHeroBannerUrl] = useState(
    initialSettings.heroBannerUrl ?? ''
  )
  const [defaultRegion, setDefaultRegion] = useState(
    initialSettings.defaultRegion
  )
  const [primaryColor, setPrimaryColor] = useState(
    initialSettings.primaryColor || '#7C3AED'
  )
  const [socials, setSocials] = useState<SocialLinkConfig[]>(
    initialSettings.socials ?? []
  )
  const [sections, setSections] = useState(initialSections)
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Nav Items
  const [navItems, setNavItems] = useState<NavItemRow[]>(initialNavItems)
  const [navLabel, setNavLabel] = useState('')
  const [navHref, setNavHref] = useState('/')
  const [navLocation, setNavLocation] = useState<'header' | 'footer'>('header')
  const [navBadge, setNavBadge] = useState('')
  const [navSort, setNavSort] = useState(0)
  const [navMsg, setNavMsg] = useState<string | null>(null)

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
          logoUrl: logoUrl || null,
          heroHeadline,
          heroSubheadline,
          heroBannerUrl: heroBannerUrl || null,
          defaultRegion,
          primaryColor,
          socials: socials.filter((s) => s.label.trim() && s.href.trim()),
          sections,
        }),
      })
      const data = (await res.json()) as { error?: string }
      setStatus(res.ok ? 'Saved & pushed to frontend!' : data.error ?? 'Failed')
    } finally {
      setSaving(false)
    }
  }

  async function onAddNavItem(e: React.FormEvent) {
    e.preventDefault()
    setNavMsg(null)
    const res = await fetch('/api/site/nav', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: navLabel,
        href: navHref,
        location: navLocation,
        badgeText: navBadge || null,
        sortOrder: Number(navSort) || 0,
        isVisible: true,
        openInNewTab: navHref.startsWith('http'),
      }),
    })
    const data = (await res.json()) as { error?: string; item?: NavItemRow }
    if (!res.ok || !data.item) {
      setNavMsg(data.error ?? 'Failed to add navigation item')
      return
    }
    setNavItems((prev) => [...prev, data.item!])
    setNavLabel('')
    setNavHref('/')
    setNavBadge('')
    setNavMsg('Navigation item added & synced!')
  }

  async function onToggleNavVisibility(item: NavItemRow) {
    const res = await fetch('/api/site/nav', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: item.id,
        label: item.label,
        href: item.href,
        location: item.location === 'footer' ? 'footer' : 'header',
        badgeText: item.badgeText,
        sortOrder: item.sortOrder,
        isVisible: !item.isVisible,
        openInNewTab: item.openInNewTab,
      }),
    })
    if (res.ok) {
      setNavItems((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, isVisible: !n.isVisible } : n
        )
      )
    }
  }

  async function onDeleteNav(id: string) {
    const res = await fetch(`/api/site/nav?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      setNavItems((prev) => prev.filter((n) => n.id !== id))
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSave} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Site Name
            </label>
            <input
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Default Region
            </label>
            <select
              value={defaultRegion}
              onChange={(e) => setDefaultRegion(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            >
              <option value="IN">India (IN)</option>
              <option value="GLOBAL">Global</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Primary Brand Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-12 rounded border border-[#3B315E] bg-[#130F21] p-0.5"
              />
              <input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Tagline Pill
            </label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Hero Headline
            </label>
            <input
              value={heroHeadline}
              onChange={(e) => setHeroHeadline(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={heroSubheadline}
              onChange={(e) => setHeroSubheadline(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>

          <ImageUploadField
            label="Site Logo URL"
            value={logoUrl}
            onChange={setLogoUrl}
            folder="banners"
          />
          <div className="md:col-span-2">
            <ImageUploadField
              label="Homepage Hero Banner Image"
              value={heroBannerUrl}
              onChange={setHeroBannerUrl}
              folder="banners"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Announcement Ticker Text
            </label>
            <input
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#F4F1FA]">
              Announcement Link
            </label>
            <input
              value={announcementUrl}
              onChange={(e) => setAnnouncementUrl(e.target.value)}
              className="w-full rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
            />
          </div>

          <label className="md:col-span-3 flex items-center gap-2 text-xs font-semibold text-[#F4F1FA]">
            <input
              type="checkbox"
              checked={announcementActive}
              onChange={(e) => setAnnouncementActive(e.target.checked)}
            />
            Show Announcement Bar on Frontend
          </label>
        </div>

        {/* Site Social Links */}
        <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#F4F1FA]">
              Official EsportsTalks Social Channels
            </h2>
            <button
              type="button"
              onClick={() =>
                setSocials((prev) => [
                  ...prev,
                  { platform: 'x', label: 'X / Twitter', href: 'https://' },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[#3B315E] bg-[#1A142D] px-2.5 py-1 text-xs font-semibold text-[#F4F1FA]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Channel
            </button>
          </div>
          {socials.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={item.platform}
                onChange={(e) => {
                  const next = [...socials]
                  next[idx] = {
                    ...item,
                    platform: e.target.value as SocialLinkConfig['platform'],
                  }
                  setSocials(next)
                }}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
              >
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={item.label}
                placeholder="Label (e.g. Discord)"
                onChange={(e) => {
                  const next = [...socials]
                  next[idx] = { ...item, label: e.target.value }
                  setSocials(next)
                }}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
              />
              <input
                value={item.href}
                placeholder="https://..."
                onChange={(e) => {
                  const next = [...socials]
                  next[idx] = { ...item, href: e.target.value }
                  setSocials(next)
                }}
                className="rounded-lg border border-[#3B315E] bg-[#130F21] px-2.5 py-2 text-xs text-[#F4F1FA]"
              />
              <button
                type="button"
                onClick={() =>
                  setSocials((prev) => prev.filter((_, i) => i !== idx))
                }
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#5C1D2B] bg-[#3A121B] px-2.5 py-2 text-xs font-semibold text-[#FCA5A5]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          ))}
        </div>

        {/* Homepage Sections */}
        <div className="space-y-3 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
          <h2 className="text-sm font-bold text-[#F4F1FA]">
            Homepage Sections
          </h2>
          {sections.map((sec, i) => (
            <div
              key={sec.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#3B315E] bg-[#130F21] p-3"
            >
              <input
                value={sec.title}
                onChange={(e) => {
                  const next = [...sections]
                  next[i] = { ...sec, title: e.target.value }
                  setSections(next)
                }}
                className="rounded-lg border border-[#3B315E] bg-transparent px-2.5 py-1 text-sm font-semibold text-[#F4F1FA]"
              />
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 text-[#F4F1FA]">
                  Order
                  <input
                    type="number"
                    value={sec.sortOrder}
                    onChange={(e) => {
                      const next = [...sections]
                      next[i] = { ...sec, sortOrder: Number(e.target.value) }
                      setSections(next)
                    }}
                    className="w-16 rounded border border-[#3B315E] bg-[#130F21] px-2 py-1 text-[#F4F1FA]"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-[#F4F1FA]">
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
            className="rounded-xl bg-[#6B2CD9] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5A22BD] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save & Publish Site Changes'}
          </button>
          {status && <span className="text-xs text-[#C4B5FD]">{status}</span>}
        </div>
      </form>

      {/* Header & Footer Navigation Builder */}
      <div className="space-y-4 rounded-xl border border-[#3B315E] bg-[#130F21] p-5">
        <h2 className="text-sm font-bold text-[#F4F1FA]">
          Header &amp; Footer Navigation Menu ({navItems.length})
        </h2>

        <form onSubmit={onAddNavItem} className="grid grid-cols-1 gap-2 md:grid-cols-6">
          <input
            required
            placeholder="Label (e.g. Creators)"
            value={navLabel}
            onChange={(e) => setNavLabel(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            required
            placeholder="/path or https://..."
            value={navHref}
            onChange={(e) => setNavHref(e.target.value)}
            className="md:col-span-2 rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <select
            value={navLocation}
            onChange={(e) =>
              setNavLocation(e.target.value as 'header' | 'footer')
            }
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          >
            <option value="header">Header Navbar</option>
            <option value="footer">Footer Links</option>
          </select>
          <input
            placeholder="Badge (optional)"
            value={navBadge}
            onChange={(e) => setNavBadge(e.target.value)}
            className="rounded-lg border border-[#3B315E] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <div className="flex gap-2">
            <input
              type="number"
              value={navSort}
              onChange={(e) => setNavSort(Number(e.target.value))}
              className="w-16 rounded-lg border border-[#3B315E] bg-[#130F21] px-2 py-2 text-xs text-[#F4F1FA]"
              title="Sort order"
            />
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#6B2CD9] px-3 py-2 text-xs font-bold text-white hover:bg-[#5A22BD]"
            >
              Add Link
            </button>
          </div>
        </form>
        {navMsg && <p className="text-xs text-[#C4B5FD]">{navMsg}</p>}

        <div className="space-y-2">
          {navItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3B315E] bg-[#171228] px-3 py-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#231B3B] px-2 py-0.5 text-[10px] font-bold uppercase text-[#C4B5FD]">
                  {item.location} #{item.sortOrder}
                </span>
                <strong className="text-[#F4F1FA]">{item.label}</strong>
                <span className="text-[#A79EC2]">{item.href}</span>
                {item.badgeText && (
                  <span className="rounded bg-[#6B2CD9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badgeText}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleNavVisibility(item)}
                  className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                    item.isVisible
                      ? 'bg-[#123828] text-[#6EE7B7]'
                      : 'bg-[#1A142D] text-[#A79EC2]'
                  }`}
                >
                  {item.isVisible ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteNav(item.id)}
                  className="rounded border border-[#5C1D2B] bg-[#3A121B] p-1 text-[#FCA5A5]"
                  title="Delete navigation item"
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
