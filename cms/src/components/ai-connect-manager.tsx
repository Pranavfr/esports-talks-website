'use client'

import { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  ShieldCheck,
  ShieldOff,
  Terminal,
  Trash2,
} from 'lucide-react'

export interface AiKeyItem {
  id: string
  ownerEmail: string
  label: string
  keyPrefix: string
  isActive: boolean
  lastUsedAt: string | null
  usageCount: number
  createdAt: string
  revokedAt: string | null
}

function CopyBlock({
  label,
  content,
}: {
  label: string
  content: string
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#07040F]">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-3.5 py-2">
        <span className="font-mono text-[10px] font-bold tracking-wider text-purple-300 uppercase">
          {label}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/15"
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
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-slate-200">
        {content}
      </pre>
    </div>
  )
}

export function AiConnectManager({
  initialKeys,
  backendBaseUrl,
  actorEmail,
  actorRole,
  requiresReview,
}: {
  initialKeys: AiKeyItem[]
  backendBaseUrl: string
  actorEmail: string
  actorRole: string
  requiresReview: boolean
}) {
  const [keys, setKeys] = useState<AiKeyItem[]>(initialKeys)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newRawKey, setNewRawKey] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [guideTab, setGuideTab] = useState<'mcp' | 'chatgpt' | 'cli'>('mcp')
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
          message: data.error || `HTTP ${res.status} from /api/ai/keys`,
        })
        return
      }
      const list: AiKeyItem[] = Array.isArray(data.keys) ? data.keys : []
      const activeCount = list.filter((k) => k.isActive).length
      setKeys(list)
      setTestResult({
        ok: true,
        latencyMs,
        message: `CMS AI Bridge reachable (${activeCount} active key${activeCount === 1 ? '' : 's'} registered).`,
      })
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start)
      setTestResult({
        ok: false,
        latencyMs,
        message: err instanceof Error ? err.message : 'Network error testing AI Bridge',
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

  const revokeKey = async (id: string) => {
    if (!window.confirm('Revoke this AI key immediately? Any AI client using it will stop working.')) {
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
      setTimeout(() => setCopiedKey(false), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-purple-500/25 bg-gradient-to-br from-[#160D2B] via-[#110A21] to-[#0B0716] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-purple-200 uppercase">
              <Bot className="h-3 w-3" />
              Bring Your Own AI · $0 Token Cost
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold text-white">
              AI Connect (MCP &amp; ChatGPT Actions)
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Connect your own <strong>Antigravity, Claude, Cursor, or ChatGPT</strong> directly
              to EsportsTalks CMS using a personal revocable key. No database password or API
              token sharing needed.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-xs">
            <p className="font-mono text-[10px] text-slate-400 uppercase">Signed In As</p>
            <p className="mt-0.5 font-bold text-white">{actorEmail}</p>
            <p className="mt-1 text-slate-300">
              Role:{' '}
              <span className="font-mono font-semibold text-purple-300">
                {actorRole.replace(/_/g, ' ')}
              </span>
              {requiresReview ? ' · Edits go to Review Queue' : ' · Direct CMS publish'}
            </p>
          </div>
        </div>

        {/* Security Scope Pills */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div className="text-xs">
              <p className="font-bold text-emerald-200">Allowed AI Tools</p>
              <p className="mt-0.5 text-emerald-100/80">
                List games, search duplicates, create/update Orgs, Teams, Players, Creators, and
                upload validated images (max 8 MB JPEG/PNG/WebP/AVIF/GIF) to R2 CDN.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3">
            <ShieldOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="text-xs">
              <p className="font-bold text-rose-200">Permanently Blocked</p>
              <p className="mt-0.5 text-rose-100/80">
                No SQL/DB credentials, no Predictions/ET Coins/Rewards, no Team &amp; Roles, no
                hard deletes, and instant audit logging under your email.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Generate Key Form */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-white">
          <KeyRound className="h-4 w-4 text-purple-300" />
          Generate Personal AI Access Key
        </h2>
        <form onSubmit={createKey} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Key label (e.g. Antigravity Laptop, My ChatGPT GPT)"
            maxLength={64}
            className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-purple-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-purple-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {busy ? 'Generating...' : 'Generate Key'}
          </button>
        </form>

        {error && (
          <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        {newRawKey && (
          <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
              <AlertTriangle className="h-4 w-4" />
              Copy this key now — it will never be shown again!
            </div>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <code className="flex-1 overflow-x-auto rounded-lg border border-amber-400/30 bg-black/50 px-3 py-2 font-mono text-xs text-amber-100">
                {newRawKey}
              </code>
              <button
                type="button"
                onClick={copyNewKey}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-extrabold text-[#190D33] transition hover:bg-amber-300"
              >
                {copiedKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey ? 'Copied!' : 'Copy Key'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Connection Tester */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Activity className="h-4 w-4 text-emerald-400" />
              Live Connection Tester
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Verify your CMS session and AI key store status right now. For testing a specific{' '}
              <code className="text-purple-300">et_ai_...</code> Bearer key, see the{' '}
              <strong>CLI / curl</strong> tab below.
            </p>
          </div>
          <button
            type="button"
            disabled={testBusy}
            onClick={runLiveTest}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
          >
            {testBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Activity className="h-3.5 w-3.5" />
            )}
            {testBusy ? 'Checking...' : 'Run Status Check'}
          </button>
        </div>

        {testResult && (
          <div
            className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              testResult.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            <span className="font-semibold">{testResult.message}</span>
            <span className="font-mono text-[11px] opacity-80">{testResult.latencyMs} ms</span>
          </div>
        )}
      </div>

      {/* Connection Setup Guides */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Terminal className="h-4 w-4 text-purple-300" />
            Connect Your AI Client
          </h2>
          <div className="inline-flex flex-wrap rounded-lg border border-white/10 bg-black/40 p-1">
            <button
              type="button"
              onClick={() => setGuideTab('mcp')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                guideTab === 'mcp' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Antigravity / Cursor / Claude (MCP)
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('chatgpt')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                guideTab === 'chatgpt'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ChatGPT Custom GPT (Actions)
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('cli')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                guideTab === 'cli' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              CLI / curl
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {guideTab === 'mcp' ? (
            <>
              <p className="text-xs text-slate-300">
                Paste this into your MCP config (Antigravity, Cursor, or Claude Desktop) and
                replace <code className="text-purple-300">YOUR_ET_AI_KEY</code> with your key
                above:
              </p>
              <CopyBlock label="Remote MCP JSON Config" content={mcpSnippet} />
              <CopyBlock label="Recommended MCP System Prompt" content={mcpSystemPrompt} />
              <p className="text-[11px] text-slate-400">
                Endpoint: <code className="text-slate-200">{mcpUrl}</code> · Rate limit: 30
                req/min per key.
              </p>
            </>
          ) : guideTab === 'chatgpt' ? (
            <>
              <p className="text-xs text-slate-300">
                In ChatGPT → <strong>Explore GPTs → Create → Actions</strong>:
              </p>
              <ol className="list-inside list-decimal space-y-1 text-xs text-slate-300">
                <li>
                  Click <strong>Import from URL</strong> and paste the OpenAPI Schema URL below.
                </li>
                <li>
                  Set <strong>Authentication</strong> to <strong>API Key → Bearer</strong> and
                  paste your <code className="text-purple-300">et_ai_...</code> key.
                </li>
                <li>Paste the recommended system instructions below into your GPT Instructions.</li>
              </ol>
              <CopyBlock label="OpenAPI 3.1 Schema URL" content={openApiUrl} />
              <CopyBlock label="Recommended GPT Instructions" content={gptInstructions} />
            </>
          ) : (
            <>
              <p className="text-xs text-slate-300">
                Smoke-test your personal <code className="text-purple-300">et_ai_...</code> key
                from any terminal or CI script:
              </p>
              <CopyBlock label="curl Smoke Test Commands" content={curlSmokeTest} />
              <p className="text-[11px] text-slate-400">
                Available REST tool endpoints:{' '}
                <code className="text-slate-200">/api/ai/tools/games</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/search</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/entity</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/orgs</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/players</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/creators</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/teams</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/tournaments</code>,{' '}
                <code className="text-slate-200">/api/ai/tools/upload-image</code>.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Active & Revoked Keys Table */}
      <div className="rounded-2xl border border-white/10 bg-[#100A1F] p-5">
        <h2 className="text-base font-bold text-white">Keys ({keys.length})</h2>
        {keys.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">
            No AI access keys created yet. Generate one above to connect your favorite AI tool.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 font-mono text-[10px] text-slate-400 uppercase">
                  <th className="py-2.5 pr-3">Label</th>
                  <th className="py-2.5 pr-3">Prefix</th>
                  <th className="py-2.5 pr-3">Owner</th>
                  <th className="py-2.5 pr-3">Uses</th>
                  <th className="py-2.5 pr-3">Last Used</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td className="py-2.5 pr-3 font-semibold text-white">{k.label}</td>
                    <td className="py-2.5 pr-3 font-mono text-purple-200">{k.keyPrefix}</td>
                    <td className="py-2.5 pr-3 text-slate-300">{k.ownerEmail}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-300">{k.usageCount}</td>
                    <td className="py-2.5 pr-3 text-slate-400">
                      {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-2.5 pr-3">
                      {k.isActive ? (
                        <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="rounded-md bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                          REVOKED
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {k.isActive && (
                        <button
                          type="button"
                          onClick={() => revokeKey(k.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-3 w-3" />
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
