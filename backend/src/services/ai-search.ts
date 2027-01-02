import { and, desc, eq, isNull, ne } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { games, orgs, players, transfers } from '../db/schema/esports'
import { tournamentParticipants, tournaments } from '../db/schema/tournaments'
import { teams } from '../db/schema/esports'

export interface AiSearchLink {
  label: string
  href: string
  type: 'player' | 'org' | 'tournament' | 'transfer' | 'page'
}

export interface AiSearchResponse {
  answer: string
  links: AiSearchLink[]
  cached: boolean
  provider: string
}

const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour
const MAX_CACHE = 300
const answerCache = new Map<string, { expiresAt: number; data: Omit<AiSearchResponse, 'cached'> }>()

const ipWindows = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(ip: string | null): boolean {
  const key = ip || 'global'
  const now = Date.now()
  const entry = ipWindows.get(key)
  if (!entry || entry.resetAt < now) {
    ipWindows.set(key, { count: 1, resetAt: now + 60_000 })
    return true
  }
  if (entry.count >= 12) return false
  entry.count += 1
  return true
}

const STOP_WORDS = new Set([
  'who', 'what', 'when', 'where', 'which', 'how', 'why', 'is', 'are', 'was', 'were',
  'the', 'a', 'an', 'in', 'on', 'at', 'of', 'for', 'to', 'and', 'or', 'vs', 'versus',
  'won', 'win', 'winner', 'play', 'plays', 'for', 'team', 'org', 'player', 'roster',
  'compare', 'stats', 'tell', 'me', 'about', 'latest', 'recent', 'from', 'by', 'does',
])

function extractTokens(q: string): string[] {
  return Array.from(
    new Set(
      q
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    )
  ).slice(0, 8)
}

async function callFastLlm(prompt: string): Promise<{ text: string; provider: string } | null> {
  const groqKey = process.env.GROQ_API_KEY?.trim()
  const geminiKey = process.env.GEMINI_API_KEY?.trim()

  if (groqKey) {
    for (const model of ['openai/gpt-oss-20b', 'openai/gpt-oss-120b']) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.2,
            max_tokens: 260,
          }),
        })
        if (!res.ok) continue
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>
        }
        const text = json.choices?.[0]?.message?.content?.trim()
        if (text) return { text, provider: `groq:${model}` }
      } catch {
        // try next
      }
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
              generationConfig: { temperature: 0.2, maxOutputTokens: 260 },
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
        // try next
      }
    }
  }

  return null
}

export async function runAiSearch(rawQuestion: string, clientIp: string | null = null): Promise<AiSearchResponse> {
  const question = String(rawQuestion ?? '').trim().slice(0, 160)
  if (question.length < 3) {
    return {
      answer: 'Ask a short question like "Who won BGIS 2024?", "Jonathan stats", or "Recent transfers".',
      links: [{ label: 'Browse Players', href: '/players', type: 'page' }],
      cached: false,
      provider: 'local',
    }
  }

  if (!checkRateLimit(clientIp)) {
    return {
      answer: 'Too many quick questions — please wait a moment and try again.',
      links: [],
      cached: false,
      provider: 'rate_limit',
    }
  }

  const cacheKey = question.toLowerCase().replace(/\s+/g, ' ')
  const hit = answerCache.get(cacheKey)
  if (hit && hit.expiresAt > Date.now()) {
    return { ...hit.data, cached: true }
  }

  if (!isDatabaseConfigured()) {
    return {
      answer: 'Database is currently unavailable. Please try standard search above.',
      links: [],
      cached: false,
      provider: 'unavailable',
    }
  }

  const db = getDb()
  const tokens = extractTokens(question)
  const qLower = question.toLowerCase()
  const wantsTransfers = /\b(transfer|transfers|rostermania|signed|joined|released|move|moves|left)\b/i.test(qLower)

  const [gameRows, playerRows, orgRows, tourneyRows] = await Promise.all([
    db.select({ id: games.id, slug: games.slug, name: games.name, shortName: games.shortName }).from(games),
    db
      .select({
        id: players.id,
        slug: players.slug,
        ign: players.ign,
        realName: players.realName,
        role: players.role,
        nationality: players.nationality,
        gameId: players.gameId,
        currentOrgId: players.currentOrgId,
        matchesPlayed: players.matchesPlayed,
        totalElims: players.totalElims,
        achievements: players.achievements,
      })
      .from(players)
      .orderBy(desc(players.matchesPlayed))
      .limit(500),
    db
      .select({
        id: orgs.id,
        slug: orgs.slug,
        name: orgs.name,
        shortCode: orgs.shortCode,
        region: orgs.region,
        foundedYear: orgs.foundedYear,
        headquarters: orgs.headquarters,
      })
      .from(orgs)
      .limit(300),
    db
      .select({
        id: tournaments.id,
        slug: tournaments.slug,
        name: tournaments.name,
        shortName: tournaments.shortName,
        gameId: tournaments.gameId,
        status: tournaments.status,
        tier: tournaments.tier,
        prizePoolUsd: tournaments.prizePoolUsd,
        prizePoolInr: tournaments.prizePoolInr,
        venue: tournaments.venue,
        region: tournaments.region,
        startsAt: tournaments.startsAt,
        endsAt: tournaments.endsAt,
      })
      .from(tournaments)
      .where(and(isNull(tournaments.archivedAt), ne(tournaments.status, 'draft')))
      .limit(400),
  ])

  const gameById = new Map(gameRows.map((g) => [g.id, g]))
  const orgById = new Map(orgRows.map((o) => [o.id, o]))

  const scoreMatch = (hay: string) => {
    const h = hay.toLowerCase()
    let score = 0
    for (const tk of tokens) {
      if (h === tk) score += 5
      else if (h.includes(tk)) score += 2
    }
    return score
  }

  const matchedPlayers = playerRows
    .map((p) => ({
      item: p,
      score: scoreMatch(`${p.ign} ${p.realName ?? ''} ${p.slug}`),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.item.matchesPlayed - a.item.matchesPlayed)
    .slice(0, 3)
    .map((x) => x.item)

  const matchedOrgs = orgRows
    .map((o) => ({
      item: o,
      score: scoreMatch(`${o.name} ${o.shortCode ?? ''} ${o.slug}`),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item)

  const matchedTourneys = tourneyRows
    .map((t) => ({
      item: t,
      score: scoreMatch(`${t.name} ${t.shortName ?? ''} ${t.slug}`),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item)

  const facts: string[] = []
  const links: AiSearchLink[] = []

  for (const p of matchedPlayers) {
    const g = gameById.get(p.gameId)
    const org = p.currentOrgId ? orgById.get(p.currentOrgId) : null
    const ach = (p.achievements ?? []).slice(0, 3).map((a) => `${a.title}${a.year ? ` (${a.year})` : ''}`).join(', ')
    facts.push(
      `PLAYER: ${p.ign}${p.realName ? ` (${p.realName})` : ''} | Game: ${g?.shortName ?? 'Esports'} | Role: ${p.role || 'Pro'} | Org: ${org?.name ?? 'Free Agent'} | Country: ${p.nationality || '—'} | Tracked Matches: ${p.matchesPlayed} | Elims/Kills: ${p.totalElims}${ach ? ` | Awards: ${ach}` : ''}`
    )
    links.push({
      label: `${p.ign} (${g?.shortName ?? 'Pro'})`,
      href: `/${g?.slug ?? 'bgmi'}/players/${p.slug}`,
      type: 'player',
    })
  }

  for (const o of matchedOrgs) {
    facts.push(
      `ORG: ${o.name}${o.shortCode ? ` [${o.shortCode}]` : ''} | Region: ${o.region || '—'}${o.foundedYear ? ` | Founded: ${o.foundedYear}` : ''}${o.headquarters ? ` | HQ: ${o.headquarters}` : ''}`
    )
    links.push({ label: o.name, href: `/orgs/${o.slug}`, type: 'org' })
  }

  for (const t of matchedTourneys) {
    const g = gameById.get(t.gameId)
    const parts = await db
      .select({
        teamName: teams.name,
        placement: tournamentParticipants.finalPlacement,
      })
      .from(tournamentParticipants)
      .innerJoin(teams, eq(tournamentParticipants.teamId, teams.id))
      .where(eq(tournamentParticipants.tournamentId, t.id))
      .limit(10)
    const top3 = parts
      .filter((p) => p.placement != null && p.placement <= 3)
      .sort((a, b) => (a.placement ?? 99) - (b.placement ?? 99))
      .map((p) => `#${p.placement} ${p.teamName}`)
      .join(', ')

    facts.push(
      `TOURNAMENT: ${t.name} | Game: ${g?.shortName ?? 'Esports'} | Status: ${t.status} | Tier: ${t.tier} | Prize USD: ${t.prizePoolUsd} | Prize INR: ${t.prizePoolInr}${t.venue ? ` | Venue: ${t.venue}` : ''}${top3 ? ` | Top Finishers: ${top3}` : ''}`
    )
    links.push({
      label: t.shortName || t.name,
      href: `/${g?.slug ?? 'bgmi'}/tournaments/${t.slug}`,
      type: 'tournament',
    })
  }

  if (wantsTransfers || facts.length === 0) {
    const recentMoves = await db
      .select({
        summary: transfers.summary,
        transferType: transfers.transferType,
        credibility: transfers.credibility,
      })
      .from(transfers)
      .orderBy(desc(transfers.announcedAt))
      .limit(5)
    if (recentMoves.length > 0 && (wantsTransfers || facts.length === 0)) {
      facts.push(
        `RECENT TRANSFERS: ${recentMoves.map((m) => `[${m.transferType}/${m.credibility}] ${m.summary}`).join(' | ')}`
      )
      links.push({ label: 'Rostermania Wire', href: '/transfers', type: 'transfer' })
    }
  }

  if (facts.length === 0) {
    return {
      answer: "I couldn't find a direct match in the EsportsTalks database for that yet. Try searching a player IGN, org, or tournament name — or submit missing data!",
      links: [
        { label: 'Players', href: '/players', type: 'page' },
        { label: 'Tournaments', href: '/tournaments', type: 'page' },
        { label: 'Submit Missing Data', href: '/submit', type: 'page' },
      ],
      cached: false,
      provider: 'no_match',
    }
  }

  const prompt = [
    'You are EsportsTalks Quick Search Assistant.',
    'Answer the user question in 2-3 concise, plain-text sentences STRICTLY using ONLY the verified database facts below.',
    'NEVER invent stats, dates, winners, or teams not in the facts. If the exact answer is missing from the facts, say it is not tracked yet.',
    '',
    `Question: ${question}`,
    '',
    'Verified EsportsTalks Facts:',
    ...facts,
  ].join('\n')

  const llm = await callFastLlm(prompt)
  const payload: Omit<AiSearchResponse, 'cached'> = {
    answer: llm?.text || facts[0] || 'Match found in EsportsTalks database.',
    links: links.slice(0, 5),
    provider: llm?.provider || 'db_facts',
  }

  if (answerCache.size >= MAX_CACHE) {
    const firstKey = answerCache.keys().next().value
    if (firstKey) answerCache.delete(firstKey)
  }
  answerCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: payload })

  return { ...payload, cached: false }
}
