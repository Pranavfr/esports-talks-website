import { Hono, type Context } from 'hono'
import { getCmsActorFromContext } from '../middleware/cms-auth'
import type { AdminActor } from '../../services/rbac'
import { triggerFrontendRevalidate } from '../../services/revalidation'
import {
  AI_MCP_TOOLS,
  applyAiImport,
  buildAiOpenApiSpec,
  createAiApiKey,
  executeAiMcpTool,
  getEntityDetailForAi,
  listAiActivityForCms,
  listAiApiKeys,
  listGamesForAi,
  previewAiImport,
  resolveKeyContextFromAiKey,
  revokeAiApiKey,
  searchEntitiesForAi,
  updateAiKeyRateLimit,
  type AiDetailEntityType,
  type AiImportEntityType,
  type AiKeyContext,
} from '../../services/ai-bridge'

export const aiRoutes = new Hono()

async function requireAiOrCmsContext(c: Context): Promise<AiKeyContext | null> {
  const auth = c.req.header('authorization')
  if (auth?.startsWith('Bearer et_ai_')) {
    const rawKey = auth.slice(7).trim()
    return resolveKeyContextFromAiKey(rawKey)
  }
  const actor = await getCmsActorFromContext(c)
  if (!actor) return null
  return { actor, keyLabel: 'CMS Session', keyPrefix: 'session' }
}

function getErrStatus(msg: string): 400 | 403 | 429 | 500 {
  if (/rate limit/i.test(msg)) return 429
  if (/forbidden|permission|verified/i.test(msg)) return 403
  return 400
}

// ============================================================================
// 1. Public OpenAPI 3.1 Schema (for ChatGPT Custom GPTs / Actions)
// ============================================================================
aiRoutes.get('/openapi.json', (c) => {
  const url = new URL(c.req.url)
  const proto = c.req.header('x-forwarded-proto') || url.protocol.replace(':', '')
  const host = c.req.header('x-forwarded-host') || url.host
  const baseUrl = `${proto}://${host}`
  return c.json(buildAiOpenApiSpec(baseUrl))
})

// ============================================================================
// 2. Per-User AI Access Keys (CMS Session Authenticated)
// ============================================================================
aiRoutes.get('/keys', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const keys = await listAiApiKeys(actor)
  return c.json({ ok: true, keys })
})

aiRoutes.post('/keys', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json().catch(() => ({}))) as { label?: string }
    const created = await createAiApiKey(actor, body.label || 'Personal AI Key')
    return c.json({ ok: true, ...created })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to create key'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.patch('/keys/:id', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json().catch(() => ({}))) as {
      rateLimitPerMin?: number | null
    }
    const rawLimit = body.rateLimitPerMin
    const normalized =
      rawLimit === null || rawLimit === undefined || String(rawLimit) === ''
        ? null
        : Number(rawLimit)
    const updated = await updateAiKeyRateLimit(actor, c.req.param('id'), normalized)
    return c.json(updated)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to update key rate limit'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.delete('/keys/:id', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    await revokeAiApiKey(actor, c.req.param('id'))
    return c.json({ ok: true })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to revoke key'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.get('/activity', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  const limitParam = c.req.query('limit')
  const limit = limitParam ? Number(limitParam) : 60
  const entries = await listAiActivityForCms(actor, limit)
  return c.json({ ok: true, entries })
})

// ============================================================================
// 3. Remote Streamable HTTP MCP Endpoints
//    - POST /api/ai/mcp       (Bearer et_ai_... — Antigravity, Cursor, Claude)
//    - POST /api/ai/mcp/:key  (URL token — ChatGPT Developer Mode native MCP)
// ============================================================================
const MCP_REVALIDATE_PATHS: Record<string, string[]> = {
  upsert_org: ['/', '/orgs'],
  upsert_player: ['/', '/players'],
  bulk_upsert_players: ['/', '/players'],
  upsert_creator: ['/', '/creators'],
  bulk_upsert_creators: ['/', '/creators'],
  upsert_team: ['/', '/orgs', '/players'],
  record_transfer: ['/', '/transfers', '/players'],
  upsert_tournament: ['/', '/tournaments', '/live'],
  upsert_tournament_stage: ['/', '/tournaments'],
  add_tournament_teams: ['/', '/tournaments'],
  record_br_match: ['/', '/tournaments', '/live'],
  record_series_match: ['/', '/tournaments', '/live'],
  recalculate_standings: ['/', '/tournaments', '/live'],
  save_overall_standings: ['/', '/tournaments', '/live'],
  conclude_tournament: ['/', '/tournaments', '/live'],
  upsert_article: ['/', '/news'],
  save_ranking_snapshot: ['/', '/rankings'],
  upsert_live_stream: ['/', '/live'],
  upsert_codex_category: ['/codex'],
  upsert_codex_entry: ['/codex'],
  upsert_game: ['/', '/games'],
  upsert_tier: ['/tournaments'],
}

const MCP_REVALIDATE_TAGS: Record<string, string[]> = {
  upsert_org: ['orgs', 'home'],
  upsert_player: ['players', 'home'],
  update_player_achievements: ['players'],
  bulk_upsert_players: ['players', 'home'],
  upsert_creator: ['creators', 'home'],
  bulk_upsert_creators: ['creators', 'home'],
  upsert_team: ['teams', 'orgs', 'players', 'home'],
  record_transfer: ['transfers', 'players', 'home'],
  upsert_tournament: ['tournaments', 'live', 'home'],
  upsert_tournament_stage: ['tournaments'],
  add_tournament_teams: ['tournaments'],
  record_br_match: ['tournaments', 'live', 'home'],
  record_series_match: ['tournaments', 'live', 'home'],
  recalculate_standings: ['tournaments', 'live', 'home'],
  save_overall_standings: ['tournaments', 'live', 'home'],
  conclude_tournament: ['tournaments', 'live', 'home'],
  upsert_article: ['articles', 'home'],
  save_ranking_snapshot: ['rankings', 'home'],
  upsert_live_stream: ['live', 'home'],
  upsert_codex_category: ['codex'],
  upsert_codex_entry: ['codex'],
  upsert_game: ['shell', 'home'],
  upsert_tier: ['tournaments'],
}

const MCP_REVAL_COOLDOWN_MS = 30_000
const lastRevalAtByPath = new Map<string, number>()

function debouncedMcpRevalidate(paths: string[], tags: string[] = []) {
  const now = Date.now()
  const due = paths.filter((p) => {
    const last = lastRevalAtByPath.get(p) ?? 0
    if (now - last < MCP_REVAL_COOLDOWN_MS) return false
    lastRevalAtByPath.set(p, now)
    return true
  })
  const dueTags = tags.filter((t) => {
    const key = `tag:${t}`
    const last = lastRevalAtByPath.get(key) ?? 0
    if (now - last < MCP_REVAL_COOLDOWN_MS) return false
    lastRevalAtByPath.set(key, now)
    return true
  })
  if (due.length > 0 || dueTags.length > 0) {
    triggerFrontendRevalidate(due, dueTags).catch(() => {})
  }
}

const SUPPORTED_MCP_PROTOCOL_VERSIONS = new Set([
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
])

interface JsonRpcRequestPayload {
  jsonrpc?: string
  id?: string | number | null
  method?: string
  params?: Record<string, unknown>
}

async function dispatchMcpRpc(
  item: JsonRpcRequestPayload,
  actor: AdminActor,
  keyCtx: AiKeyContext
): Promise<{
  isNotification: boolean
  payload?: Record<string, unknown>
  protocolVersion?: string
}> {
  const hasId = Object.prototype.hasOwnProperty.call(item, 'id') && item.id !== undefined
  const reqId = hasId ? item.id : null
  const method = item.method ?? ''

  if (!hasId || method.startsWith('notifications/')) {
    if (!hasId) {
      return { isNotification: true }
    }
    return { isNotification: false, payload: { jsonrpc: '2.0', id: reqId, result: {} } }
  }

  if (method === 'initialize') {
    const requestedVersion =
      typeof item.params?.protocolVersion === 'string'
        ? item.params.protocolVersion
        : '2025-03-26'
    const negotiated = SUPPORTED_MCP_PROTOCOL_VERSIONS.has(requestedVersion)
      ? requestedVersion
      : '2025-03-26'
    return {
      isNotification: false,
      protocolVersion: negotiated,
      payload: {
        jsonrpc: '2.0',
        id: reqId,
        result: {
          protocolVersion: negotiated,
          serverInfo: {
            name: 'esportstalks-cms-ai-bridge',
            version: '1.0.0',
          },
          capabilities: {
            tools: { listChanged: false },
          },
        },
      },
    }
  }

  if (method === 'ping') {
    return { isNotification: false, payload: { jsonrpc: '2.0', id: reqId, result: {} } }
  }

  if (method === 'tools/list') {
    return {
      isNotification: false,
      payload: {
        jsonrpc: '2.0',
        id: reqId,
        result: { tools: AI_MCP_TOOLS },
      },
    }
  }

  if (method === 'resources/list') {
    return {
      isNotification: false,
      payload: { jsonrpc: '2.0', id: reqId, result: { resources: [] } },
    }
  }

  if (method === 'resources/templates/list') {
    return {
      isNotification: false,
      payload: { jsonrpc: '2.0', id: reqId, result: { resourceTemplates: [] } },
    }
  }

  if (method === 'prompts/list') {
    return {
      isNotification: false,
      payload: { jsonrpc: '2.0', id: reqId, result: { prompts: [] } },
    }
  }

  if (method === 'tools/call') {
    const toolName = String(item.params?.name ?? '')
    const args = (item.params?.arguments ?? {}) as Record<string, unknown>
    try {
      const result = await executeAiMcpTool(actor, toolName, args, {
        source: 'mcp',
        keyLabel: keyCtx.keyLabel,
        keyPrefix: keyCtx.keyPrefix,
      })
      const revalPaths = MCP_REVALIDATE_PATHS[toolName]
      const revalTags = MCP_REVALIDATE_TAGS[toolName]
      if (revalPaths || revalTags) {
        debouncedMcpRevalidate(revalPaths ?? [], revalTags ?? [])
      }
      return {
        isNotification: false,
        payload: {
          jsonrpc: '2.0',
          id: reqId,
          result: {
            content: [{ type: 'text', text: JSON.stringify(result) }],
          },
        },
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tool execution failed'
      return {
        isNotification: false,
        payload: {
          jsonrpc: '2.0',
          id: reqId,
          result: {
            isError: true,
            content: [{ type: 'text', text: msg }],
          },
        },
      }
    }
  }

  return {
    isNotification: false,
    payload: {
      jsonrpc: '2.0',
      id: reqId,
      error: { code: -32601, message: `Method not found: ${method}` },
    },
  }
}

async function resolveMcpAuthContext(
  c: Context,
  pathKey?: string
): Promise<AiKeyContext | null> {
  if (pathKey && pathKey.startsWith('et_ai_')) {
    return resolveKeyContextFromAiKey(pathKey.trim())
  }
  return requireAiOrCmsContext(c)
}

async function handleMcpRequest(c: Context, pathKey?: string) {
  let parsed: JsonRpcRequestPayload | JsonRpcRequestPayload[]
  try {
    parsed = (await c.req.json()) as JsonRpcRequestPayload | JsonRpcRequestPayload[]
  } catch {
    return c.json(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
      400
    )
  }

  const reqId = Array.isArray(parsed) ? null : (parsed.id ?? null)
  let keyCtx: AiKeyContext | null = null
  try {
    keyCtx = await resolveMcpAuthContext(c, pathKey)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Auth error'
    return c.json(
      { jsonrpc: '2.0', id: reqId, error: { code: -32001, message: msg } },
      getErrStatus(msg)
    )
  }

  if (!keyCtx) {
    return c.json(
      {
        jsonrpc: '2.0',
        id: reqId,
        error: {
          code: -32001,
          message:
            'Unauthorized. Provide Authorization: Bearer et_ai_... or use /api/ai/mcp/<et_ai_key> generated at admin.esportstalks.com/ai-connect.',
        },
      },
      401
    )
  }

  const actor: AdminActor = keyCtx.actor
  const incomingSessionId = c.req.header('mcp-session-id')
  const sessionId = incomingSessionId || crypto.randomUUID()
  c.header('Mcp-Session-Id', sessionId)
  c.header('Cache-Control', 'no-store')
  c.header('Connection', 'keep-alive')

  if (Array.isArray(parsed)) {
    const responses: Record<string, unknown>[] = []
    for (const item of parsed) {
      const out = await dispatchMcpRpc(item, actor, keyCtx)
      if (!out.isNotification && out.payload) {
        responses.push(out.payload)
      }
      if (out.protocolVersion) {
        c.header('Mcp-Protocol-Version', out.protocolVersion)
      }
    }
    if (responses.length === 0) {
      return c.body(null, 202)
    }
    return c.json(responses)
  }

  const out = await dispatchMcpRpc(parsed, actor, keyCtx)
  if (out.protocolVersion) {
    c.header('Mcp-Protocol-Version', out.protocolVersion)
  }
  if (out.isNotification || !out.payload) {
    return c.body(null, 202)
  }
  return c.json(out.payload)
}

function handleMcpGet(c: Context, pathKey?: string) {
  const accept = (c.req.header('accept') ?? '').toLowerCase()
  if (accept.includes('text/event-stream')) {
    // Streamable HTTP spec: return 405 when server does not open an unsolicited GET SSE stream
    c.header('Allow', 'POST, DELETE, OPTIONS')
    return c.text('Method Not Allowed: use POST for Streamable HTTP MCP JSON-RPC.', 405)
  }
  const url = new URL(c.req.url)
  return c.json({
    ok: true,
    service: 'esportstalks-cms-ai-bridge',
    protocol: 'mcp-streamable-http',
    supportedProtocolVersions: Array.from(SUPPORTED_MCP_PROTOCOL_VERSIONS),
    endpoint: `${url.origin}${url.pathname}`,
    toolsCount: AI_MCP_TOOLS.length,
    authMode: pathKey ? 'url-token' : 'bearer-or-session',
  })
}

function handleMcpDelete(c: Context) {
  return c.body(null, 204)
}

aiRoutes.get('/mcp', (c) => handleMcpGet(c))
aiRoutes.get('/mcp/:key', (c) => handleMcpGet(c, c.req.param('key')))
aiRoutes.post('/mcp', (c) => handleMcpRequest(c))
aiRoutes.post('/mcp/:key', (c) => handleMcpRequest(c, c.req.param('key')))
aiRoutes.delete('/mcp', (c) => handleMcpDelete(c))
aiRoutes.delete('/mcp/:key', (c) => handleMcpDelete(c))

// ============================================================================
// 4. REST Tool Wrappers (for ChatGPT Custom GPTs / OpenAPI Actions)
// ============================================================================
aiRoutes.get('/tools/games', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ ok: true, games: await listGamesForAi() })
})

aiRoutes.get('/tools/search', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  const q = c.req.query('q') ?? ''
  const type = (c.req.query('type') ?? 'all') as
    | 'all'
    | 'org'
    | 'team'
    | 'player'
    | 'creator'
    | 'tournament'
  return c.json({ ok: true, ...(await searchEntitiesForAi({ query: q, type })) })
})

aiRoutes.get('/tools/entity', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  const type = (c.req.query('type') ?? '').trim() as AiDetailEntityType
  const id = (c.req.query('id') ?? '').trim()
  if (!['org', 'team', 'player', 'creator', 'tournament'].includes(type)) {
    return c.json(
      { error: 'Invalid type. Use org, team, player, creator, or tournament.' },
      400
    )
  }
  if (!id) {
    return c.json({ error: 'Query param id (UUID or slug) is required.' }, 400)
  }
  const entity = await getEntityDetailForAi(type, id)
  if (!entity) return c.json({ error: `${type} not found` }, 404)
  return c.json({ ok: true, type, entity })
})

aiRoutes.get('/tools/missing-data', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  const entityType = (c.req.query('entityType') ?? 'player').trim()
  if (!['player', 'org', 'creator', 'tournament'].includes(entityType)) {
    return c.json({ error: 'Invalid entityType. Use player, org, creator, or tournament.' }, 400)
  }
  const gameSlug = c.req.query('gameSlug') || undefined
  const missingField = c.req.query('missingField') || 'any'
  const limitParam = c.req.query('limit')
  const offsetParam = c.req.query('offset')
  const result = await executeAiMcpTool(
    ctx.actor,
    'list_missing_data',
    {
      entityType,
      gameSlug,
      missingField,
      limit: limitParam ? Number(limitParam) : undefined,
      offset: offsetParam ? Number(offsetParam) : undefined,
    },
    { source: 'rest', keyLabel: ctx.keyLabel, keyPrefix: ctx.keyPrefix }
  )
  return c.json({ ok: true, ...(result as Record<string, unknown>) })
})

aiRoutes.post('/tools/orgs', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'upsert_org', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save org'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/players', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'upsert_player', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save player'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/bulk-players', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'bulk_upsert_players', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, ...(result as Record<string, unknown>) })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to bulk save players'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/creators', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'upsert_creator', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save creator'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/teams', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'upsert_team', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save team'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/tournaments', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'upsert_tournament', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save tournament'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/tournament-stages', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'upsert_tournament_stage', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save tournament stage'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/tournament-teams', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'add_tournament_teams', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to add tournament teams'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/transfers', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await executeAiMcpTool(ctx.actor, 'record_transfer', body, {
      source: 'rest',
      keyLabel: ctx.keyLabel,
      keyPrefix: ctx.keyPrefix,
    })
    const resObj = result && typeof result === 'object' ? (result as Record<string, unknown>) : null
    if (resObj?.ok === false) {
      return c.json({ ok: false, error: String(resObj.error ?? 'Transfer failed') }, 400)
    }
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to record transfer'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/upload-image', async (c) => {
  const ctx = await requireAiOrCmsContext(c)
  if (!ctx) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      url?: string
      base64?: string
      filename?: string
      folder?: string
      mimeType?: string
    }
    if (body.url) {
      const uploaded = await executeAiMcpTool(
        ctx.actor,
        'upload_image_from_url',
        { url: body.url, filename: body.filename, folder: body.folder },
        { source: 'rest', keyLabel: ctx.keyLabel, keyPrefix: ctx.keyPrefix }
      )
      return c.json({ ok: true, asset: uploaded })
    }
    if (body.base64) {
      const uploaded = await executeAiMcpTool(
        ctx.actor,
        'upload_image_base64',
        {
          base64: body.base64,
          filename: body.filename || 'ai-upload.webp',
          folder: body.folder,
          mimeType: body.mimeType,
        },
        { source: 'rest', keyLabel: ctx.keyLabel, keyPrefix: ctx.keyPrefix }
      )
      return c.json({ ok: true, asset: uploaded })
    }
    return c.json({ error: 'Provide either url or base64 image data.' }, 400)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Image upload failed'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

// ============================================================================
// 5. Bulk JSON Import (for CMS /ai-import)
// ============================================================================
aiRoutes.post('/import/preview', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      entityType: AiImportEntityType
      items: Record<string, unknown>[]
    }
    if (!Array.isArray(body.items)) {
      return c.json({ error: 'items must be a JSON array' }, 400)
    }
    const preview = await previewAiImport(actor, body.entityType, body.items)
    return c.json({ ok: true, ...preview })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Preview failed'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/import/apply', async (c) => {
  const actor = await getCmsActorFromContext(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      entityType: AiImportEntityType
      items: Record<string, unknown>[]
    }
    if (!Array.isArray(body.items)) {
      return c.json({ error: 'items must be a JSON array' }, 400)
    }
    const result = await applyAiImport(actor, body.entityType, body.items)
    return c.json({ ok: true, ...result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Import failed'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})
