import { and, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { articles, auditLogs, reviewQueue } from '../db/schema/editorial'
import { games, orgs, players, rosterTenures, teams, transfers } from '../db/schema/esports'
import { playerTournamentStats, tournamentParticipants, tournaments } from '../db/schema/tournaments'

const BOT_EMAIL = 'news-bot@esportstalks.in'

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
}

function stripJsonFence(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()
}

function extractJsonObject<T>(raw: string): T | null {
  const cleaned = stripJsonFence(raw)
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T
  } catch {
    return null
  }
}

/**
 * Shared free-tier LLM runner matching news-automation.ts provider priority:
 * Groq (openai/gpt-oss-120b -> 20b) -> Gemini (gemini-flash-latest -> gemma-4-31b-it) -> OpenRouter -> OpenAI
 */
async function callFreeLlmText(prompt: string, maxTokens = 1200): Promise<{ text: string; provider: string } | null> {
  const groqKey = process.env.GROQ_API_KEY?.trim()
  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim()
  const openAiKey = process.env.OPENAI_API_KEY?.trim()

  const callOpenAiCompat = async (
    endpoint: string,
    apiKey: string,
    model: string,
    extraHeaders?: Record<string, string>
  ): Promise<string | null> => {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          ...(extraHeaders ?? {}),
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.25,
          max_tokens: maxTokens,
        }),
      })
      if (!res.ok) return null
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const content = json.choices?.[0]?.message?.content?.trim()
      return content || null
    } catch {
      return null
    }
  }

  if (groqKey) {
    for (const model of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
      const text = await callOpenAiCompat(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        model
      )
      if (text) return { text, provider: `groq:${model}` }
    }
  }

  if (geminiKey) {
    for (const model of ['gemini-flash-latest', 'gemma-4-31b-it']) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.25, maxOutputTokens: maxTokens },
            }),
          }
        )
        if (!res.ok) continue
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
        }
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
        if (text) return { text, provider: `gemini:${model}` }
      } catch {
        // try next model
      }
    }
  }

  if (openRouterKey) {
    const text = await callOpenAiCompat(
      'https://openrouter.ai/api/v1/chat/completions',
      openRouterKey,
      'meta-llama/llama-3.3-70b-instruct:free',
      { 'HTTP-Referer': 'https://esportstalks.com', 'X-Title': 'EsportsTalks Bot' }
    )
    if (text) return { text, provider: 'openrouter:llama-3.3-70b-free' }
  }

  if (openAiKey) {
    const text = await callOpenAiCompat(
      'https://api.openai.com/v1/chat/completions',
      openAiKey,
      'gpt-4o-mini'
    )
    if (text) return { text, provider: 'openai:gpt-4o-mini' }
  }

  return null
}

async function recordBotAudit(action: string, entityType: string, entityId: string | null, summary: string) {
  try {
    const db = getDb()
    await db.insert(auditLogs).values({
      actorEmail: BOT_EMAIL,
      action,
      entityType,
      entityId,
      afterData: { summary },
    })
  } catch {
    // non-fatal
  }
}

// ============================================================================
// #1 — ROSTERMANIA WIRE AUTO-DETECTOR
// ============================================================================
export async function runRostermaniaAutoDetector(options?: { maxArticles?: number }) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const maxArticles = Math.min(Math.max(options?.maxArticles ?? 6, 1), 15)

  const recentArticles = await db
    .select({
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      excerpt: articles.excerpt,
      contentMarkdown: articles.contentMarkdown,
      gameId: articles.gameId,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .where(eq(articles.status, 'published'))
    .orderBy(desc(articles.publishedAt))
    .limit(40)

  const transferKeywords =
    /\b(sign|signs|signed|join|joins|joined|part|parts ways|release|releases|released|loan|bench|benches|benched|retire|retires|retired|acquire|acquires|acquired|transfer|roster|free agent)\b/i

  const candidates = recentArticles
    .filter((a) => transferKeywords.test(`${a.title} ${a.excerpt}`))
    .slice(0, maxArticles)

  const [allPlayers, allOrgs, allGames, existingTransfers, pendingQueue] = await Promise.all([
    db.select({ id: players.id, ign: players.ign, gameId: players.gameId }).from(players),
    db.select({ id: orgs.id, name: orgs.name, shortCode: orgs.shortCode }).from(orgs),
    db.select({ id: games.id, slug: games.slug }).from(games),
    db
      .select({ playerId: transfers.playerId, transferType: transfers.transferType, summary: transfers.summary, sourceUrl: transfers.sourceUrl })
      .from(transfers)
      .orderBy(desc(transfers.announcedAt))
      .limit(120),
    db
      .select({ entityType: reviewQueue.entityType, sourceUrl: reviewQueue.sourceUrl, status: reviewQueue.status })
      .from(reviewQueue)
      .where(eq(reviewQueue.entityType, 'transfer'))
      .orderBy(desc(reviewQueue.createdAt))
      .limit(100),
  ])

  const playerByIgn = new Map<string, { id: string; ign: string; gameId: string }>()
  for (const p of allPlayers) {
    playerByIgn.set(p.ign.trim().toLowerCase(), p)
  }
  const orgByKey = new Map<string, { id: string; name: string }>()
  for (const o of allOrgs) {
    orgByKey.set(o.name.trim().toLowerCase(), { id: o.id, name: o.name })
    if (o.shortCode) orgByKey.set(o.shortCode.trim().toLowerCase(), { id: o.id, name: o.name })
  }
  const gameIdBySlug = new Map(allGames.map((g) => [g.slug.toLowerCase(), g.id]))

  const seenTransferKeys = new Set(
    existingTransfers.map((t) => `${t.playerId}:${t.transferType.toLowerCase()}:${(t.sourceUrl ?? '').toLowerCase()}`)
  )
  const seenQueueUrls = new Set(pendingQueue.map((q) => (q.sourceUrl ?? '').toLowerCase()).filter(Boolean))

  let scanned = 0
  let insertedDirect = 0
  let queuedForReview = 0
  const created: Array<{ playerIgn: string; type: string; mode: 'direct' | 'queued'; provider: string }> = []

  for (const art of candidates) {
    const sourceUrl = `https://esportstalks.com/news/${art.slug}`
    if (seenQueueUrls.has(sourceUrl.toLowerCase())) continue
    scanned += 1

    const prompt = [
      'Extract ANY concrete esports player roster moves (signed, released, benched, loan, retired) explicitly stated in this article.',
      'Return STRICT JSON ONLY (no markdown fences):',
      '{"moves": [{"playerIgn": string, "gameSlug": string | null, "fromTeam": string | null, "toTeam": string | null, "transferType": "signed" | "released" | "benched" | "loan" | "retired", "credibility": "official" | "confirmed" | "rumor", "summary": string (max 160 chars)}]}',
      'If there are NO specific player roster moves, return {"moves": []}. Never invent names or teams.',
      '',
      `Title: ${art.title}`,
      `Body: ${art.contentMarkdown.slice(0, 2200)}`,
    ].join('\n')

    const llm = await callFreeLlmText(prompt, 700)
    if (!llm) continue

    const parsed = extractJsonObject<{
      moves?: Array<{
        playerIgn?: string
        gameSlug?: string | null
        fromTeam?: string | null
        toTeam?: string | null
        transferType?: string
        credibility?: string
        summary?: string
      }>
    }>(llm.text)

    const moves = Array.isArray(parsed?.moves) ? parsed!.moves.slice(0, 4) : []
    for (const move of moves) {
      const ign = String(move.playerIgn ?? '').trim()
      if (!ign) continue
      const tType = ['signed', 'released', 'benched', 'loan', 'retired'].includes(
        String(move.transferType ?? '').toLowerCase()
      )
        ? String(move.transferType).toLowerCase()
        : 'signed'
      const cred = ['official', 'confirmed', 'rumor'].includes(
        String(move.credibility ?? '').toLowerCase()
      )
        ? String(move.credibility).toLowerCase()
        : 'rumor'
      const summary = String(move.summary || `${ign} ${tType} move reported in ${art.title}`).slice(0, 200)

      const matchedPlayer = playerByIgn.get(ign.toLowerCase())
      const fromOrg = move.fromTeam ? orgByKey.get(move.fromTeam.trim().toLowerCase()) : undefined
      const toOrg = move.toTeam ? orgByKey.get(move.toTeam.trim().toLowerCase()) : undefined
      const resolvedGameId =
        matchedPlayer?.gameId ??
        art.gameId ??
        (move.gameSlug ? gameIdBySlug.get(move.gameSlug.toLowerCase()) : undefined) ??
        null

      if (matchedPlayer && resolvedGameId && (cred === 'official' || cred === 'confirmed')) {
        const dedupKey = `${matchedPlayer.id}:${tType}:${sourceUrl.toLowerCase()}`
        if (seenTransferKeys.has(dedupKey)) continue
        seenTransferKeys.add(dedupKey)

        await db.insert(transfers).values({
          gameId: resolvedGameId,
          playerId: matchedPlayer.id,
          fromOrgId: fromOrg?.id ?? null,
          toOrgId: toOrg?.id ?? null,
          transferType: tType,
          credibility: cred,
          summary,
          sourceUrl,
          announcedAt: art.publishedAt ?? new Date(),
        })
        insertedDirect += 1
        created.push({ playerIgn: matchedPlayer.ign, type: tType, mode: 'direct', provider: llm.provider })
      } else {
        seenQueueUrls.add(sourceUrl.toLowerCase())
        await db.insert(reviewQueue).values({
          submittedByEmail: BOT_EMAIL,
          entityType: 'transfer',
          entityId: matchedPlayer?.id ?? null,
          action: 'create',
          status: 'pending',
          sourceUrl,
          payload: {
            playerIgn: ign,
            playerId: matchedPlayer?.id ?? null,
            gameId: resolvedGameId,
            gameSlug: move.gameSlug ?? null,
            fromTeamName: move.fromTeam ?? null,
            fromOrgId: fromOrg?.id ?? null,
            toTeamName: move.toTeam ?? null,
            toOrgId: toOrg?.id ?? null,
            transferType: tType,
            credibility: cred,
            summary,
            sourceArticleId: art.id,
            detectedBy: llm.provider,
          },
        })
        queuedForReview += 1
        created.push({ playerIgn: ign, type: tType, mode: 'queued', provider: llm.provider })
      }
    }
  }

  if (insertedDirect > 0 || queuedForReview > 0) {
    await recordBotAudit(
      'rostermania_auto_detect',
      'transfer',
      null,
      `Scanned ${scanned} articles: ${insertedDirect} direct, ${queuedForReview} queued`
    )
  }

  return { scanned, insertedDirect, queuedForReview, created }
}

// ============================================================================
// #3 — DATA HEALTH & MISSING BIO ENRICHER (Players & Orgs)
// ============================================================================
export async function runBioEnricher(options?: { maxPlayers?: number; maxOrgs?: number }) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const maxPlayers = Math.min(Math.max(options?.maxPlayers ?? 4, 0), 10)
  const maxOrgs = Math.min(Math.max(options?.maxOrgs ?? 3, 0), 10)

  const gameMap = new Map(
    (await db.select({ id: games.id, name: games.name, slug: games.slug }).from(games)).map((g) => [g.id, g])
  )

  let enrichedPlayers = 0
  let enrichedOrgs = 0
  const updated: Array<{ type: 'player' | 'org'; name: string; provider: string }> = []

  if (maxPlayers > 0) {
    const candidatePlayers = await db
      .select({
        id: players.id,
        ign: players.ign,
        realName: players.realName,
        nationality: players.nationality,
        role: players.role,
        gameId: players.gameId,
        bio: players.bio,
        totalElims: players.totalElims,
        matchesPlayed: players.matchesPlayed,
        achievements: players.achievements,
      })
      .from(players)
      .orderBy(desc(players.matchesPlayed), desc(players.totalElims))
      .limit(120)

    const needsBio = candidatePlayers
      .filter((p) => !p.bio || p.bio.trim().length < 25)
      .slice(0, maxPlayers)

    for (const p of needsBio) {
      const tenureRows = await db
        .select({ orgNameSnapshot: rosterTenures.orgNameSnapshot, role: rosterTenures.role, isCurrent: rosterTenures.isCurrent })
        .from(rosterTenures)
        .where(eq(rosterTenures.playerId, p.id))
        .limit(6)
      const gName = gameMap.get(p.gameId)?.name ?? 'Esports'
      const achNames = (p.achievements ?? []).slice(0, 4).map((a) => `${a.title}${a.year ? ` (${a.year})` : ''}`)

      const prompt = [
        'Write a crisp, factual 2-3 sentence esports wiki bio strictly from the verified facts below.',
        'Do NOT invent any dates, earnings, teams, or awards not listed. Keep it neutral, clean, plain text (no markdown headers). Max 340 chars.',
        '',
        `IGN: ${p.ign}`,
        p.realName ? `Real Name: ${p.realName}` : '',
        `Game: ${gName}`,
        p.nationality ? `Nationality: ${p.nationality}` : '',
        p.role ? `Role: ${p.role}` : '',
        p.matchesPlayed > 0 ? `Tracked Matches: ${p.matchesPlayed}` : '',
        p.totalElims > 0 ? `Tracked Eliminations/Kills: ${p.totalElims}` : '',
        tenureRows.length > 0
          ? `Orgs: ${tenureRows.map((t) => `${t.orgNameSnapshot}${t.isCurrent ? ' (current)' : ''}`).join(', ')}`
          : '',
        achNames.length > 0 ? `Awards: ${achNames.join('; ')}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      const llm = await callFreeLlmText(prompt, 240)
      if (!llm || llm.text.length < 30) continue
      const cleanBio = llm.text.replace(/^["']|["']$/g, '').trim().slice(0, 480)
      await db.update(players).set({ bio: cleanBio }).where(eq(players.id, p.id))
      enrichedPlayers += 1
      updated.push({ type: 'player', name: p.ign, provider: llm.provider })
    }
  }

  if (maxOrgs > 0) {
    const candidateOrgs = await db
      .select({
        id: orgs.id,
        name: orgs.name,
        shortCode: orgs.shortCode,
        region: orgs.region,
        foundedYear: orgs.foundedYear,
        headquarters: orgs.headquarters,
        bio: orgs.bio,
      })
      .from(orgs)
      .limit(120)

    const needsBio = candidateOrgs
      .filter((o) => !o.bio || o.bio.trim().length < 25)
      .slice(0, maxOrgs)

    for (const o of needsBio) {
      const prompt = [
        'Write a crisp, factual 2-sentence esports organisation wiki bio strictly from the verified facts below.',
        'Do NOT invent rosters, sponsors, or achievements not listed. Plain text only, max 300 chars.',
        '',
        `Organisation: ${o.name}${o.shortCode ? ` (${o.shortCode})` : ''}`,
        o.region ? `Region: ${o.region}` : '',
        o.foundedYear ? `Founded: ${o.foundedYear}` : '',
        o.headquarters ? `Headquarters: ${o.headquarters}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      const llm = await callFreeLlmText(prompt, 200)
      if (!llm || llm.text.length < 25) continue
      const cleanBio = llm.text.replace(/^["']|["']$/g, '').trim().slice(0, 420)
      await db.update(orgs).set({ bio: cleanBio }).where(eq(orgs.id, o.id))
      enrichedOrgs += 1
      updated.push({ type: 'org', name: o.name, provider: llm.provider })
    }
  }

  if (enrichedPlayers > 0 || enrichedOrgs > 0) {
    await recordBotAudit(
      'bio_enricher',
      'player',
      null,
      `Enriched ${enrichedPlayers} player bios & ${enrichedOrgs} org bios`
    )
  }

  return { enrichedPlayers, enrichedOrgs, updated }
}

// ============================================================================
// #4 — AUTO SEO & INTERNAL LINK INJECTOR
// ============================================================================
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function injectInternalLinks(
  markdown: string,
  targets: Array<{ name: string; href: string }>,
  maxLinks = 5
): { updated: string; added: number } {
  const lines = markdown.split('\n')
  let added = 0
  let inCodeBlock = false
  const usedHrefs = new Set<string>()

  const sortedTargets = [...targets]
    .filter((t) => t.name.length >= 4 && !markdown.includes(`](${t.href})`))
    .sort((a, b) => b.name.length - a.name.length)

  const outLines = lines.map((line) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock
      return line
    }
    if (inCodeBlock || added >= maxLinks) return line
    if (trimmed.startsWith('#') || trimmed.startsWith('---') || trimmed.startsWith('![') || trimmed.startsWith('*Source:')) {
      return line
    }

    let nextLine = line
    for (const target of sortedTargets) {
      if (added >= maxLinks) break
      if (usedHrefs.has(target.href)) continue
      // Skip lines that already link this text or target inside brackets
      const re = new RegExp(`(?<!\\[|\\/|\\w)(${escapeRegex(target.name)})(?!\\]|\\)|\\w)`, 'i')
      if (!re.test(nextLine)) continue
      // Avoid linking inside an existing markdown link span on the same line
      if (/\[[^\]]*\]\([^)]*\)/.test(nextLine)) {
        const stripped = nextLine.replace(/\[[^\]]*\]\([^)]*\)/g, '')
        if (!re.test(stripped)) continue
      }
      nextLine = nextLine.replace(re, `[$1](${target.href})`)
      usedHrefs.add(target.href)
      added += 1
    }
    return nextLine
  })

  return { updated: outLines.join('\n'), added }
}

export async function runArticleSeoAndLinker(options?: { maxArticles?: number }) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const maxArticles = Math.min(Math.max(options?.maxArticles ?? 8, 1), 20)

  const [recentArticles, orgRows, tourneyRows, gameRows] = await Promise.all([
    db
      .select({
        id: articles.id,
        title: articles.title,
        slug: articles.slug,
        excerpt: articles.excerpt,
        contentMarkdown: articles.contentMarkdown,
        tags: articles.tags,
      })
      .from(articles)
      .where(eq(articles.status, 'published'))
      .orderBy(desc(articles.publishedAt))
      .limit(maxArticles),
    db.select({ name: orgs.name, slug: orgs.slug }).from(orgs).limit(200),
    db
      .select({ name: tournaments.name, shortName: tournaments.shortName, slug: tournaments.slug, gameId: tournaments.gameId })
      .from(tournaments)
      .where(and(isNull(tournaments.archivedAt), ne(tournaments.status, 'draft')))
      .limit(200),
    db.select({ id: games.id, slug: games.slug }).from(games),
  ])

  const gameSlugById = new Map(gameRows.map((g) => [g.id, g.slug]))
  const targets: Array<{ name: string; href: string }> = [
    ...orgRows.map((o) => ({ name: o.name, href: `/orgs/${o.slug}` })),
    ...tourneyRows.map((t) => {
      const gSlug = gameSlugById.get(t.gameId) ?? 'bgmi'
      return { name: t.name, href: `/${gSlug}/tournaments/${t.slug}` }
    }),
  ]

  let articlesUpdated = 0
  let linksInjected = 0
  let seoGenerated = 0

  for (const art of recentArticles) {
    let nextExcerpt = art.excerpt
    let nextTags = Array.isArray(art.tags) ? art.tags : []
    let changed = false

    if (!nextExcerpt || nextExcerpt.trim().length < 40 || nextTags.length === 0) {
      const llm = await callFreeLlmText(
        [
          'Generate crisp SEO metadata for this esports article. Return STRICT JSON only:',
          '{"excerpt": string (1 sentence, 90-170 chars), "tags": string[] (3-5 short tags)}',
          `Title: ${art.title}`,
          `Body: ${art.contentMarkdown.slice(0, 1400)}`,
        ].join('\n'),
        220
      )
      if (llm) {
        const parsed = extractJsonObject<{ excerpt?: string; tags?: string[] }>(llm.text)
        if (parsed?.excerpt && (!nextExcerpt || nextExcerpt.trim().length < 40)) {
          nextExcerpt = String(parsed.excerpt).trim().slice(0, 220)
          changed = true
          seoGenerated += 1
        }
        if (Array.isArray(parsed?.tags) && parsed.tags.length > 0 && nextTags.length === 0) {
          nextTags = parsed.tags.slice(0, 5).map((t) => String(t).trim()).filter(Boolean)
          changed = true
        }
      }
    }

    const linkResult = injectInternalLinks(art.contentMarkdown, targets, 5)
    if (linkResult.added > 0) {
      linksInjected += linkResult.added
      changed = true
    }

    if (changed) {
      await db
        .update(articles)
        .set({
          excerpt: nextExcerpt,
          tags: nextTags,
          contentMarkdown: linkResult.updated,
          updatedAt: new Date(),
        })
        .where(eq(articles.id, art.id))
      articlesUpdated += 1
    }
  }

  if (articlesUpdated > 0) {
    await recordBotAudit(
      'article_seo_linker',
      'article',
      null,
      `Updated ${articlesUpdated} articles (${linksInjected} internal links, ${seoGenerated} SEO excerpts)`
    )
  }

  return { checked: recentArticles.length, articlesUpdated, linksInjected, seoGenerated }
}

// ============================================================================
// #5 — TOURNAMENT LIFECYCLE AUTO-FLIP & POST-EVENT RECAP BOT
// ============================================================================
export async function runTournamentLifecycleAndRecap(options?: { maxRecaps?: number }) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const now = new Date()
  const maxRecaps = Math.min(Math.max(options?.maxRecaps ?? 1, 0), 3)

  const activeTourneys = await db
    .select({
      id: tournaments.id,
      gameId: tournaments.gameId,
      slug: tournaments.slug,
      name: tournaments.name,
      tier: tournaments.tier,
      status: tournaments.status,
      prizePoolUsd: tournaments.prizePoolUsd,
      prizePoolInr: tournaments.prizePoolInr,
      startsAt: tournaments.startsAt,
      endsAt: tournaments.endsAt,
      region: tournaments.region,
      venue: tournaments.venue,
    })
    .from(tournaments)
    .where(and(isNull(tournaments.archivedAt), inArray(tournaments.status, ['upcoming', 'live'])))

  let flippedToLive = 0
  let flippedToCompleted = 0
  const justCompleted: typeof activeTourneys = []

  for (const t of activeTourneys) {
    const startMs = t.startsAt ? new Date(t.startsAt).getTime() : null
    const endMs = t.endsAt ? new Date(t.endsAt).getTime() : null
    const nowMs = now.getTime()

    if (endMs && endMs < nowMs) {
      await db.update(tournaments).set({ status: 'completed' }).where(eq(tournaments.id, t.id))
      flippedToCompleted += 1
      justCompleted.push(t)
    } else if (t.status === 'upcoming' && startMs && startMs <= nowMs && (!endMs || endMs >= nowMs)) {
      await db.update(tournaments).set({ status: 'live' }).where(eq(tournaments.id, t.id))
      flippedToLive += 1
    }
  }

  let recapsPublished = 0
  const recaps: Array<{ tournamentName: string; articleSlug: string; provider: string }> = []

  if (maxRecaps > 0) {
    const gameRows = await db.select({ id: games.id, name: games.name, slug: games.slug }).from(games)
    const gameById = new Map(gameRows.map((g) => [g.id, g]))

    // Candidates: tournaments flipped right now OR completed in DB without a recap article yet
    const recapPool =
      justCompleted.length > 0
        ? justCompleted
        : await db
            .select({
              id: tournaments.id,
              gameId: tournaments.gameId,
              slug: tournaments.slug,
              name: tournaments.name,
              tier: tournaments.tier,
              status: tournaments.status,
              prizePoolUsd: tournaments.prizePoolUsd,
              prizePoolInr: tournaments.prizePoolInr,
              startsAt: tournaments.startsAt,
              endsAt: tournaments.endsAt,
              region: tournaments.region,
              venue: tournaments.venue,
            })
            .from(tournaments)
            .where(and(isNull(tournaments.archivedAt), eq(tournaments.status, 'completed')))
            .orderBy(desc(tournaments.endsAt))
            .limit(12)

    for (const t of recapPool) {
      if (recapsPublished >= maxRecaps) break
      const existing = await db
        .select({ id: articles.id })
        .from(articles)
        .where(eq(articles.tournamentId, t.id))
        .limit(1)
      if (existing.length > 0) continue

      const topParts = await db
        .select({
          teamId: tournamentParticipants.teamId,
          teamName: teams.name,
          placement: tournamentParticipants.finalPlacement,
          prizeUsd: tournamentParticipants.prizeWonUsd,
          prizeInr: tournamentParticipants.prizeWonInr,
        })
        .from(tournamentParticipants)
        .innerJoin(teams, eq(tournamentParticipants.teamId, teams.id))
        .where(eq(tournamentParticipants.tournamentId, t.id))
        .limit(20)

      const ranked = topParts
        .filter((p) => p.placement != null)
        .sort((a, b) => (a.placement ?? 999) - (b.placement ?? 999))
        .slice(0, 5)
      if (ranked.length === 0) continue

      const topStats = await db
        .select({
          elims: playerTournamentStats.elims,
          mvps: playerTournamentStats.mvps,
          playerId: playerTournamentStats.playerId,
        })
        .from(playerTournamentStats)
        .where(eq(playerTournamentStats.tournamentId, t.id))
        .orderBy(desc(playerTournamentStats.mvps), desc(playerTournamentStats.elims))
        .limit(3)

      const g = gameById.get(t.gameId)
      const prompt = [
        'Write a sharp, factual EsportsTalks post-tournament recap article strictly from the verified standings below.',
        'Use **bold** for champions & numbers, ==[gold]...== for prize pools/trophies, and clear headings (## Final Standings / ## Key Takeaway).',
        'Return STRICT JSON only: {"title": string (max 100 chars), "excerpt": string (max 200 chars), "contentMarkdown": string, "tags": string[]}',
        '',
        `Tournament: ${t.name} (${g?.name ?? 'Esports'}, ${t.tier})`,
        t.venue ? `Venue: ${t.venue}` : '',
        t.prizePoolUsd > 0 ? `Prize Pool USD: $${t.prizePoolUsd.toLocaleString()}` : '',
        t.prizePoolInr > 0 ? `Prize Pool INR: ₹${t.prizePoolInr.toLocaleString()}` : '',
        `Standings: ${ranked.map((r) => `#${r.placement} ${r.teamName}`).join(' | ')}`,
        topStats.length > 0 ? `Top Stat Lines Logged: ${topStats.length} players` : '',
      ]
        .filter(Boolean)
        .join('\n')

      const llm = await callFreeLlmText(prompt, 900)
      if (!llm) continue
      const parsed = extractJsonObject<{
        title?: string
        excerpt?: string
        contentMarkdown?: string
        tags?: string[]
      }>(llm.text)
      if (!parsed?.title || !parsed?.contentMarkdown) continue

      const slug = `${toSlug(parsed.title)}-${Date.now().toString(36).slice(-4)}`
      await db.insert(articles).values({
        slug,
        title: String(parsed.title).slice(0, 120),
        excerpt: String(parsed.excerpt || parsed.title).slice(0, 220),
        contentMarkdown: String(parsed.contentMarkdown).trim(),
        category: 'Esports News',
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 5).map(String) : [g?.slug ?? 'esports', 'Recap'],
        gameId: t.gameId,
        tournamentId: t.id,
        authorName: 'EsportsTalks AI Desk',
        status: 'published',
        publishedAt: now,
        updatedAt: now,
      })
      recapsPublished += 1
      recaps.push({ tournamentName: t.name, articleSlug: slug, provider: llm.provider })
    }
  }

  if (flippedToLive > 0 || flippedToCompleted > 0 || recapsPublished > 0) {
    await recordBotAudit(
      'tournament_lifecycle_recap',
      'tournament',
      null,
      `Flipped ${flippedToLive} live, ${flippedToCompleted} completed; published ${recapsPublished} recaps`
    )
  }

  return { flippedToLive, flippedToCompleted, recapsPublished, recaps }
}

// ============================================================================
// #6 — PATCH NOTES → CODEX SYNC (Queues Structured Changelog Suggestions)
// ============================================================================
export async function runPatchNotesCodexSync(options?: { maxArticles?: number }) {
  if (!isDatabaseConfigured()) throw new Error('Database not configured')
  const db = getDb()
  const maxArticles = Math.min(Math.max(options?.maxArticles ?? 4, 1), 10)

  const patchArticles = await db
    .select({
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      contentMarkdown: articles.contentMarkdown,
      gameId: articles.gameId,
    })
    .from(articles)
    .where(and(eq(articles.status, 'published'), eq(articles.category, 'Patch Notes')))
    .orderBy(desc(articles.publishedAt))
    .limit(16)

  const existingQueue = await db
    .select({ sourceUrl: reviewQueue.sourceUrl, payload: reviewQueue.payload })
    .from(reviewQueue)
    .where(eq(reviewQueue.entityType, 'codex_entry'))
    .orderBy(desc(reviewQueue.createdAt))
    .limit(100)

  const seenUrls = new Set(existingQueue.map((q) => (q.sourceUrl ?? '').toLowerCase()).filter(Boolean))

  let scanned = 0
  let queued = 0
  const synced: Array<{ articleTitle: string; changesCount: number; provider: string }> = []

  for (const art of patchArticles) {
    if (scanned >= maxArticles) break
    const sourceUrl = `https://esportstalks.com/news/${art.slug}`
    if (seenUrls.has(sourceUrl.toLowerCase())) continue
    scanned += 1

    const prompt = [
      'Extract concrete gameplay balance changes (weapons, agents, heroes, maps, items) from these patch notes.',
      'Return STRICT JSON ONLY:',
      '{"patchVersion": string | null, "changes": [{"itemName": string, "changeType": "buff" | "nerf" | "rework" | "new" | "fix", "summary": string (max 150 chars)}]}',
      'Return {"patchVersion": null, "changes": []} if there are no specific Codex-worthy gameplay changes.',
      '',
      `Title: ${art.title}`,
      `Body: ${art.contentMarkdown.slice(0, 2600)}`,
    ].join('\n')

    const llm = await callFreeLlmText(prompt, 750)
    if (!llm) continue
    const parsed = extractJsonObject<{
      patchVersion?: string | null
      changes?: Array<{ itemName?: string; changeType?: string; summary?: string }>
    }>(llm.text)

    const changes = Array.isArray(parsed?.changes)
      ? parsed!.changes
          .filter((c) => c.itemName && c.summary)
          .slice(0, 12)
      : []
    if (changes.length === 0) continue

    await db.insert(reviewQueue).values({
      submittedByEmail: BOT_EMAIL,
      entityType: 'codex_entry',
      entityId: null,
      action: 'update',
      status: 'pending',
      sourceUrl,
      payload: {
        sourceArticleId: art.id,
        sourceArticleTitle: art.title,
        gameId: art.gameId,
        patchVersion: parsed?.patchVersion ?? null,
        changes,
        detectedBy: llm.provider,
      },
    })
    seenUrls.add(sourceUrl.toLowerCase())
    queued += 1
    synced.push({ articleTitle: art.title, changesCount: changes.length, provider: llm.provider })
  }

  if (queued > 0) {
    await recordBotAudit(
      'patch_notes_codex_sync',
      'codex_entry',
      null,
      `Scanned ${scanned} patch notes: queued ${queued} Codex changelog batches`
    )
  }

  return { scanned, queued, synced }
}

// Sanity helper for Ops dashboards (unused sql import guard)
export async function getAutomationSuiteCounts() {
  if (!isDatabaseConfigured()) return null
  const db = getDb()
  const [missingBios] = await db
    .select({ count: sql<number>`count(*)` })
    .from(players)
    .where(sql`${players.bio} IS NULL OR length(trim(${players.bio})) < 25`)
  return { missingPlayerBios: Number(missingBios?.count ?? 0) }
}
