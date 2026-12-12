'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react'
import { ModalDialog } from '@/components/ui/modal-dialog'
import { readApiJson } from '@/lib/api-client'

interface GameOption {
  id: string
  name: string
  shortName: string
  slug?: string
  rolesSchema: string[]
}

interface OrgOption {
  id: string
  name: string
  shortCode: string
}

interface ExistingEntityRef {
  name?: string
  ign?: string
  gameId?: string
  shortCode?: string
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const out: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  out.push(current.trim())
  return out
}

const PLAYER_SAMPLE = [
  'ign,real_name,game_short,org_name,role,nationality,status,baseline_elims,stats_source_note,source_url',
  'Jonathan,Jonathan Amaral,BGMI,GodLike Esports,Assaulter,India,active,1450,Liquipedia lifetime finishes till Jan 2026,https://liquipedia.net/pubgmobile/Jonathan',
  'Mavi,Harmandeep Singh,BGMI,Free Agent,IGL,India,free_agent,920,Liquipedia official tournament finishes,https://liquipedia.net/pubgmobile/Mavi',
].join('\n')

const ORG_SAMPLE = [
  'name,short_code,region,country,founded_year,games,founders,ceo,headquarters,sponsors,website_url,aliases',
  'Team Soul,SOUL,IN,India,2019,BGMI|Valorant,MortaL|Thug,Sidharth Joshi,Mumbai,iQOO|Monster Energy,https://teamsoul.in,Soul|S8UL Soul',
  'GodLike Esports,GODL,IN,India,2018,BGMI|CODM,Kronten,Chetan Chandgude,Mumbai,KRAFTON|Red Bull,https://godlike.in,GodLike|GODL',
].join('\n')

const CREATOR_SAMPLE = [
  'name,real_name,org_name,game_short,category,nationality,status,youtube,instagram,kick,x,twitch,bio,source_url',
  'Techno Gamerz,Ujjwal Chaurasia,Independent,,Content Creator,India,active,https://www.youtube.com/@TechnoGamerzOfficial,,,,,Gaming creator | 2nd Channel: Ujjwal (@UjjwalGamer),',
  'Dynamo Gaming,Aaditya Sawant,GodLike Esports,BGMI,Content Creator,India,active,https://www.youtube.com/@DynamoGaming,,,,,Co-owner & Creator | 2nd Channel: DYNO VLOGS,https://godlike.in',
].join('\n')

function normalizeCreatorCategory(
  raw: string
): 'Content Creator' | 'Streamer' | 'YouTuber' | 'Coach / Analyst' | 'Caster' {
  const low = raw.trim().toLowerCase()
  if (low.includes('stream')) return 'Streamer'
  if (low === 'youtuber' || low === 'gaming tech creator') return 'YouTuber'
  if (low.includes('caster') || low.includes('broadcaster')) return 'Caster'
  if (low.includes('coach') || low.includes('analyst')) return 'Coach / Analyst'
  return 'Content Creator'
}

function cleanOptionalUrl(raw: string | undefined): string | undefined {
  const val = (raw ?? '').trim()
  if (!val) return undefined
  if (/^https?:\/\//i.test(val)) return val
  return undefined
}

export function BulkImportModal({
  open,
  onClose,
  mode,
  games = [],
  orgs = [],
  existing = [],
  onImported,
}: {
  open: boolean
  onClose: () => void
  mode: 'players' | 'orgs' | 'creators'
  games?: GameOption[]
  orgs?: OrgOption[]
  existing?: ExistingEntityRef[]
  onImported: () => void
}) {
  const [rawText, setRawText] = useState('')
  const [sharedSourceUrl, setSharedSourceUrl] = useState('')
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [importing, setImporting] = useState(false)
  const [resultMsg, setResultMsg] = useState<{
    ok: boolean
    text: string
    errors?: string[]
  } | null>(null)

  const parsedRows = useMemo(() => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length === 0) return []

    const delimiter = lines[0].includes('\t') ? '\t' : ','
    const firstCols = splitDelimitedLine(lines[0], delimiter).map((c) =>
      c.toLowerCase().replace(/[^a-z0-9]+/g, '_')
    )
    const hasHeader =
      mode === 'players'
        ? firstCols.includes('ign') || firstCols.includes('player')
        : mode === 'creators'
          ? firstCols.includes('name') ||
            firstCols.includes('creator') ||
            firstCols.includes('handle')
          : firstCols.includes('name') || firstCols.includes('short_code')

    const headerCols = hasHeader
      ? firstCols
      : mode === 'players'
        ? [
            'ign',
            'real_name',
            'game_short',
            'org_name',
            'role',
            'nationality',
            'status',
            'baseline_elims',
            'stats_source_note',
            'source_url',
          ]
        : mode === 'creators'
          ? [
              'name',
              'real_name',
              'org_name',
              'game_short',
              'category',
              'nationality',
              'status',
              'youtube',
              'instagram',
              'kick',
              'x',
              'twitch',
              'bio',
              'source_url',
            ]
          : [
              'name',
              'short_code',
              'region',
              'country',
              'founded_year',
              'games',
              'founders',
              'ceo',
              'headquarters',
              'sponsors',
              'website_url',
              'aliases',
            ]

    const dataLines = hasHeader ? lines.slice(1) : lines

    return dataLines.slice(0, 200).map((line, index) => {
      const cols = splitDelimitedLine(line, delimiter)
      const record: Record<string, string> = {}
      headerCols.forEach((key, idx) => {
        record[key] = cols[idx] ?? ''
      })

      if (mode === 'orgs') {
        const name = record.name || ''
        const shortCode = (
          record.short_code ||
          record.tag ||
          name.slice(0, 4)
        ).toUpperCase()
        const isDup = existing.some(
          (e) => e.name?.toLowerCase() === name.toLowerCase()
        )
        const error =
          name.length < 2
            ? 'Org name too short'
            : !shortCode
              ? 'Missing short code'
              : null
        return {
          index: index + 1,
          label: `${name} (${shortCode})`,
          sublabel: `${record.region || 'IN'} · ${record.country || 'India'}`,
          isDup,
          error,
          payload: {
            name,
            shortCode,
            region: record.region || 'IN',
            country: record.country || 'India',
            foundedYear:
              record.founded_year && /^\d{4}$/.test(record.founded_year)
                ? Number(record.founded_year)
                : null,
            disbandedYear:
              record.disbanded_year && /^\d{4}$/.test(record.disbanded_year)
                ? Number(record.disbanded_year)
                : null,
            founders: (record.founders || '')
              .split('|')
              .map((s) => s.trim())
              .filter(Boolean),
            ceo: record.ceo || null,
            headquarters: record.headquarters || null,
            sponsors: (record.sponsors || '')
              .split('|')
              .map((s) => s.trim())
              .filter(Boolean),
            websiteUrl: record.website_url || null,
            status:
              record.status === 'inactive' || record.status === 'disbanded'
                ? record.status
                : 'active',
            aliases: (record.aliases || '')
              .split('|')
              .map((s) => s.trim())
              .filter(Boolean),
            games: (record.games || '')
              .split('|')
              .map((s) => s.trim())
              .filter(Boolean),
          },
        }
      }

      if (mode === 'creators') {
        const name = (record.name || record.creator || record.handle || '').trim()
        const orgToken = (
          record.org_name ||
          record.org ||
          record.organization ||
          ''
        )
          .trim()
          .toLowerCase()
        const matchedOrg =
          orgToken &&
          orgToken !== 'independent' &&
          orgToken !== 'none' &&
          orgToken !== 'free agent'
            ? orgs.find(
                (o) =>
                  o.name.toLowerCase() === orgToken ||
                  o.shortCode.toLowerCase() === orgToken
              )
            : undefined

        const gameToken = (
          record.game_short ||
          record.game ||
          record.primary_game ||
          ''
        )
          .trim()
          .toLowerCase()
        const matchedGame =
          gameToken &&
          gameToken !== 'multi-game' &&
          gameToken !== 'variety' &&
          gameToken !== 'all'
            ? games.find(
                (g) =>
                  g.shortName.toLowerCase() === gameToken ||
                  g.name.toLowerCase() === gameToken ||
                  g.slug?.toLowerCase() === gameToken
              )
            : undefined

        const category = normalizeCreatorCategory(
          record.category || record.profile_type || 'Content Creator'
        )
        const statusRaw = (record.status || '').trim().toLowerCase()
        const status =
          statusRaw === 'former' || statusRaw === 'hiatus'
            ? statusRaw
            : 'active'

        const socials: Record<string, string> = {}
        const yt = cleanOptionalUrl(record.youtube)
        const ig = cleanOptionalUrl(record.instagram)
        const kick = cleanOptionalUrl(record.kick)
        const xUrl = cleanOptionalUrl(record.x || record.twitter)
        const twitch = cleanOptionalUrl(record.twitch)
        const liquipedia = cleanOptionalUrl(record.liquipedia)
        if (yt) socials.youtube = yt
        if (ig) socials.instagram = ig
        if (kick) socials.kick = kick
        if (xUrl) socials.x = xUrl
        if (twitch) socials.twitch = twitch
        if (liquipedia) socials.liquipedia = liquipedia

        const bioSegments = [
          record.bio?.trim(),
          record.channels?.trim()
            ? `Channels: ${record.channels.trim()}`
            : undefined,
        ].filter(Boolean)

        const isDup = existing.some(
          (e) => e.name?.toLowerCase() === name.toLowerCase()
        )
        const error =
          name.length < 2 ? 'Creator name/handle too short' : null

        return {
          index: index + 1,
          label: name || '(blank)',
          sublabel: `${category} · ${matchedOrg ? matchedOrg.name : 'Independent'} · ${
            matchedGame?.shortName ?? 'Multi-Game'
          }`,
          isDup,
          error,
          payload: {
            name,
            realName: record.real_name?.trim() || null,
            orgId: matchedOrg?.id ?? null,
            primaryGameId: matchedGame?.id ?? null,
            category,
            nationality: record.nationality?.trim() || 'India',
            bio: bioSegments.length > 0 ? bioSegments.join('\n') : null,
            socials,
            status,
            sourceUrl: cleanOptionalUrl(record.source_url) ?? null,
          },
        }
      }

      const ign = record.ign || record.player || ''
      const gameToken = (record.game_short || record.game || '').toLowerCase()
      const matchedGame =
        games.find(
          (g) =>
            g.shortName.toLowerCase() === gameToken ||
            g.name.toLowerCase() === gameToken ||
            g.slug?.toLowerCase() === gameToken
        ) ?? (games.length === 1 && !gameToken ? games[0] : undefined)

      const orgToken = (record.org_name || record.org || '').toLowerCase()
      const matchedOrg =
        orgToken && orgToken !== 'free agent'
          ? orgs.find(
              (o) =>
                o.name.toLowerCase() === orgToken ||
                o.shortCode.toLowerCase() === orgToken
            )
          : undefined

      const isDup = Boolean(
        matchedGame &&
          existing.some(
            (e) =>
              e.gameId === matchedGame.id &&
              e.ign?.toLowerCase() === ign.toLowerCase()
          )
      )

      const baselineElims = Number(record.baseline_elims || 0) || 0
      const resolvedUrl = record.source_url || sharedSourceUrl || ''
      const resolvedNote = record.stats_source_note || ''
      const error = !ign
        ? 'Missing IGN'
        : !matchedGame
          ? `Unknown game "${record.game_short || record.game || ''}"`
          : baselineElims > 0 && !resolvedNote && !resolvedUrl
            ? 'Baseline kills require source note or proof URL'
            : null

      return {
        index: index + 1,
        label: ign || '(blank)',
        sublabel: `${matchedGame?.shortName ?? '?'} · ${
          matchedOrg ? matchedOrg.name : 'Free Agent'
        } · ${record.role || matchedGame?.rolesSchema?.[0] || 'Player'}`,
        isDup,
        error,
        payload: {
          ign,
          realName: record.real_name || null,
          gameId: matchedGame?.id ?? '',
          currentOrgId: matchedOrg?.id ?? null,
          nationality: record.nationality || 'India',
          role: record.role || matchedGame?.rolesSchema?.[0] || 'Player',
          status:
            record.status === 'benched' ||
            record.status === 'loaned' ||
            record.status === 'free_agent' ||
            record.status === 'retired'
              ? record.status
              : matchedOrg
                ? 'active'
                : 'free_agent',
          baselineElims,
          baselineMatches: Number(record.baseline_matches || 0) || 0,
          statsSourceNote: resolvedNote || null,
          sourceUrl: record.source_url || null,
        },
      }
    })
  }, [rawText, mode, games, orgs, existing, sharedSourceUrl])

  const readyRows = useMemo(
    () =>
      parsedRows.filter(
        (r) => !r.error && (!skipDuplicates || !r.isDup)
      ),
    [parsedRows, skipDuplicates]
  )

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setRawText(reader.result)
    }
    reader.readAsText(file)
  }

  async function handleImport() {
    if (readyRows.length === 0) return
    setImporting(true)
    setResultMsg(null)
    try {
      const endpoint =
        mode === 'players'
          ? '/api/bulk-import/players'
          : mode === 'creators'
            ? '/api/bulk-import/creators'
            : '/api/bulk-import/orgs'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skipDuplicates,
          sourceUrl: sharedSourceUrl.trim() || null,
          rows: readyRows.map((r) => r.payload),
        }),
      })
      const { ok, data, error } = await readApiJson<{
        ok?: boolean
        error?: string
        created?: number
        skipped?: number
        queued?: number
        errors?: string[]
      }>(res, 'Bulk import failed')
      if (!ok || !data) {
        setResultMsg({ ok: false, text: error ?? 'Bulk import failed' })
        return
      }
      setResultMsg({
        ok: true,
        text: `Done: ${data.created ?? 0} created live, ${data.queued ?? 0} sent to Review Queue, ${data.skipped ?? 0} duplicates skipped.`,
        errors: data.errors,
      })
      if ((data.created ?? 0) > 0 || (data.queued ?? 0) > 0) {
        onImported()
      }
    } catch (err) {
      setResultMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Bulk import failed',
      })
    } finally {
      setImporting(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        mode === 'players'
          ? 'Bulk Import Players (CSV / Sheets Paste)'
          : mode === 'creators'
            ? 'Bulk Import Creators (CSV / Sheets Paste)'
            : 'Bulk Import Organizations (CSV / Sheets Paste)'
      }
      subtitle="Paste CSV or Google Sheets rows, inspect duplicate warnings, and import up to 200 records at once."
      maxWidth="max-w-4xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#3B315E] px-4 text-xs font-semibold text-[#A79EC2]"
          >
            Close
          </button>
          <button
            type="button"
            disabled={importing || readyRows.length === 0}
            onClick={handleImport}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B2CD9] px-5 text-xs font-semibold text-white hover:bg-[#5A22BD] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>
              {importing
                ? 'Importing...'
                : `Import ${readyRows.length} Valid Row${readyRows.length === 1 ? '' : 's'}`}
            </span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] hover:border-[#6B2CD9] hover:text-white">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload .CSV</span>
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setRawText(
                  mode === 'players'
                    ? PLAYER_SAMPLE
                    : mode === 'creators'
                      ? CREATOR_SAMPLE
                      : ORG_SAMPLE
                )
              }
              className="h-9 rounded-lg border border-[#3B315E] bg-[#0B0816] px-3 text-xs font-semibold text-[#A79EC2] hover:text-white"
            >
              Load Sample Template
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#F4F1FA]">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="h-4 w-4 accent-[#6B2CD9]"
            />
            Skip existing duplicates
          </label>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-[#A79EC2]">
            Shared Proof / Source URL (optional fallback for rows without URL)
          </label>
          <input
            value={sharedSourceUrl}
            onChange={(e) => setSharedSourceUrl(e.target.value)}
            placeholder="https://liquipedia.net/..."
            className="h-10 w-full rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-xs text-[#F4F1FA]"
          />
        </div>

        <textarea
          rows={6}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={
            mode === 'players'
              ? PLAYER_SAMPLE
              : mode === 'creators'
                ? CREATOR_SAMPLE
                : ORG_SAMPLE
          }
          className="w-full rounded-xl border border-[#4C4075] bg-[#0B0816] p-3 font-mono text-xs text-[#F4F1FA]"
        />

        {resultMsg && (
          <div
            className={`rounded-xl border p-3 text-xs ${
              resultMsg.ok
                ? 'border-[#166534] bg-[#123828] text-[#6EE7B7]'
                : 'border-[#7F1D1D] bg-[#3A121B] text-[#FCA5A5]'
            }`}
          >
            <p className="font-semibold">{resultMsg.text}</p>
            {resultMsg.errors && resultMsg.errors.length > 0 && (
              <ul className="mt-1 list-disc pl-4 text-[#FCA5A5]">
                {resultMsg.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {parsedRows.length > 0 && (
          <div className="max-h-60 overflow-auto rounded-xl border border-[#3B315E] bg-[#0B0816]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#3B315E] bg-[#1A142D] text-[10px] uppercase text-[#C4B5FD]">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Record</th>
                  <th className="px-3 py-2">Mapped Context</th>
                  <th className="px-3 py-2">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B315E]/60">
                {parsedRows.map((row) => (
                  <tr key={row.index}>
                    <td className="px-3 py-2 font-mono text-[#A79EC2]">
                      {row.index}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#F4F1FA]">
                      {row.label}
                    </td>
                    <td className="px-3 py-2 text-[#A79EC2]">{row.sublabel}</td>
                    <td className="px-3 py-2">
                      {row.error ? (
                        <span className="inline-flex items-center gap-1 text-[#FCA5A5]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {row.error}
                        </span>
                      ) : row.isDup ? (
                        <span className="text-[#FDE68A]">
                          {skipDuplicates ? 'Duplicate (Skipped)' : 'Duplicate (Overwrite)'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#6EE7B7]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ready
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ModalDialog>
  )
}
