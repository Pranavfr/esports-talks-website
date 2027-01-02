import { desc, eq } from 'drizzle-orm'
import { getDb, isDatabaseConfigured } from '../db/client'
import { adminUsers, articles, auditLogs, reviewQueue } from '../db/schema/editorial'
import { games } from '../db/schema/esports'
import { isR2Configured, uploadMediaBuffer } from '../storage/r2'

export interface NewsSourceSpec {
  id: string
  name: string
  kind: 'steam_news' | 'rss'
  url: string
  defaultCategory: 'Patch Notes' | 'Esports News'
  gameHints: string[]
  steamAppId?: number
}

export const TOP_ESPORTS_NEWS_SOURCES: NewsSourceSpec[] = [
  // Official Steam Patch Notes (JSON API — reliable, zero scraping blocks)
  {
    id: 'steam-cs2',
    name: 'Counter-Strike 2 Official Updates',
    kind: 'steam_news',
    steamAppId: 730,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=730&count=3&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['cs2', 'counter-strike-2', 'counter-strike'],
  },
  {
    id: 'steam-dota2',
    name: 'Dota 2 Official Updates',
    kind: 'steam_news',
    steamAppId: 570,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=570&count=3&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['dota-2', 'dota2', 'dota'],
  },
  {
    id: 'steam-marvel-rivals',
    name: 'Marvel Rivals Official Updates',
    kind: 'steam_news',
    steamAppId: 2767030,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2767030&count=3&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['marvel-rivals', 'rivals'],
  },
  {
    id: 'steam-apex',
    name: 'Apex Legends Official Updates',
    kind: 'steam_news',
    steamAppId: 1172470,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1172470&count=3&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['apex-legends', 'apex'],
  },
  {
    id: 'steam-r6',
    name: 'Rainbow Six Siege Official Updates',
    kind: 'steam_news',
    steamAppId: 359550,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=359550&count=3&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['rainbow-six-siege', 'r6', 'siege'],
  },
  {
    id: 'steam-pubg',
    name: 'PUBG Battlegrounds Official Updates',
    kind: 'steam_news',
    steamAppId: 578080,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=578080&count=2&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['pubg', 'pubg-pc'],
  },
  {
    id: 'steam-ow2',
    name: 'Overwatch 2 Official Updates',
    kind: 'steam_news',
    steamAppId: 2357570,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2357570&count=2&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['overwatch-2', 'ow2', 'overwatch'],
  },
  {
    id: 'steam-tekken8',
    name: 'Tekken 8 Official Updates',
    kind: 'steam_news',
    steamAppId: 1778820,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1778820&count=2&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['tekken-8', 'tekken'],
  },
  {
    id: 'steam-sf6',
    name: 'Street Fighter 6 Official Updates',
    kind: 'steam_news',
    steamAppId: 1364780,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1364780&count=2&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['street-fighter-6', 'sf6'],
  },
  {
    id: 'steam-deadlock',
    name: 'Deadlock Official Updates',
    kind: 'steam_news',
    steamAppId: 1422450,
    url: 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1422450&count=2&maxlength=3500&feeds=steam_community_announcements',
    defaultCategory: 'Patch Notes',
    gameHints: ['deadlock'],
  },
  // Top Global & India Esports RSS Feeds
  {
    id: 'rss-hltv',
    name: 'HLTV.org News',
    kind: 'rss',
    url: 'https://www.hltv.org/rss/news',
    defaultCategory: 'Esports News',
    gameHints: ['cs2', 'counter-strike-2'],
  },
  {
    id: 'rss-vlr',
    name: 'VLR.gg Valorant News',
    kind: 'rss',
    url: 'https://www.vlr.gg/rss',
    defaultCategory: 'Esports News',
    gameHints: ['valorant'],
  },
  {
    id: 'rss-dotesports',
    name: 'Dot Esports',
    kind: 'rss',
    url: 'https://dotesports.com/feed',
    defaultCategory: 'Esports News',
    gameHints: [],
  },
  {
    id: 'rss-esportsinsider',
    name: 'Esports Insider',
    kind: 'rss',
    url: 'https://esportsinsider.com/feed',
    defaultCategory: 'Esports News',
    gameHints: [],
  },
  {
    id: 'rss-dexerto',
    name: 'Dexerto Esports',
    kind: 'rss',
    url: 'https://www.dexerto.com/esports/feed/',
    defaultCategory: 'Esports News',
    gameHints: [],
  },
  {
    id: 'rss-esportsnet',
    name: 'Esports.net',
    kind: 'rss',
    url: 'https://www.esports.net/feed/',
    defaultCategory: 'Esports News',
    gameHints: [],
  },
  {
    id: 'rss-oneesports',
    name: 'ONE Esports',
    kind: 'rss',
    url: 'https://www.oneesports.gg/feed/',
    defaultCategory: 'Esports News',
    gameHints: [],
  },
  {
    id: 'rss-talkesport',
    name: 'TalkEsport',
    kind: 'rss',
    url: 'https://www.talkesport.com/feed/',
    defaultCategory: 'Esports News',
    gameHints: [],
  },
  {
    id: 'rss-insidesport',
    name: 'InsideSport Esports (India)',
    kind: 'rss',
    url: 'https://www.insidesport.in/esports/feed/',
    defaultCategory: 'Esports News',
    gameHints: ['bgmi', 'valorant'],
  },
]

function buildPerGameSources(
  game: { id: string; slug: string; name: string; shortName: string }
): NewsSourceSpec[] {
  const queryName = game.name.replace(/"/g, '').trim()
  const patchQuery = encodeURIComponent(`"${queryName}" ("patch notes" OR "update" OR "balance changes") when:7d`)
  const esportsQuery = encodeURIComponent(`"${queryName}" (esports OR tournament OR roster OR championship) when:7d`)
  return [
    {
      id: `gnews-patch-${game.slug}`,
      name: `${game.shortName || game.name} Patch & Updates Feed`,
      kind: 'rss',
      url: `https://news.google.com/rss/search?q=${patchQuery}&hl=en-US&gl=US&ceid=US:en`,
      defaultCategory: 'Patch Notes',
      gameHints: [game.slug.toLowerCase()],
    },
    {
      id: `gnews-esports-${game.slug}`,
      name: `${game.shortName || game.name} Esports Feed`,
      kind: 'rss',
      url: `https://news.google.com/rss/search?q=${esportsQuery}&hl=en-US&gl=US&ceid=US:en`,
      defaultCategory: 'Esports News',
      gameHints: [game.slug.toLowerCase()],
    },
  ]
}

function normalizeUrlForDedup(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim())
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid', 'oc', 'guccounter']) {
      u.searchParams.delete(key)
    }
    u.hash = ''
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}${u.search}`.toLowerCase()
  } catch {
    return rawUrl.trim().toLowerCase()
  }
}

const TITLE_STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'at', 'with',
  'by', 'from', 'is', 'are', 'was', 'has', 'have', 'new', 'update', 'news',
])

function tokenizeTitle(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !TITLE_STOPWORDS.has(w))
  return new Set(words)
}

function isSimilarTitle(aTokens: Set<string>, bTokens: Set<string>): boolean {
  if (aTokens.size === 0 || bTokens.size === 0) return false
  let overlap = 0
  for (const t of aTokens) {
    if (bTokens.has(t)) overlap++
  }
  const union = aTokens.size + bTokens.size - overlap
  return union > 0 && overlap / union >= 0.6
}

interface RawFeedItem {
  sourceId: string
  sourceName: string
  title: string
  url: string
  rawContent: string
  publishedAt: string | null
  defaultCategory: 'Patch Notes' | 'Esports News'
  gameHints: string[]
  imageUrl: string | null
}

interface GeneratedArticleDraft {
  title: string
  slug: string
  excerpt: string
  contentMarkdown: string
  category: 'Patch Notes' | 'Esports News' | 'Rostermania'
  tags: string[]
  detectedGameKeyword: string | null
}

function stripHtmlAndBbcode(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[\/?[a-z0-9*=\-_]+(?:\s+[^\]]*)?\]/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function extractXmlTag(block: string, tag: string): string {
  const rx = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i')
  const m = block.match(rx)
  return m?.[1] ? stripHtmlAndBbcode(m[1]) : ''
}

function extractAtomLink(block: string): string {
  const m = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i)
  return m?.[1]?.trim() ?? ''
}

function extractRssImage(block: string): string | null {
  const mediaMatch =
    block.match(/<media:(?:content|thumbnail)[^>]+url=["'](https?:\/\/[^"']+)["']/i) ||
    block.match(/<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["'](https?:\/\/[^"']+)["']/i) ||
    block.match(/<enclosure[^>]+url=["'](https?:\/\/[^"']+)["'][^>]+type=["']image\//i) ||
    block.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i)
  return mediaMatch?.[1]?.trim() ?? null
}

function toSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72) || `news-${Date.now()}`
  )
}

async function fetchSourceItems(source: NewsSourceSpec): Promise<RawFeedItem[]> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 9000)
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: source.kind === 'steam_news' ? 'application/json' : 'application/rss+xml, application/xml, text/xml, */*',
      },
    })
    clearTimeout(timer)
    if (!res.ok) return []

    if (source.kind === 'steam_news') {
      const json = (await res.json()) as {
        appnews?: {
          newsitems?: {
            title?: string
            url?: string
            contents?: string
            date?: number
          }[]
        }
      }
      const items = json.appnews?.newsitems ?? []
      const steamHeader = source.steamAppId
        ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${source.steamAppId}/header.jpg`
        : null
      return items
        .filter((it) => it.title && it.url)
        .slice(0, 3)
        .map((it) => ({
          sourceId: source.id,
          sourceName: source.name,
          title: stripHtmlAndBbcode(it.title!),
          url: it.url!.trim(),
          rawContent: stripHtmlAndBbcode(it.contents ?? '').slice(0, 3200),
          publishedAt: it.date ? new Date(it.date * 1000).toISOString() : null,
          defaultCategory: source.defaultCategory,
          gameHints: source.gameHints,
          imageUrl: steamHeader,
        }))
    }

    const xml = await res.text()
    const itemBlocks = xml.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) ?? []
    const out: RawFeedItem[] = []
    for (const blk of itemBlocks.slice(0, 4)) {
      const title = extractXmlTag(blk, 'title')
      const link = extractXmlTag(blk, 'link') || extractAtomLink(blk)
      const descText =
        extractXmlTag(blk, 'content:encoded') ||
        extractXmlTag(blk, 'description') ||
        extractXmlTag(blk, 'summary') ||
        extractXmlTag(blk, 'content')
      const pubDate = extractXmlTag(blk, 'pubDate') || extractXmlTag(blk, 'published') || extractXmlTag(blk, 'updated')
      if (!title || !link || !/^https?:\/\//i.test(link)) continue
      out.push({
        sourceId: source.id,
        sourceName: source.name,
        title,
        url: link,
        rawContent: descText.slice(0, 3200),
        publishedAt: pubDate || null,
        defaultCategory: /patch|update|notes|nerf|buff|hotfix/i.test(title)
          ? 'Patch Notes'
          : source.defaultCategory,
        gameHints: source.gameHints,
        imageUrl: extractRssImage(blk),
      })
    }
    return out
  } catch {
    return []
  }
}

async function rewriteWithFreeLlm(item: RawFeedItem): Promise<{
  draft: GeneratedArticleDraft
  provider: string
} | null> {
  const prompt = [
    'You are a senior esports journalist for EsportsTalks — known for "Esports, explained simply".',
    'Rewrite the source update below into an engaging, original, easy-to-read EsportsTalks article in clean Markdown.',
    '',
    'Editorial Style, Visual Highlights & Formatting Guidelines:',
    '- Hook: Open with 1–2 punchy sentences explaining what happened and why fans or players should care right now.',
    '- Rich Character & Color Formatting (USE THESE ACTIVELY so reading feels vibrant and scannable):',
    '  * Use **bold** for key player names, orgs, weapons, and patch numbers.',
    '  * Use *italics* for emphasis, quotes, or meta commentary.',
    '  * Use colored highlights for standout stats & facts: ==[emerald]buffs, wins, +stats==, ==[rose]nerfs, losses, penalties==, ==[gold]prize pools, trophies, MVP awards==, ==[purple]teams, orgs, tournaments==, ==[sky]dates, patch versions, schedules==.',
    '  * Use > blockquote callouts for a standout "TL;DR" or "Pro Tip / Meta Impact" box.',
    '- Plain-Language Clarity: Briefly explain competitive terms, formats, or meta impact so both hardcore fans and newcomers understand immediately.',
    '- Structure: Use clear Markdown headings (`## What Changed` / `## Key Details` / `## Why It Matters`) and scannable bullet points.',
    '- Precision: Keep exact numbers, dates, teams, players, weapons, maps, and prize pools from the source. NEVER invent stats, quotes, or facts not in the source.',
    '- Originality & Tone: Never copy sentences verbatim. Zero clickbait, zero generic AI filler, and stay concise (250–550 words).',
    '- Return STRICT JSON only (no markdown fences) with keys:',
    '  {"title": string (sharp SEO headline, max 110 chars), "excerpt": string (1-2 sentence summary hook, max 220 chars), "contentMarkdown": string, "category": "Patch Notes" | "Esports News" | "Rostermania", "tags": string[] (2-5 short tags), "detectedGameKeyword": string | null (e.g. "bgmi", "cs2", "valorant", "dota-2", "lol", "apex-legends", "marvel-rivals", "r6", "fortnite", "mlbb", "free-fire", or null)}',
    '',
    `Source: ${item.sourceName}`,
    `Default Category: ${item.defaultCategory}`,
    `Source URL: ${item.url}`,
    `Original Title: ${item.title}`,
    `Original Content: ${item.rawContent || item.title}`,
  ].join('\n')

  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  const groqKey = process.env.GROQ_API_KEY?.trim()
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim()
  const openAiKey = process.env.OPENAI_API_KEY?.trim()

  const parseDraft = (rawText: string): GeneratedArticleDraft | null => {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim()
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end === -1) return null
    try {
      const obj = JSON.parse(cleaned.slice(start, end + 1)) as Partial<GeneratedArticleDraft>
      if (!obj.title || !obj.contentMarkdown) return null
      const cat =
        obj.category === 'Patch Notes' || obj.category === 'Rostermania'
          ? obj.category
          : 'Esports News'
      return {
        title: String(obj.title).slice(0, 120),
        slug: toSlug(String(obj.title)),
        excerpt: String(obj.excerpt || obj.title).slice(0, 240),
        contentMarkdown: `${String(obj.contentMarkdown).trim()}\n\n---\n*Source: [${item.sourceName}](${item.url})*`,
        category: cat,
        tags: Array.isArray(obj.tags) ? obj.tags.slice(0, 5).map(String) : ['Esports'],
        detectedGameKeyword:
          typeof obj.detectedGameKeyword === 'string' ? obj.detectedGameKeyword.toLowerCase() : null,
      }
    } catch {
      return null
    }
  }

  // OpenAI-compatible helper for Groq / OpenRouter / OpenAI
  const callOpenAiCompatible = async (
    endpoint: string,
    apiKey: string,
    model: string,
    extraHeaders?: Record<string, string>
  ): Promise<GeneratedArticleDraft | null> => {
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
          temperature: 0.3,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (!res.ok) return null
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[]
      }
      const text = json.choices?.[0]?.message?.content ?? ''
      return parseDraft(text)
    } catch {
      return null
    }
  }

  // 1. Groq Free Tier (Verified: openai/gpt-oss-120b, fallback openai/gpt-oss-20b)
  if (groqKey) {
    const models = [
      process.env.NEWS_GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
    ]
    for (const model of models) {
      const draft = await callOpenAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        model
      )
      if (draft) return { draft, provider: `groq:${model}` }
    }
  }

  // 2. Google Gemini Free Tier (gemini-flash-latest -> gemma-4-31b-it)
  if (geminiKey) {
    const models = [
      process.env.NEWS_GEMINI_MODEL?.trim() || 'gemini-flash-latest',
      'gemma-4-31b-it',
    ]
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.3,
                ...(model.startsWith('gemini') ? { responseMimeType: 'application/json' } : {}),
              },
            }),
          }
        )
        if (res.ok) {
          const json = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[]
          }
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
          const draft = parseDraft(text)
          if (draft) return { draft, provider: `gemini:${model}` }
        }
      } catch {
        // fall through to next model
      }
    }
  }

  // 3. OpenRouter Free Tier
  if (openRouterKey) {
    const model =
      process.env.NEWS_OPENROUTER_MODEL?.trim() || 'meta-llama/llama-3.3-70b-instruct:free'
    const draft = await callOpenAiCompatible(
      'https://openrouter.ai/api/v1/chat/completions',
      openRouterKey,
      model,
      { 'HTTP-Referer': 'https://esportstalks.com', 'X-Title': 'EsportsTalks News Bot' }
    )
    if (draft) return { draft, provider: `openrouter:${model}` }
  }

  // 4. OpenAI (optional paid fallback)
  if (openAiKey) {
    const model = process.env.NEWS_OPENAI_MODEL?.trim() || 'gpt-4o-mini'
    const draft = await callOpenAiCompatible(
      'https://api.openai.com/v1/chat/completions',
      openAiKey,
      model
    )
    if (draft) return { draft, provider: `openai:${model}` }
  }

  return null
}

async function generateAndUploadCoverImage(params: {
  title: string
  category: string
  slug: string
  gameName?: string | null
}): Promise<{ url: string; provider: string } | null> {
  if (!isR2Configured()) return null

  const imagePrompt = `Minimalist matte-black and deep-purple esports editorial cover art for "${params.title}"${
    params.gameName ? ` (${params.gameName})` : ''
  }, ${params.category}, dramatic arena lighting, sleek geometric trophy and HUD lines, ultra clean, no text, no watermark, 16:9 widescreen.`

  const tryUpload = async (
    buf: Buffer,
    mimeType: string,
    provider: string
  ): Promise<{ url: string; provider: string } | null> => {
    if (buf.length < 2048) return null
    try {
      const uploaded = await uploadMediaBuffer({
        buffer: buf,
        filename: `${params.slug.slice(0, 48)}.${mimeType.includes('png') ? 'png' : 'jpg'}`,
        mimeType,
        folder: 'articles',
      })
      return { url: uploaded.url, provider }
    } catch {
      return null
    }
  }

  // 1. Cloudflare Workers AI (FLUX.1-schnell)
  const cfAccount = process.env.R2_ACCOUNT_ID?.trim()
  const cfToken = (process.env.CF_AI_TOKEN || process.env.CLOUDFLARE_API_TOKEN)?.trim()
  if (cfAccount && cfToken) {
    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ prompt: imagePrompt, num_steps: 4 }),
        }
      )
      if (res.ok) {
        const ct = res.headers.get('content-type') ?? ''
        if (ct.includes('application/json')) {
          const json = (await res.json()) as { result?: { image?: string } }
          if (json.result?.image) {
            const out = await tryUpload(
              Buffer.from(json.result.image, 'base64'),
              'image/jpeg',
              'cloudflare-flux'
            )
            if (out) return out
          }
        } else if (ct.startsWith('image/')) {
          const out = await tryUpload(
            Buffer.from(await res.arrayBuffer()),
            ct.split(';')[0] || 'image/png',
            'cloudflare-flux'
          )
          if (out) return out
        }
      }
    } catch {
      // fall through
    }
  }

  // 2. Hugging Face Inference API (FLUX.1-schnell)
  const hfToken = process.env.HF_API_TOKEN?.trim()
  if (hfToken) {
    try {
      const res = await fetch(
        'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: imagePrompt }),
        }
      )
      if (res.ok) {
        const ct = res.headers.get('content-type') ?? 'image/jpeg'
        if (ct.startsWith('image/')) {
          const out = await tryUpload(
            Buffer.from(await res.arrayBuffer()),
            ct.split(';')[0] || 'image/jpeg',
            'huggingface-flux'
          )
          if (out) return out
        }
      }
    } catch {
      // fall through
    }
  }

  // 3. Pollinations.ai (zero-key fallback)
  try {
    const res = await fetch(
      `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1280&height=720&nologo=true`
    )
    if (res.ok) {
      const ct = res.headers.get('content-type') ?? 'image/jpeg'
      if (ct.startsWith('image/')) {
        const out = await tryUpload(
          Buffer.from(await res.arrayBuffer()),
          ct.split(';')[0] || 'image/jpeg',
          'pollinations'
        )
        if (out) return out
      }
    }
  } catch {
    // fall through
  }

  return null
}

export async function runNewsAndPatchNotesAutomation(options?: {
  maxItems?: number
  sourceIds?: string[]
}) {
  if (!isDatabaseConfigured()) {
    throw new Error('Database not configured')
  }

  const hasAnyLlmKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() ||
      process.env.GROQ_API_KEY?.trim() ||
      process.env.OPENROUTER_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim()
  )
  if (!hasAnyLlmKey) {
    throw new Error(
      'No LLM API key configured. Set GEMINI_API_KEY (recommended free), GROQ_API_KEY, OPENROUTER_API_KEY, or OPENAI_API_KEY.'
    )
  }

  const maxItems = Math.min(Math.max(1, options?.maxItems ?? 5), 12)
  const sources = options?.sourceIds?.length
    ? TOP_ESPORTS_NEWS_SOURCES.filter((s) => options.sourceIds!.includes(s.id))
    : TOP_ESPORTS_NEWS_SOURCES

  const db = getDb()

  // Check if news-bot@esportstalks.in is in Approval Mode or Direct Publish Mode (default: Direct Publish)
  const [botAccount] = await db
    .select({
      role: adminUsers.role,
      requireApproval: adminUsers.requireApproval,
      canPublishDirectly: adminUsers.canPublishDirectly,
    })
    .from(adminUsers)
    .where(eq(adminUsers.email, 'news-bot@esportstalks.in'))
    .limit(1)

  const mustQueueForReview = Boolean(
    botAccount &&
      (botAccount.requireApproval ||
        botAccount.role === 'contributor' ||
        !botAccount.canPublishDirectly)
  )

  // Load existing slugs, embedded source URLs, & recent title tokens for 4-layer deduplication
  const [existingArticles, existingReviews, gameRows] = await Promise.all([
    db
      .select({
        slug: articles.slug,
        title: articles.title,
        contentMarkdown: articles.contentMarkdown,
      })
      .from(articles)
      .orderBy(desc(articles.publishedAt))
      .limit(250),
    db
      .select({ sourceUrl: reviewQueue.sourceUrl, payload: reviewQueue.payload })
      .from(reviewQueue)
      .where(eq(reviewQueue.entityType, 'article'))
      .orderBy(desc(reviewQueue.createdAt))
      .limit(300),
    db
      .select({
        id: games.id,
        slug: games.slug,
        name: games.name,
        shortName: games.shortName,
        bannerUrl: games.bannerUrl,
      })
      .from(games),
  ])

  const seenUrls = new Set<string>()
  const seenSlugs = new Set<string>()
  const seenTitleTokens: Set<string>[] = []

  for (const a of existingArticles) {
    seenSlugs.add(a.slug.toLowerCase())
    seenTitleTokens.push(tokenizeTitle(a.title))
    const srcMatches = a.contentMarkdown.match(/\*Source:\s*\[[^\]]+\]\((https?:\/\/[^)]+)\)\*/gi) ?? []
    for (const m of srcMatches) {
      const urlMatch = m.match(/\((https?:\/\/[^)]+)\)/i)
      if (urlMatch?.[1]) seenUrls.add(normalizeUrlForDedup(urlMatch[1]))
    }
  }
  for (const r of existingReviews) {
    if (r.sourceUrl) seenUrls.add(normalizeUrlForDedup(r.sourceUrl))
    const p = (r.payload ?? {}) as Record<string, unknown>
    if (typeof p.slug === 'string') seenSlugs.add(p.slug.toLowerCase())
    if (typeof p.title === 'string') seenTitleTokens.push(tokenizeTitle(p.title))
    if (typeof p.sourceUrl === 'string') seenUrls.add(normalizeUrlForDedup(p.sourceUrl))
  }

  // Rotate across all 158 games (6 games x 2 sources = 12 dynamic per-game feeds per 3h run) + top static sources
  let activeSources = sources
  if (!options?.sourceIds?.length && gameRows.length > 0) {
    const slot = Math.floor(Date.now() / (3 * 60 * 60 * 1000))
    const batchSize = Math.min(6, gameRows.length)
    const startIdx = (slot * batchSize) % gameRows.length
    const rotatedGames: typeof gameRows = []
    for (let i = 0; i < batchSize; i++) {
      rotatedGames.push(gameRows[(startIdx + i) % gameRows.length]!)
    }
    const perGameSources = rotatedGames.flatMap((g) => buildPerGameSources(g))
    activeSources = [...sources.slice(0, 14), ...perGameSources]
  }

  const resolveGameId = (hints: string[], text: string): string | null => {
    const hay = `${hints.join(' ')} ${text}`.toLowerCase()
    for (const h of hints) {
      const match = gameRows.find(
        (g) => g.slug.toLowerCase() === h || g.shortName.toLowerCase() === h
      )
      if (match) return match.id
    }
    for (const g of gameRows) {
      if (
        hay.includes(g.slug.toLowerCase()) ||
        hay.includes(g.name.toLowerCase()) ||
        (g.shortName.length >= 3 && hay.includes(g.shortName.toLowerCase()))
      ) {
        return g.id
      }
    }
    return null
  }

  // Fetch all active feeds in parallel
  const feedResults = await Promise.all(activeSources.map((s) => fetchSourceItems(s)))
  const candidates: RawFeedItem[] = []
  let skippedDuplicates = 0

  for (const item of feedResults.flat()) {
    if (candidates.length >= maxItems) break
    const normUrl = normalizeUrlForDedup(item.url)
    const approxSlug = toSlug(item.title)
    const tokens = tokenizeTitle(item.title)

    const isDupUrl = seenUrls.has(normUrl)
    const isDupSlug = seenSlugs.has(approxSlug)
    const isDupTitle = seenTitleTokens.some((prev) => isSimilarTitle(tokens, prev))

    if (isDupUrl || isDupSlug || isDupTitle) {
      skippedDuplicates++
      continue
    }

    // Reserve immediately in memory for in-batch deduplication across sources
    seenUrls.add(normUrl)
    seenSlugs.add(approxSlug)
    seenTitleTokens.push(tokens)
    candidates.push(item)
  }

  const publishedDirect: { id: string; slug: string; title: string; source: string; category: string; provider: string; url: string }[] = []
  const queued: { title: string; source: string; category: string; provider: string; url: string }[] = []
  let failed = 0

  for (const item of candidates) {
    const rewritten = await rewriteWithFreeLlm(item)
    if (!rewritten) {
      failed++
      continue
    }
    const { draft, provider } = rewritten
    if (seenSlugs.has(draft.slug.toLowerCase())) {
      draft.slug = `${draft.slug}-${Date.now().toString().slice(-4)}`
    }
    seenSlugs.add(draft.slug.toLowerCase())
    seenUrls.add(item.url.trim().toLowerCase())

    const hints = [
      ...item.gameHints,
      ...(draft.detectedGameKeyword ? [draft.detectedGameKeyword] : []),
    ]
    const gameId = resolveGameId(hints, `${draft.title} ${draft.tags.join(' ')}`)
    const matchedGame = gameId ? gameRows.find((g) => g.id === gameId) : undefined

    // Image priority: 1) Official/RSS real image -> 2) AI-generated cover uploaded to R2 -> 3) Game banner
    let coverImageUrl: string | null = item.imageUrl
    let imageProvider: string | null = item.imageUrl ? 'source-real-image' : null
    if (!coverImageUrl) {
      const generated = await generateAndUploadCoverImage({
        title: draft.title,
        category: draft.category,
        slug: draft.slug,
        gameName: matchedGame?.name ?? null,
      })
      if (generated) {
        coverImageUrl = generated.url
        imageProvider = generated.provider
      } else if (matchedGame?.bannerUrl) {
        coverImageUrl = matchedGame.bannerUrl
        imageProvider = 'game-banner-fallback'
      }
    }

    // Include inline visual inside the article body when we have a cover image and no inline image yet
    const bodyWithVisual =
      coverImageUrl && !draft.contentMarkdown.includes('![')
        ? draft.contentMarkdown.replace(
            /\n---\n\*Source:/,
            `\n\n![${draft.title}](${coverImageUrl})\n\n---\n*Source:`
          )
        : draft.contentMarkdown

    if (mustQueueForReview) {
      await db.insert(reviewQueue).values({
        submittedById: null,
        submittedByEmail: 'news-bot@esportstalks.in',
        entityType: 'article',
        entityId: null,
        action: 'create',
        sourceUrl: item.url,
        status: 'pending',
        payload: {
          title: draft.title,
          slug: draft.slug,
          excerpt: draft.excerpt,
          contentMarkdown: bodyWithVisual,
          coverImageUrl,
          category: draft.category,
          tags: draft.tags,
          gameId,
          authorName: 'EsportsTalks AI Desk',
          status: 'published',
          sourceUrl: item.url,
          generatedBy: provider,
          imageProvider,
        },
      })

      queued.push({
        title: draft.title,
        source: item.sourceName,
        category: draft.category,
        provider,
        url: item.url,
      })
    } else {
      const nowDate = new Date()
      const [inserted] = await db
        .insert(articles)
        .values({
          slug: draft.slug,
          title: draft.title,
          excerpt: draft.excerpt,
          contentMarkdown: bodyWithVisual,
          coverImageUrl,
          category: draft.category,
          tags: draft.tags,
          gameId,
          authorName: 'EsportsTalks AI Desk',
          isEditorsPick: false,
          status: 'published',
          publishedAt: nowDate,
          updatedAt: nowDate,
        })
        .returning({ id: articles.id, slug: articles.slug })

      if (inserted) {
        publishedDirect.push({
          id: inserted.id,
          slug: inserted.slug,
          title: draft.title,
          source: item.sourceName,
          category: draft.category,
          provider,
          url: item.url,
        })
      }
    }
  }

  if (publishedDirect.length > 0 || queued.length > 0) {
    await db.insert(auditLogs).values({
      actorEmail: 'news-bot@esportstalks.in',
      action:
        publishedDirect.length > 0
          ? 'mcp:auto_publish_news_patch_notes'
          : 'mcp:auto_ingest_news_patch_notes',
      entityType: publishedDirect.length > 0 ? 'article' : 'review_queue',
      afterData: {
        publishedDirectCount: publishedDirect.length,
        queuedCount: queued.length,
        sourcesChecked: sources.length,
        titles: [...publishedDirect, ...queued].map((q) => q.title),
      },
    })
  }

  return {
    mode: mustQueueForReview ? 'review_queue' : 'direct_publish',
    sourcesChecked: activeSources.length,
    totalGamesCovered: gameRows.length,
    sourcesPerGame: 2,
    skippedDuplicates,
    candidatesFound: candidates.length,
    publishedDirectly: publishedDirect.length,
    queuedForReview: queued.length,
    failed,
    published: publishedDirect,
    queued,
  }
}
