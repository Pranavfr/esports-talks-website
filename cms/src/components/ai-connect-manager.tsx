'use client'

import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'

export interface AiKeyItem {
  id: string
  ownerEmail: string
  label: string
  keyPrefix: string
  isActive: boolean
  rateLimitPerMin?: number | null
  lastUsedAt: string | null
  usageCount: number
  createdAt: string
  revokedAt: string | null
}

export interface AiActivityItem {
  id: string
  actorEmail: string
  action: string
  entityType: string
  entityId: string | null
  details: Record<string, unknown>
  createdAt: string
}

export interface AiToolSummary {
  name: string
  description: string
  properties: string[]
}

function CopyBlock({ label, content }: { label: string; content: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#090611]">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.02] px-3 py-1.5">
        <span className="font-mono text-[10px] font-medium tracking-wide text-slate-400 uppercase">
          {label}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-slate-200 transition hover:bg-white/10"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
        {content}
      </pre>
    </div>
  )
}

function formatDateTime(value: string | null): string {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getActivityMeta(entry: AiActivityItem): {
  source: 'mcp' | 'key' | 'upload'
  ok: boolean
  summary: string
} {
  const d = entry.details || {}
  const actionLower = entry.action.toLowerCase()
  const sourceVal = typeof d.source === 'string' ? d.source.toLowerCase() : ''

  let source: 'mcp' | 'key' | 'upload' = 'mcp'
  if (
    sourceVal.includes('upload') ||
    actionLower.includes('upload') ||
    actionLower.includes('image')
  ) {
    source = 'upload'
  } else if (
    sourceVal.includes('key') ||
    actionLower.includes('key') ||
    entry.entityType.toLowerCase().includes('key')
  ) {
    source = 'key'
  }

  const ok =
    d.ok !== false &&
    d.success !== false &&
    d.status !== 'error' &&
    !actionLower.includes('fail') &&
    !actionLower.includes('error') &&
    typeof d.error !== 'string'

  const parts: string[] = []
  if (typeof d.tool === 'string' && d.tool) parts.push(`tool=${d.tool}`)
  if (typeof d.label === 'string' && d.label) parts.push(d.label)
  if (typeof d.name === 'string' && d.name) parts.push(d.name)
  if (typeof d.error === 'string' && d.error) parts.push(`err: ${d.error}`)
  if (entry.entityId) parts.push(`id=${entry.entityId}`)

  if (parts.length === 0) {
    const fallbackEntries = Object.entries(d)
      .filter(([, v]) => v !== null && v !== undefined && typeof v !== 'object')
      .slice(0, 3)
      .map(([k, v]) => `${k}=${String(v)}`)
    if (fallbackEntries.length > 0) parts.push(...fallbackEntries)
  }

  return {
    source,
    ok,
    summary: parts.length > 0 ? parts.join(' · ') : entry.entityType || '—',
  }
}

export function AiConnectManager({
  initialKeys,
  initialActivity,
  tools,
  backendBaseUrl,
  actorEmail,
  actorRole,
  requiresReview,
}: {
  initialKeys: AiKeyItem[]
  initialActivity: AiActivityItem[]
  tools: AiToolSummary[]
  backendBaseUrl: string
  actorEmail: string
  actorRole: string
  requiresReview: boolean
}) {
  const [activeTab, setActiveTab] = useState<'keys' | 'tools' | 'activity'>('keys')
  const [keys, setKeys] = useState<AiKeyItem[]>(initialKeys)
  const [activity] = useState<AiActivityItem[]>(initialActivity)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newRawKey, setNewRawKey] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedEndpoint, setCopiedEndpoint] = useState(false)
  const [guideTab, setGuideTab] = useState<'mcp' | 'chatgpt' | 'cli'>('mcp')
  const [toolSearch, setToolSearch] = useState('')
  const [testBusy, setTestBusy] = useState(false)
  const [testResult, setTestResult] = useState<{
    ok: boolean
    latencyMs: number
    message: string
  } | null>(null)

  const cleanBackend = backendBaseUrl.replace(/\/$/, '')
  const mcpUrl = `${cleanBackend}/api/ai/mcp`
  const openApiUrl = `${cleanBackend}/api/ai/openapi.json`
  const placeholderToken = newRawKey || 'YOUR_ET_AI_KEY'

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase()
    if (!q) return tools
    return tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.properties.some((p) => p.toLowerCase().includes(q))
    )
  }, [tools, toolSearch])

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        esportstalks: {
          url: mcpUrl,
          headers: {
            Authorization: `Bearer ${placeholderToken}`,
          },
        },
      },
    },
    null,
    2
  )

  const mcpSystemPrompt = `You are connected to the EsportsTalks CMS via MCP tools.
Follow these rules strictly:
1. Call list_games first when adding players, teams, or tournaments to get valid gameSlug values.
2. Always call search_entities BEFORE creating any org, team, player, creator, or tournament to avoid duplicates.
3. Always call get_entity_detail BEFORE updating an existing record so you preserve existing fields instead of wiping them.
4. For images, call upload_image_from_url (or upload_image_base64) to store them safely on R2 CDN, then attach the returned URL to logoUrl, bannerUrl, or photoUrl.
5. Respect verifiedLocked tournaments and never invent missing facts — ask if required data is unknown.`

  const gptInstructions = `You are a data assistant connected to the EsportsTalks CMS via scoped Actions.
Rules:
1. Always call listGames first when adding players, teams, or tournaments to get valid gameSlug values.
2. Always call searchEntities BEFORE creating any org, team, player, creator, or tournament to prevent duplicates.
3. Always call getEntityDetail before updating an existing record so existing fields are not wiped.
4. If an image URL is given, call uploadImage first so EsportsTalks stores it safely on Cloudflare R2, then attach the returned url to logoUrl/bannerUrl/photoUrl.
5. Keep edits factual and ask the user for missing required fields instead of guessing.`

  const curlSmokeTest = `# 1. List active games (verifies your Bearer key works)
curl -sS "${cleanBackend}/api/ai/tools/games" \\
  -H "Authorization: Bearer ${placeholderToken}"

# 2. Search existing records before creating duplicates
curl -sS "${cleanBackend}/api/ai/tools/search?q=GodLike&type=org" \\
  -H "Authorization: Bearer ${placeholderToken}"

# 3. Fetch full record before updating (avoids wiping fields)
curl -sS "${cleanBackend}/api/ai/tools/entity?type=org&id=godlike-esports" \\
  -H "Authorization: Bearer ${placeholderToken}"`

  const copyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(mcpUrl)
      setCopiedEndpoint(true)
      setTimeout(() => setCopiedEndpoint(false), 1600)
    } catch {
      /* ignore */
    }
  }

  const runLiveTest = async () => {
    setTestBusy(true)
    setTestResult(null)
    const start = performance.now()
    try {
      const res = await fetch('/api/ai/keys', { cache: 'no-store' })
      const latencyMs = Math.round(performance.now() - start)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setTestResult({
          ok: false,
          latencyMs,
          message: data.error || `HTTP ${res.status}`,
        })
        return
      }
      const list: AiKeyItem[] = Array.isArray(data.keys) ? data.keys : []
      const activeCount = list.filter((k) => k.isActive).length
      setKeys(list)
      setTestResult({
        ok: true,
        latencyMs,
        message: `Bridge healthy · ${activeCount} active key${activeCount === 1 ? '' : 's'}`,
      })
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start)
      setTestResult({
        ok: false,
        latencyMs,
        message: err instanceof Error ? err.message : 'Network error',
      })
    } finally {
      setTestBusy(false)
    }
  }

  const createKey = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const res = await fetch('/api/ai/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: label.trim() || 'Personal AI Key' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate key')
      setNewRawKey(data.rawKey)
      setKeys((prev) => [data.key, ...prev])
      setLabel('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create key')
    } finally {
      setBusy(false)
    }
  }

  const updateRateLimit = async (id: string, value: string) => {
    setError(null)
    const rateLimitPerMin = value === '' ? null : Number(value)
    try {
      const res = await fetch(`/api/ai/keys/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rateLimitPerMin }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update rate limit')
      setKeys((prev) =>
        prev.map((k) =>
          k.id === id ? { ...k, rateLimitPerMin: data.rateLimitPerMin ?? null } : k
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update rate limit')
    }
  }

  const revokeKey = async (id: string) => {
    if (!window.confirm('Revoke this key immediately? Any client using it will lose access.')) {
      return
    }
    setError(null)
    try {
      const res = await fetch(`/api/ai/keys/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to revoke key')
      setKeys((prev) =>
        prev.map((k) =>
          k.id === id ? { ...k, isActive: false, revokedAt: new Date().toISOString() } : k
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke key')
    }
  }

  const copyNewKey = async () => {
    if (!newRawKey) return
    try {
      await navigator.clipboard.writeText(newRawKey)
      setCopiedKey(true)
      setTimeout(() => setCopiedKey(false), 1600)
    } catch {
      /* ignore */
    }
  }

  const activeKeyCount = keys.filter((k) => k.isActive).length

  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div className="border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-white">
              MCP Connector &amp; API Keys
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <button
                type="button"
                onClick={copyEndpoint}
                className="inline-flex max-w-full items-center gap-1.5 rounded border border-white/10 bg-[#110D1E] px-2 py-0.5 font-mono text-[11px] text-slate-200 transition hover:border-white/20"
                title="Copy MCP endpoint URL"
              >
                <span className="truncate">{mcpUrl}</span>
                {copiedEndpoint ? (
                  <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3 shrink-0 text-slate-400" />
                )}
              </button>
              <span className="inline-flex items-center rounded border border-white/10 bg-[#110D1E] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {actorRole.replace(/_/g, ' ')} · {requiresReview ? 'Review Queue' : 'Direct Publish'}
              </span>
              <span className="hidden text-slate-500 sm:inline">{actorEmail}</span>
            </div>
          </div>

          {/* Primary Tab Navigation */}
          <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#0D0917] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('keys')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'keys'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Keys &amp; Setup
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tools')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition ${
                activeTab === 'tools'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tools ({tools.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition ${
                activeTab === 'activity'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Activity Log
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: Keys & Setup */}
      {activeTab === 'keys' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(380px,0.85fr)]">
          {/* Left Column: Create Key + Keys Table */}
          <section className="flex flex-col rounded-xl border border-white/10 bg-[#0D0917]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-white">API Keys</h2>
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
                  {activeKeyCount} active / {keys.length} total
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-500">30 req/min per key</span>
            </div>

            {/* Inline Create Key Bar */}
            <div className="border-b border-white/10 bg-[#110D1E] px-4 py-3">
              <form onSubmit={createKey} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Key label (e.g. Antigravity Workstation, Cursor)"
                  maxLength={64}
                  className="flex-1 rounded-md border border-white/10 bg-[#090611] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-purple-400/70 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-purple-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-purple-500 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {busy ? 'Generating…' : 'Generate Key'}
                </button>
              </form>

              {error && (
                <p className="mt-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200">
                  {error}
                </p>
              )}

              {newRawKey && (
                <div className="mt-3 rounded-md border border-amber-400/35 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Secret shown once. Copy and store it securely now.
                  </div>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <code className="flex-1 overflow-x-auto rounded border border-amber-400/25 bg-[#090611] px-2.5 py-1.5 font-mono text-[11px] text-amber-100">
                      {newRawKey}
                    </code>
                    <button
                      type="button"
                      onClick={copyNewKey}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded bg-amber-400 px-3 py-1.5 text-xs font-semibold text-[#110D1E] transition hover:bg-amber-300"
                    >
                      {copiedKey ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey ? 'Copied' : 'Copy Secret'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Keys Table */}
            {keys.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-slate-400">
                No API keys issued yet. Create a key above to connect an MCP or REST client.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                      <th className="px-4 py-2 font-medium">Label</th>
                      <th className="px-3 py-2 font-medium">Prefix</th>
                      <th className="px-3 py-2 font-medium">Owner</th>
                      <th className="px-3 py-2 text-right font-medium">Calls</th>
                      <th className="px-3 py-2 font-medium">Rate / Min</th>
                      <th className="px-3 py-2 font-medium">Last Used</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 text-right font-medium">Revoke</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {keys.map((k) => (
                      <tr key={k.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 font-medium text-white">{k.label}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-300">
                          {k.keyPrefix}
                        </td>
                        <td className="px-3 py-2.5 text-slate-400">{k.ownerEmail}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                          {k.usageCount}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-300">
                          {actorRole === 'super_admin' && k.isActive ? (
                            <select
                              aria-label={`Rate limit for ${k.label}`}
                              value={
                                k.rateLimitPerMin === null || k.rateLimitPerMin === undefined
                                  ? ''
                                  : String(k.rateLimitPerMin)
                              }
                              onChange={(e) => updateRateLimit(k.id, e.target.value)}
                              className="rounded border border-white/15 bg-[#110D1E] px-1.5 py-0.5 font-mono text-[11px] text-slate-200 focus:border-violet-400 focus:outline-none"
                            >
                              <option value="">Role default</option>
                              <option value="0">Unlimited</option>
                              <option value="90">90 / min</option>
                              <option value="180">180 / min</option>
                              <option value="300">300 / min</option>
                              <option value="600">600 / min</option>
                              <option value="1200">1200 / min</option>
                            </select>
                          ) : (
                            <span className="text-slate-400">
                              {k.rateLimitPerMin === 0
                                ? 'Unlimited'
                                : k.rateLimitPerMin
                                  ? `${k.rateLimitPerMin}/min`
                                  : 'Default'}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums text-slate-400">
                          {formatDateTime(k.lastUsedAt)}
                        </td>
                        <td className="px-3 py-2.5">
                          {k.isActive ? (
                            <span className="inline-flex items-center rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                              ACTIVE
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded border border-rose-500/25 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-300">
                              REVOKED
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {k.isActive ? (
                            <button
                              type="button"
                              onClick={() => revokeKey(k.id)}
                              className="inline-flex items-center gap-1 rounded border border-white/10 px-2 py-1 text-[11px] font-medium text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-3 w-3" />
                              Revoke
                            </button>
                          ) : (
                            <span className="font-mono text-[10px] text-slate-600">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Right Column: Client Setup Inspector */}
          <aside className="flex flex-col rounded-xl border border-white/10 bg-[#0D0917]">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <h2 className="text-sm font-semibold text-white">Client Setup Inspector</h2>
              <button
                type="button"
                disabled={testBusy}
                onClick={runLiveTest}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#110D1E] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.06] disabled:opacity-50"
              >
                {testBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Activity className="h-3 w-3 text-emerald-400" />
                )}
                {testBusy ? 'Checking…' : 'Health Check'}
              </button>
            </div>

            {testResult && (
              <div
                className={`flex items-center justify-between gap-2 border-b px-4 py-2 text-[11px] ${
                  testResult.ok
                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/20 bg-rose-500/10 text-rose-200'
                }`}
              >
                <span className="font-medium">{testResult.message}</span>
                <span className="font-mono tabular-nums opacity-80">{testResult.latencyMs} ms</span>
              </div>
            )}

            <div className="flex flex-wrap gap-1 border-b border-white/10 bg-[#110D1E] px-4 py-2">
              <button
                type="button"
                onClick={() => setGuideTab('mcp')}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  guideTab === 'mcp'
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                MCP (Antigravity / Cursor / Claude)
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('chatgpt')}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  guideTab === 'chatgpt'
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ChatGPT MCP
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('cli')}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  guideTab === 'cli'
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                CLI / curl
              </button>
            </div>

            <div className="space-y-3 p-4">
              {guideTab === 'mcp' ? (
                <>
                  <p className="text-xs text-slate-400">
                    Add to your MCP configuration and replace{' '}
                    <code className="text-slate-200">YOUR_ET_AI_KEY</code> with an active secret.
                  </p>
                  <CopyBlock label="mcpServers JSON" content={mcpSnippet} />
                  <CopyBlock label="System Prompt" content={mcpSystemPrompt} />
                </>
              ) : guideTab === 'chatgpt' ? (
                <>
                  <p className="text-xs text-slate-300">
                    Connect all <strong>{tools.length} MCP tools</strong> natively inside ChatGPT
                    using <strong>Developer Mode</strong> (no OAuth setup needed):
                  </p>
                  <ol className="list-inside list-decimal space-y-1.5 text-xs text-slate-400">
                    <li>
                      On ChatGPT web: <span className="text-slate-200">Profile → Settings → Apps &amp; Connectors</span> → turn <span className="text-slate-200">Developer Mode ON</span>.
                    </li>
                    <li>
                      Click <span className="text-slate-200">Add custom MCP server</span> (name it <code className="text-slate-200">EsportsTalks</code>).
                    </li>
                    <li>
                      Paste your personal MCP URL below (replace{' '}
                      <code className="text-slate-200">YOUR_ET_AI_KEY</code> with your key).
                    </li>
                    <li>
                      Set Authentication to <span className="text-slate-200">No authentication</span>{' '}
                      (your revocable key inside the HTTPS path authenticates you).
                    </li>
                    <li>
                      Check the acknowledgment box → <span className="text-slate-200">Create</span>, then type{' '}
                      <code className="text-slate-200">@EsportsTalks</code> in any chat.
                    </li>
                  </ol>
                  <CopyBlock
                    label="Personal ChatGPT MCP URL (No Auth Mode)"
                    content={`${mcpUrl}/${placeholderToken}`}
                  />
                  <CopyBlock label="System Prompt" content={mcpSystemPrompt} />
                  <p className="text-[11px] text-slate-500">
                    Revoking a key disables its personal URL immediately. Using Custom GPT Actions
                    instead? Import <code className="text-slate-400">{openApiUrl}</code> with{' '}
                    <span className="text-slate-400">Bearer</span> auth.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-400">
                    Verify Bearer authentication and inspect tool responses directly from the shell.
                  </p>
                  <CopyBlock label="curl Smoke Test" content={curlSmokeTest} />
                  <div className="rounded-lg border border-white/10 bg-[#110D1E] p-3 font-mono text-[11px] leading-relaxed text-slate-400">
                    <div className="mb-1 text-[10px] tracking-wide text-slate-500 uppercase">
                      REST Endpoints
                    </div>
                    /api/ai/tools/games · /search · /entity · /orgs · /players · /creators · /teams
                    · /tournaments · /upload-image
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Tools Reference */}
      {activeTab === 'tools' && (
        <section className="rounded-xl border border-white/10 bg-[#0D0917]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">Registered MCP Tools</h2>
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
                {filteredTools.length} / {tools.length}
              </span>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Search tool name, description, param…"
                className="w-full rounded-md border border-white/10 bg-[#090611] py-1.5 pr-3 pl-8 text-xs text-white placeholder-slate-500 focus:border-purple-400/70 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                  <th className="w-56 px-4 py-2 font-medium">Tool Name</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="w-80 px-4 py-2 font-medium">Parameters</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredTools.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-xs text-slate-500">
                      No tools match &ldquo;{toolSearch}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredTools.map((tool) => (
                    <tr key={tool.name} className="align-top transition hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-mono text-[11px] font-medium text-purple-200">
                        {tool.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">{tool.description}</td>
                      <td className="px-4 py-2.5">
                        {tool.properties.length === 0 ? (
                          <span className="font-mono text-[10px] text-slate-600">none</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {tool.properties.map((prop) => (
                              <span
                                key={prop}
                                className="rounded border border-white/10 bg-[#110D1E] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                              >
                                {prop}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Activity Log */}
      {activeTab === 'activity' && (
        <section className="rounded-xl border border-white/10 bg-[#0D0917]">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">Recent AI Activity</h2>
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
                {activity.length} events
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">Latest 60 audit entries</span>
          </div>

          {activity.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-slate-400">
              No AI connector activity recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                    <th className="w-36 px-4 py-2 font-medium">Time</th>
                    <th className="w-52 px-3 py-2 font-medium">Actor</th>
                    <th className="w-56 px-3 py-2 font-medium">Action / Tool</th>
                    <th className="w-24 px-3 py-2 font-medium">Source</th>
                    <th className="w-20 px-3 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {activity.map((entry) => {
                    const meta = getActivityMeta(entry)
                    return (
                      <tr key={entry.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-4 py-2 font-mono text-[11px] tabular-nums text-slate-400">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="truncate px-3 py-2 text-slate-300">{entry.actorEmail}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-white">
                          {entry.action}
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex rounded border border-white/10 bg-[#110D1E] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {meta.source}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {meta.ok ? (
                            <span className="inline-flex rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                              OK
                            </span>
                          ) : (
                            <span className="inline-flex rounded border border-rose-500/25 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-300">
                              ERR
                            </span>
                          )}
                        </td>
                        <td className="max-w-md truncate px-4 py-2 font-mono text-[11px] text-slate-400">
                          {meta.summary}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
