'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { SocialProfiles } from '@esportstalks/backend'
import { ImageUploadField } from '@/components/image-upload-field'
import {
  SocialIconsRow,
  SocialLinksFields,
} from '@/components/social-links-fields'

interface OrgSummary {
  id: string
  slug: string
  name: string
  shortCode: string
  region: string
  country: string
  foundedYear: number | null
  logoUrl?: string | null
  socials?: SocialProfiles
  status: string
  aliases: { id: string; aliasName: string }[]
  teams: { id: string; name: string; tag: string; gameName: string }[]
  playerCount: number
}

export function OrgsManager({ initialOrgs }: { initialOrgs: OrgSummary[] }) {
  const [orgs, setOrgs] = useState(initialOrgs)
  const [name, setName] = useState('')
  const [shortCode, setShortCode] = useState('')
  const [country, setCountry] = useState('India')
  const [region, setRegion] = useState('IN')
  const [foundedYear, setFoundedYear] = useState('')
  const [aliasesText, setAliasesText] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [socials, setSocials] = useState<SocialProfiles>({})
  const [bio, setBio] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    const aliases = aliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const res = await fetch('/api/orgs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        shortCode,
        country,
        region,
        foundedYear: foundedYear ? Number(foundedYear) : null,
        logoUrl: logoUrl || null,
        websiteUrl,
        socials,
        bio,
        aliases,
      }),
    })
    const data = (await res.json()) as {
      error?: string
      org?: { id: string; slug: string; name: string; shortCode: string }
    }
    if (!res.ok || !data.org) {
      setMsg(data.error ?? 'Failed to save organization')
      return
    }
    setOrgs((prev) => [
      ...prev.filter((o) => o.id !== data.org!.id),
      {
        ...data.org!,
        region,
        country,
        foundedYear: foundedYear ? Number(foundedYear) : null,
        logoUrl: logoUrl || null,
        socials,
        status: 'active',
        aliases: aliases.map((a, idx) => ({ id: String(idx), aliasName: a })),
        teams: [],
        playerCount: 0,
      },
    ])
    setName('')
    setShortCode('')
    setAliasesText('')
    setLogoUrl('')
    setSocials({})
    setBio('')
    setMsg(`Created organization "${data.org.name}"!`)
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-xl border border-[#2A2244] bg-[#130F21] p-5"
      >
        <h2 className="text-sm font-bold text-[#F4F1FA]">+ Create Organization</h2>
        <input
          required
          placeholder="Organization Name (e.g. S8UL Esports)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-sm text-[#F4F1FA]"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            required
            placeholder="Tag (e.g. S8UL)"
            value={shortCode}
            onChange={(e) => setShortCode(e.target.value)}
            className="rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            placeholder="Founded Year"
            type="number"
            value={foundedYear}
            onChange={(e) => setFoundedYear(e.target.value)}
            className="rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
          <input
            placeholder="Region (IN / APAC)"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
          />
        </div>
        <input
          placeholder="Past Names / Aliases (comma-separated)"
          value={aliasesText}
          onChange={(e) => setAliasesText(e.target.value)}
          className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
        />
        <ImageUploadField
          label="Organization Logo (R2)"
          value={logoUrl}
          onChange={setLogoUrl}
          folder="teams"
        />
        <input
          placeholder="Website URL (https://...)"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
        />
        <SocialLinksFields socials={socials} onChange={setSocials} />
        <textarea
          rows={3}
          placeholder="Organization Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-lg border border-[#2A2244] bg-[#130F21] px-3 py-2 text-xs text-[#F4F1FA]"
        />
        <button
          type="submit"
          className="w-full h-11 rounded-lg bg-[#6B2CD9] px-4 text-sm font-semibold text-white hover:bg-[#5A22BD]"
        >
          Save Organization
        </button>
        {msg && <p className="text-xs text-[#C4B5FD]">{msg}</p>}
      </form>

      <div className="space-y-3 lg:col-span-2">
        <h2 className="text-sm font-bold text-[#F4F1FA]">
          Organizations ({orgs.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {orgs.map((o) => (
            <div
              key={o.id}
              className="flex flex-col justify-between rounded-xl border border-[#2A2244] bg-[#130F21] p-4 transition hover:border-[#6B2CD9]"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#C4B5FD]">
                    [{o.shortCode}]
                  </span>
                  <span className="text-[11px] text-[#A79EC2]">
                    {o.country} · {o.playerCount} players
                  </span>
                </div>
                <Link
                  href={`/orgs/${o.id}`}
                  className="mt-2 flex items-center gap-3 group"
                >
                  {o.logoUrl && (
                    <img
                      src={o.logoUrl}
                      alt={o.name}
                      className="h-10 w-10 shrink-0 rounded-lg border border-[#2A2244] bg-[#1A142D] object-cover"
                    />
                  )}
                  <h3 className="text-base font-bold text-[#F4F1FA] group-hover:text-[#D8B4FE]">
                    {o.name}
                  </h3>
                </Link>
                {o.aliases.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-[#A79EC2]">
                    Formerly: {o.aliases.map((a) => a.aliasName).join(', ')}
                  </p>
                )}
              </div>
              <div className="mt-3 space-y-2.5">
                <SocialIconsRow socials={o.socials} />
                <div className="flex flex-wrap gap-1.5">
                  {o.teams.map((t) => (
                    <span
                      key={t.id}
                      className="rounded bg-[#6B2CD9] px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      {t.gameName}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
