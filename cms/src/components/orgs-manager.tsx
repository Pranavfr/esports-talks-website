'use client'

import { useState } from 'react'
import Link from 'next/link'

interface OrgSummary {
  id: string
  slug: string
  name: string
  shortCode: string
  region: string
  country: string
  foundedYear: number | null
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
        websiteUrl,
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
        status: 'active',
        aliases: aliases.map((a, idx) => ({ id: String(idx), aliasName: a })),
        teams: [],
        playerCount: 0,
      },
    ])
    setName('')
    setShortCode('')
    setAliasesText('')
    setBio('')
    setMsg(`Created organization "${data.org.name}"!`)
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-2xl border border-purple-500/20 bg-[#100822] p-5"
      >
        <h2 className="text-sm font-bold text-white">+ Create Organization</h2>
        <input
          required
          placeholder="Organization Name (e.g. S8UL Esports)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-sm text-white"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            required
            placeholder="Tag (e.g. S8UL)"
            value={shortCode}
            onChange={(e) => setShortCode(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <input
            placeholder="Founded Year"
            type="number"
            value={foundedYear}
            onChange={(e) => setFoundedYear(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
          <input
            placeholder="Region (IN / APAC)"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
          />
        </div>
        <input
          placeholder="Past Names / Aliases (comma-separated)"
          value={aliasesText}
          onChange={(e) => setAliasesText(e.target.value)}
          className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
        />
        <input
          placeholder="Website URL (https://...)"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
        />
        <textarea
          rows={3}
          placeholder="Organization Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-xl border border-purple-500/30 bg-[#080412] px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-purple-600 py-2.5 text-xs font-bold text-white hover:bg-purple-500"
        >
          Save Organization
        </button>
        {msg && <p className="text-xs text-purple-300">{msg}</p>}
      </form>

      <div className="space-y-3 lg:col-span-2">
        <h2 className="text-sm font-bold text-white">
          Organizations ({orgs.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {orgs.map((o) => (
            <Link
              key={o.id}
              href={`/orgs/${o.id}`}
              className="block rounded-2xl border border-purple-500/20 bg-[#100822] p-4 transition hover:border-purple-400/55"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-purple-300">
                  [{o.shortCode}]
                </span>
                <span className="text-[11px] text-purple-200/70">
                  {o.country} · {o.playerCount} players
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-white">
                {o.name}
              </h3>
              {o.aliases.length > 0 && (
                <p className="mt-1 text-[11px] text-purple-300/65">
                  Formerly: {o.aliases.map((a) => a.aliasName).join(', ')}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {o.teams.map((t) => (
                  <span
                    key={t.id}
                    className="rounded bg-purple-600/25 px-2 py-0.5 text-[10px] font-bold text-purple-200"
                  >
                    {t.gameName}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
