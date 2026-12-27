import { Hono, type Context } from 'hono'
import { getCmsActorFromContext } from '../middleware/cms-auth'
import type { AdminActor } from '../../services/rbac'
import {
  AI_MCP_TOOLS,
  applyAiImport,
  buildAiOpenApiSpec,
  createAiApiKey,
  executeAiMcpTool,
  getEntityDetailForAi,
  listAiApiKeys,
  listGamesForAi,
  previewAiImport,
  resolveActorFromAiKey,
  revokeAiApiKey,
  searchEntitiesForAi,
  uploadImageBase64ForAi,
  uploadImageFromUrlForAi,
  upsertCreatorForAi,
  upsertOrgForAi,
  upsertPlayerForAi,
  upsertTeamForAi,
  upsertTournamentForAi,
  type AiDetailEntityType,
  type AiImportEntityType,
} from '../../services/ai-bridge'

export const aiRoutes = new Hono()

async function requireAiOrCmsActor(c: Context): Promise<AdminActor | null> {
  const auth = c.req.header('authorization')
  if (auth?.startsWith('Bearer et_ai_')) {
    const rawKey = auth.slice(7).trim()
    return resolveActorFromAiKey(rawKey)
  }
  return getCmsActorFromContext(c)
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

// ============================================================================
// 3. Remote Streamable HTTP MCP Endpoint (Antigravity / Cursor / Claude)
// ============================================================================
aiRoutes.post('/mcp', async (c) => {
  let body: {
    jsonrpc?: string
    id?: string | number | null
    method?: string
    params?: Record<string, unknown>
  }
  try {
    body = await c.req.json()
  } catch {
    return c.json(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
      400
    )
  }

  const reqId = body.id ?? null
  let actor: AdminActor | null = null
  try {
    actor = await requireAiOrCmsActor(c)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Auth error'
    return c.json(
      { jsonrpc: '2.0', id: reqId, error: { code: -32001, message: msg } },
      getErrStatus(msg)
    )
  }

  if (!actor) {
    return c.json(
      {
        jsonrpc: '2.0',
        id: reqId,
        error: {
          code: -32001,
          message:
            'Unauthorized. Provide Authorization: Bearer et_ai_... generated at admin.esportstalks.com/ai-connect.',
        },
      },
      401
    )
  }

  const method = body.method ?? ''

  if (method === 'initialize') {
    return c.json({
      jsonrpc: '2.0',
      id: reqId,
      result: {
        protocolVersion: '2024-11-05',
        serverInfo: {
          name: 'esportstalks-cms-ai-bridge',
          version: '1.0.0',
        },
        capabilities: {
          tools: {},
        },
      },
    })
  }

  if (method === 'notifications/initialized' || method === 'ping') {
    return c.json({ jsonrpc: '2.0', id: reqId, result: {} })
  }

  if (method === 'tools/list') {
    return c.json({
      jsonrpc: '2.0',
      id: reqId,
      result: { tools: AI_MCP_TOOLS },
    })
  }

  if (method === 'tools/call') {
    const toolName = String(body.params?.name ?? '')
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>
    try {
      const result = await executeAiMcpTool(actor, toolName, args)
      return c.json({
        jsonrpc: '2.0',
        id: reqId,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        },
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tool execution failed'
      return c.json({
        jsonrpc: '2.0',
        id: reqId,
        result: {
          isError: true,
          content: [{ type: 'text', text: msg }],
        },
      })
    }
  }

  return c.json({
    jsonrpc: '2.0',
    id: reqId,
    error: { code: -32601, message: `Method not found: ${method}` },
  })
})

// ============================================================================
// 4. REST Tool Wrappers (for ChatGPT Custom GPTs / OpenAPI Actions)
// ============================================================================
aiRoutes.get('/tools/games', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ ok: true, games: await listGamesForAi() })
})

aiRoutes.get('/tools/search', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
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
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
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

aiRoutes.post('/tools/orgs', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await upsertOrgForAi(actor, body)
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save org'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/players', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await upsertPlayerForAi(actor, body)
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save player'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/creators', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await upsertCreatorForAi(actor, body)
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save creator'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/teams', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await upsertTeamForAi(actor, body)
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save team'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/tournaments', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as Record<string, unknown>
    const result = await upsertTournamentForAi(actor, body)
    return c.json({ ok: true, result })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save tournament'
    return c.json({ error: msg }, getErrStatus(msg))
  }
})

aiRoutes.post('/tools/upload-image', async (c) => {
  const actor = await requireAiOrCmsActor(c)
  if (!actor) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const body = (await c.req.json()) as {
      url?: string
      base64?: string
      filename?: string
      folder?: string
      mimeType?: string
    }
    if (body.url) {
      const uploaded = await uploadImageFromUrlForAi(actor, {
        url: body.url,
        filename: body.filename,
        folder: body.folder,
      })
      return c.json({ ok: true, asset: uploaded })
    }
    if (body.base64) {
      const uploaded = await uploadImageBase64ForAi(actor, {
        base64: body.base64,
        filename: body.filename || 'ai-upload.webp',
        folder: body.folder,
        mimeType: body.mimeType,
      })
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
