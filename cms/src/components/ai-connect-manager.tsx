'use client'

import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  KeyRound,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Terminal,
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

type ClientId = 'chatgpt' | 'claude' | 'cursor' | 'vscode' | 'windsurf' | 'cli'

const TEST_PROMPT =
  'Use EsportsTalks to run whoami and tell me my role, permissions, and assigned games.'

function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied!',
  className = '',
}: {
  text: string
  label?: string
  copiedLabel?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      className={
        className ||
        'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15'
      }
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          {copiedLabel}
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </button>
  )
}

function CopyBlock({ label, content }: { label: string; content: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#07060B]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.02] px-3.5 py-2">
        <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          {label}
        </span>
        <CopyButton
          text={content}
          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.05] px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-white/10"
        />
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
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
  const [activeTab, setActiveTab] = useState<'setup' | 'keys' | 'tools' | 'activity'>('setup')
  const [client, setClient] = useState<ClientId>('chatgpt')
  const [showPrompt, setShowPrompt] = useState(false)
  const [keys, setKeys] = useState<AiKeyItem[]>(initialKeys)
  const [activity] = useState<AiActivityItem[]>(initialActivity)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newRawKey, setNewRawKey] = useState<string | null>(null)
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
  const personalUrl = `${mcpUrl}/${placeholderToken}`

  // Derive the current user's personal MCP connection status
  const myKeys = useMemo(
    () => keys.filter((k) => k.ownerEmail.toLowerCase() === actorEmail.toLowerCase()),
    [keys, actorEmail]
  )
  const myActiveKeys = myKeys.filter((k) => k.isActive)
  const myTotalCalls = myKeys.reduce((sum, k) => sum + (k.usageCount || 0), 0)
  const myLastUsedAt = myKeys
    .map((k) => k.lastUsedAt)
    .filter((x): x is string => Boolean(x))
    .sort()
    .pop() ?? null
  const isConnected = myTotalCalls > 0 || Boolean(myLastUsedAt)
  const hasUnusedKey = !isConnected && myActiveKeys.length > 0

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

  const cursorSnippet = JSON.stringify(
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

  const vscodeSnippet = JSON.stringify(
    {
      mcpServers: {
        esportstalks: {
          type: 'http',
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

  const curlSmokeTest = `# Test that your personal MCP key works
curl -sS "${cleanBackend}/api/ai/tools/games" \\
  -H "Authorization: Bearer ${placeholderToken}"

# Search existing orgs before creating duplicates
curl -sS "${cleanBackend}/api/ai/tools/search?q=GodLike&type=org" \\
  -H "Authorization: Bearer ${placeholderToken}"`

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
      setKeys(list)
      const mine = list.filter((k) => k.ownerEmail.toLowerCase() === actorEmail.toLowerCase())
      const calls = mine.reduce((s, k) => s + (k.usageCount || 0), 0)
      if (calls > 0) {
        setTestResult({
          ok: true,
          latencyMs,
          message: `Connected! ${calls} command${calls === 1 ? '' : 's'} received on your account.`,
        })
      } else if (mine.some((k) => k.isActive)) {
        setTestResult({
          ok: false,
          latencyMs,
          message: 'Key ready, but 0 commands sent yet — paste the Step 3 test message in your AI app.',
        })
      } else {
        setTestResult({
          ok: false,
          latencyMs,
          message: 'No active key yet — click Create My Key in Step 1.',
        })
      }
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
        body: JSON.stringify({ label: label.trim() || `${client.toUpperCase()} Key` }),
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
    if (!window.confirm('Revoke this key immediately? Any AI app using it will disconnect.')) {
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

  const clientOptions: { id: ClientId; name: string; tag: string; icon: typeof Bot }[] = [
    { id: 'chatgpt', name: 'ChatGPT', tag: 'Easiest · URL', icon: MessageSquare },
    { id: 'claude', name: 'Claude', tag: 'Easiest · URL', icon: Sparkles },
    { id: 'cursor', name: 'Cursor', tag: 'JSON config', icon: Code2 },
    { id: 'vscode', name: 'VS Code', tag: 'JSON config', icon: Code2 },
    { id: 'windsurf', name: 'Windsurf / AGY', tag: 'JSON config', icon: Bot },
    { id: 'cli', name: 'Advanced / curl', tag: 'OpenAPI & REST', icon: Terminal },
  ]

  const activeKeyCount = keys.filter((k) => k.isActive).length

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header + Live Personal Status */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0B10] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              {isConnected ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected · {myTotalCalls} command{myTotalCalls === 1 ? '' : 's'}
                </span>
              ) : hasUnusedKey ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Almost Done · Send 1 Test Message
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                  Not Connected Yet · Takes 60 Seconds
                </span>
              )}
              <span className="rounded-full border border-white/10 bg-[#15151A] px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                {actorRole.replace(/_/g, ' ')} · {requiresReview ? 'Review Mode' : 'Direct Publish'}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Connect Your AI to EsportsTalks
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
              Let ChatGPT, Claude, Cursor, or any AI app update players, teams, tournaments, and
              images for you safely — using your exact CMS permissions.
              {myLastUsedAt ? (
                <span className="ml-1.5 text-slate-500">
                  Last active: {formatDateTime(myLastUsedAt)}.
                </span>
              ) : null}
            </p>
          </div>

          <button
            type="button"
            disabled={testBusy}
            onClick={runLiveTest}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-[#15151A] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.08] disabled:opacity-50"
          >
            {testBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
            )}
            {testBusy ? 'Checking…' : 'Check Connection'}
          </button>
        </div>

        {testResult && (
          <div
            className={`mt-4 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              testResult.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
            }`}
          >
            <span className="font-medium">{testResult.message}</span>
            <span className="font-mono text-[11px] opacity-80">{testResult.latencyMs} ms</span>
          </div>
        )}

        {/* Simple Navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/10 pt-4">
          {[
            { id: 'setup' as const, label: 'Quick Setup (3 Steps)' },
            { id: 'keys' as const, label: `My Keys (${activeKeyCount})` },
            { id: 'tools' as const, label: `Available Tools (${tools.length})` },
            { id: 'activity' as const, label: 'Activity Log' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === t.id
                  ? 'bg-white text-[#0B0B10]'
                  : 'border border-white/10 bg-[#111115] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: EFFORTLESS 3-STEP QUICK SETUP */}
      {activeTab === 'setup' && (
        <div className="space-y-4">
          {/* STEP 1 */}
          <section className="rounded-2xl border border-white/10 bg-[#0B0B10] p-5">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  newRawKey || myActiveKeys.length > 0
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-white text-[#0B0B10]'
                }`}
              >
                {newRawKey || myActiveKeys.length > 0 ? <Check className="h-4 w-4" /> : '1'}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-white">Create your personal secret key</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Give it a simple name (like &ldquo;My ChatGPT&rdquo; or &ldquo;My Claude&rdquo;).
                  Your new key automatically fills into Step 2 below.
                </p>

                <form onSubmit={createKey} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g. My ChatGPT, Work Claude, Cursor"
                    maxLength={64}
                    className="flex-1 rounded-xl border border-white/15 bg-[#111115] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#0B0B10] transition hover:bg-slate-200 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    {busy ? 'Creating…' : 'Create My Key'}
                  </button>
                </form>

                {error && (
                  <p className="mt-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {error}
                  </p>
                )}

                {newRawKey && (
                  <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                        <CheckCircle2 className="h-4 w-4" />
                        Key created and inserted into Step 2 below!
                      </span>
                      <span className="text-[11px] text-amber-200">
                        Shown once — copy it now if you want to save it.
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <code className="flex-1 overflow-x-auto rounded-lg border border-white/10 bg-[#07060B] px-3 py-2 font-mono text-xs text-emerald-100">
                        {newRawKey}
                      </code>
                      <CopyButton text={newRawKey} label="Copy Key" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* STEP 2 */}
          <section className="rounded-2xl border border-white/10 bg-[#0B0B10] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#0B0B10]">
                2
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-white">Choose your AI app</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Pick the app you already use — follow the exact button names shown inside it.
                </p>

                {/* App Picker Grid */}
                <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {clientOptions.map((opt) => {
                    const Icon = opt.icon
                    const selected = client === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setClient(opt.id)}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-white bg-white/[0.08] text-white'
                            : 'border-white/10 bg-[#111115] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-slate-200" />
                        <span className="mt-2 text-xs font-bold">{opt.name}</span>
                        <span className="mt-0.5 text-[10px] text-slate-400">{opt.tag}</span>
                      </button>
                    )
                  })}
                </div>

                {/* App-Specific Simple Instructions */}
                <div className="mt-4 space-y-3.5 rounded-xl border border-white/10 bg-[#111115] p-4 sm:p-5">
                  {client === 'chatgpt' && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">
                          Connect in ChatGPT (No coding needed)
                        </h3>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          Recommended
                        </span>
                      </div>
                      <ol className="space-y-2 text-xs leading-relaxed text-slate-300">
                        <li>
                          <strong className="text-white">1.</strong> Open{' '}
                          <span className="font-semibold text-white">chatgpt.com</span> → click your
                          profile → <span className="font-semibold text-white">Settings</span> →{' '}
                          <span className="font-semibold text-white">Security / Apps</span> → turn{' '}
                          <span className="font-semibold text-white">Developer Mode ON</span>.
                        </li>
                        <li>
                          <strong className="text-white">2.</strong> Go to{' '}
                          <span className="font-semibold text-white">Plugins / Connectors</span> →
                          click <span className="font-semibold text-white">+</span> → choose{' '}
                          <span className="font-semibold text-white">Add custom MCP server</span>.
                        </li>
                        <li>
                          <strong className="text-white">3.</strong> Name it{' '}
                          <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                            EsportsTalks
                          </code>
                          , paste your personal link below, and set Authentication to{' '}
                          <span className="font-semibold text-white">No authentication</span>.
                        </li>
                        <li>
                          <strong className="text-white">4.</strong> Tick the warning box → click{' '}
                          <span className="font-semibold text-white">Create</span>. In any chat,
                          type{' '}
                          <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                            @EsportsTalks
                          </code>
                          .
                        </li>
                      </ol>
                      <CopyBlock label="Your Personal ChatGPT Link" content={personalUrl} />
                      {!newRawKey && (
                        <p className="text-[11px] text-amber-200/90">
                          Tip: Replace <code>YOUR_ET_AI_KEY</code> with your key (or click{' '}
                          <strong>Create My Key</strong> in Step 1 to auto-fill it).
                        </p>
                      )}
                    </>
                  )}

                  {client === 'claude' && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">
                          Connect in Claude (Web or Desktop)
                        </h3>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          Recommended
                        </span>
                      </div>
                      <ol className="space-y-2 text-xs leading-relaxed text-slate-300">
                        <li>
                          <strong className="text-white">1.</strong> Open{' '}
                          <span className="font-semibold text-white">claude.ai</span> (or Claude
                          Desktop) → open{' '}
                          <span className="font-semibold text-white">Settings / Customize</span>.
                        </li>
                        <li>
                          <strong className="text-white">2.</strong> Click{' '}
                          <span className="font-semibold text-white">Connectors</span> → click{' '}
                          <span className="font-semibold text-white">+</span> → select{' '}
                          <span className="font-semibold text-white">Add custom connector</span>.
                        </li>
                        <li>
                          <strong className="text-white">3.</strong> Name it{' '}
                          <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                            EsportsTalks
                          </code>{' '}
                          and paste your personal Remote MCP URL below.
                        </li>
                        <li>
                          <strong className="text-white">4.</strong> Click{' '}
                          <span className="font-semibold text-white">Add</span>. Done — Claude now
                          has all {tools.length} EsportsTalks tools!
                        </li>
                      </ol>
                      <CopyBlock label="Your Personal Claude Connector URL" content={personalUrl} />
                      <p className="text-[11px] text-slate-400">
                        On Claude Free plan, you can have 1 custom connector active at a time.
                        Team/Enterprise workspaces may need an owner to approve the URL first.
                      </p>
                    </>
                  )}

                  {client === 'cursor' && (
                    <>
                      <h3 className="text-sm font-bold text-white">Connect in Cursor</h3>
                      <p className="text-xs text-slate-300">
                        Paste this into{' '}
                        <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                          ~/.cursor/mcp.json
                        </code>{' '}
                        (global) or{' '}
                        <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                          .cursor/mcp.json
                        </code>{' '}
                        in your project, then restart Cursor.
                      </p>
                      <CopyBlock label="~/.cursor/mcp.json" content={cursorSnippet} />
                    </>
                  )}

                  {client === 'vscode' && (
                    <>
                      <h3 className="text-sm font-bold text-white">
                        Connect in VS Code (GitHub Copilot / MCP)
                      </h3>
                      <p className="text-xs text-slate-300">
                        Paste this into{' '}
                        <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                          .mcp.json
                        </code>{' '}
                        in your workspace root and reload the window (
                        <code className="text-slate-200">Ctrl+Shift+P → Reload Window</code>).
                      </p>
                      <CopyBlock label=".mcp.json" content={vscodeSnippet} />
                    </>
                  )}

                  {client === 'windsurf' && (
                    <>
                      <h3 className="text-sm font-bold text-white">
                        Connect in Windsurf or Antigravity
                      </h3>
                      <p className="text-xs text-slate-300">
                        Add this block to{' '}
                        <code className="rounded bg-white/10 px-1.5 py-0.5 text-white">
                          ~/.codeium/windsurf/mcp_config.json
                        </code>{' '}
                        (Windsurf) or your Antigravity MCP settings, then refresh connectors.
                      </p>
                      <CopyBlock label="mcp_config.json" content={cursorSnippet} />
                    </>
                  )}

                  {client === 'cli' && (
                    <>
                      <h3 className="text-sm font-bold text-white">
                        Custom GPT Actions &amp; Shell Testing
                      </h3>
                      <p className="text-xs text-slate-300">
                        For Custom GPT Actions, import our OpenAPI schema and choose{' '}
                        <strong className="text-white">Bearer</strong> auth with your secret key.
                      </p>
                      <CopyBlock label="OpenAPI Schema URL" content={openApiUrl} />
                      <CopyBlock label="curl Smoke Test" content={curlSmokeTest} />
                    </>
                  )}

                  {/* Optional Collapsible System Instructions */}
                  <div className="border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowPrompt((v) => !v)}
                      className="flex w-full items-center justify-between text-left text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      <span>Optional: Copy recommended AI rules (prevents duplicates)</span>
                      {showPrompt ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showPrompt && (
                      <div className="mt-3">
                        <CopyBlock label="System Prompt / Custom Instructions" content={mcpSystemPrompt} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* STEP 3 */}
          <section className="rounded-2xl border border-white/10 bg-[#0B0B10] p-5">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  isConnected
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-white text-[#0B0B10]'
                }`}
              >
                {isConnected ? <Check className="h-4 w-4" /> : '3'}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-white">Send this first test message</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Paste this into your AI chat. As soon as it runs, your status in Ops Center flips
                  to <strong className="text-emerald-300">Connected</strong> and automatic 12-hour
                  reminders stop immediately.
                </p>

                <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#111115] p-3.5 sm:flex-row sm:items-center">
                  <p className="flex-1 font-mono text-xs text-slate-100">&ldquo;{TEST_PROMPT}&rdquo;</p>
                  <div className="flex shrink-0 items-center gap-2">
                    <CopyButton
                      text={TEST_PROMPT}
                      label="Copy Message"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#0B0B10] transition hover:bg-slate-200"
                    />
                    <button
                      type="button"
                      disabled={testBusy}
                      onClick={runLiveTest}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#15151A] px-3 py-2 text-xs font-semibold text-white transition hover:border-white/30 disabled:opacity-50"
                    >
                      Verify
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Manage API Keys */}
      {activeTab === 'keys' && (
        <section className="rounded-2xl border border-white/10 bg-[#0B0B10]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-white">Issued API Keys</h2>
              <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
                {activeKeyCount} active / {keys.length} total
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className="text-xs font-semibold text-slate-300 underline-offset-4 hover:text-white hover:underline"
            >
              + Create new key in Setup
            </button>
          </div>

          {keys.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-slate-400">
              No API keys yet. Go to <strong>Quick Setup</strong> to create your first key in 60 seconds.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                    <th className="px-5 py-2.5 font-medium">Label</th>
                    <th className="px-3 py-2.5 font-medium">Prefix</th>
                    <th className="px-3 py-2.5 font-medium">Owner</th>
                    <th className="px-3 py-2.5 text-right font-medium">Commands</th>
                    <th className="px-3 py-2.5 font-medium">Rate / Min</th>
                    <th className="px-3 py-2.5 font-medium">Last Used</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {keys.map((k) => (
                    <tr key={k.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-3 font-medium text-white">{k.label}</td>
                      <td className="px-3 py-3 font-mono text-[11px] text-slate-300">
                        {k.keyPrefix}
                      </td>
                      <td className="px-3 py-3 text-slate-400">{k.ownerEmail}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-200">
                        {k.usageCount}
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-slate-300">
                        {actorRole === 'super_admin' && k.isActive ? (
                          <select
                            aria-label={`Rate limit for ${k.label}`}
                            value={
                              k.rateLimitPerMin === null || k.rateLimitPerMin === undefined
                                ? ''
                                : String(k.rateLimitPerMin)
                            }
                            onChange={(e) => updateRateLimit(k.id, e.target.value)}
                            className="rounded border border-white/15 bg-[#15151A] px-1.5 py-0.5 font-mono text-[11px] text-slate-200 focus:border-white/40 focus:outline-none"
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
                      <td className="px-3 py-3 font-mono text-[11px] tabular-nums text-slate-400">
                        {formatDateTime(k.lastUsedAt)}
                      </td>
                      <td className="px-3 py-3">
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
                      <td className="px-5 py-3 text-right">
                        {k.isActive ? (
                          <button
                            type="button"
                            onClick={() => revokeKey(k.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/15"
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
      )}

      {/* TAB 3: Tools Reference */}
      {activeTab === 'tools' && (
        <section className="rounded-2xl border border-white/10 bg-[#0B0B10]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">What Your AI Can Do</h2>
              <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
                {filteredTools.length} / {tools.length} tools
              </span>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Search tool name or task…"
                className="w-full rounded-lg border border-white/10 bg-[#111115] py-1.5 pr-3 pl-8 text-xs text-white placeholder-slate-500 focus:border-white/30 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                  <th className="w-56 px-5 py-2.5 font-medium">Tool Name</th>
                  <th className="px-4 py-2.5 font-medium">What It Does</th>
                  <th className="w-80 px-5 py-2.5 font-medium">Inputs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredTools.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-xs text-slate-500">
                      No tools match &ldquo;{toolSearch}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredTools.map((tool) => (
                    <tr key={tool.name} className="align-top transition hover:bg-white/[0.02]">
                      <td className="px-5 py-3 font-mono text-[11px] font-medium text-white">
                        {tool.name}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{tool.description}</td>
                      <td className="px-5 py-3">
                        {tool.properties.length === 0 ? (
                          <span className="font-mono text-[10px] text-slate-600">none</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {tool.properties.map((prop) => (
                              <span
                                key={prop}
                                className="rounded border border-white/10 bg-[#15151A] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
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

      {/* TAB 4: Activity Log */}
      {activeTab === 'activity' && (
        <section className="rounded-2xl border border-white/10 bg-[#0B0B10]">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">Recent AI Activity</h2>
              <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-300">
                {activity.length} events
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">Latest 60 actions</span>
          </div>

          {activity.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-slate-400">
              No AI connector activity recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                    <th className="w-36 px-5 py-2.5 font-medium">Time</th>
                    <th className="w-52 px-3 py-2.5 font-medium">User</th>
                    <th className="w-56 px-3 py-2.5 font-medium">Action / Tool</th>
                    <th className="w-24 px-3 py-2.5 font-medium">Source</th>
                    <th className="w-20 px-3 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {activity.map((entry) => {
                    const meta = getActivityMeta(entry)
                    return (
                      <tr key={entry.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-5 py-2.5 font-mono text-[11px] tabular-nums text-slate-400">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="truncate px-3 py-2.5 text-slate-300">{entry.actorEmail}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-white">
                          {entry.action}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="inline-flex rounded border border-white/10 bg-[#15151A] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {meta.source}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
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
                        <td className="max-w-md truncate px-5 py-2.5 font-mono text-[11px] text-slate-400">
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
