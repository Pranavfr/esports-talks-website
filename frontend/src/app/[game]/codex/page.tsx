import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'
import Link from 'next/link'
import { BookOpen, Search } from 'lucide-react'
import { cachedCodexByGame, cachedShellData } from '@/lib/cache'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { ShareButton } from '@/components/ui/ShareButton'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>
}): Promise<Metadata> {
  const { game } = await params
  const shell = await cachedShellData()
  const gameObj = shell.games.find((g) => g.slug === game)
  return buildPageMetadata({
    title: `${game.toUpperCase()} Codex`,
    description: `Plain-language guide to weapons, maps, and mechanics in ${game.toUpperCase()}.`,
    path: `/${game}/codex`,
      image: gameObj?.bannerUrl || gameObj?.logoUrl,
  })
}

interface CodexSkill {
  name?: string
  slot?: string
  description?: string
  cooldown?: number[] | number | string | null
  cooldownLabel?: string | null
  cost?: number[] | number | string | null
  costLabel?: string | null
  baseDamage?: string | null
  damage?: string | null
  iconUrl?: string | null
}

function getHeroSkills(entry: { extraSpecs?: unknown }): CodexSkill[] {
  const es =
    entry.extraSpecs && typeof entry.extraSpecs === 'object'
      ? (entry.extraSpecs as Record<string, unknown>)
      : null
  const raw = es?.skills ?? es?.abilities
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (s): s is CodexSkill => Boolean(s && typeof s === 'object' && 'name' in s)
  )
}

function skillCooldownLabel(sk: CodexSkill): string | null {
  if (sk.cooldownLabel) return sk.cooldownLabel
  if (Array.isArray(sk.cooldown)) {
    const clean = sk.cooldown.filter((x) => x != null && String(x).trim() !== '')
    if (!clean.length) return null
    return `${clean.join(' / ')}s`
  }
  if (sk.cooldown != null && sk.cooldown !== '') return `${sk.cooldown}s`
  return null
}

function skillDamageLabel(sk: CodexSkill): string | null {
  if (sk.baseDamage) return sk.baseDamage
  if (sk.damage) return sk.damage
  if (!sk.description) return null
  const m = sk.description.match(
    /deal(?:s|ing)?\s+(\d+(?:\s*[-–/]\s*\d+)?(?:\s*\([^)]*(?:\([^)]*\)[^)]*)?\))?\s*(?:Physical|Magic|True)?\s*[Dd]amage)/i
  )
  return m ? m[1].trim() : null
}

function skillSlotShort(sk: CodexSkill, idx: number, total: number): string {
  if (idx === 0) return 'Passive'
  if (idx === total - 1 && total >= 4) return `Spell ${idx} · Ult`
  return `Spell ${idx}`
}

function formatAttrValue(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null
  if (Array.isArray(v)) {
    const primitives = v.filter((x) => typeof x === 'string' || typeof x === 'number')
    return primitives.length ? primitives.join(', ') : null
  }
  if (typeof v === 'object') return null
  return String(v)
}

function formatAttrLabel(key: string): string {
  const spaced = key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
  const lvlMatch = spaced.match(/^(.*?)\s*(1|15)$/)
  const baseRaw = lvlMatch ? lvlMatch[1].trim() : spaced
  const base = baseRaw
    .split(/\s+/)
    .map((w) => {
      const lower = w.toLowerCase()
      if (lower === 'hp') return 'HP'
      if (lower === 'mp') return 'MP'
      if (lower === 'atk') return 'ATK'
      if (lower === 'wr') return 'WR'
      if (lower === 'cd') return 'CD'
      if (lower === 'dps') return 'DPS'
      if (lower === 'id') return 'ID'
      return w.charAt(0).toUpperCase() + w.slice(1)
    })
    .join(' ')
  return lvlMatch ? `${base} (Lvl ${lvlMatch[2]})` : base
}

export default async function GameCodexPage({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>
  searchParams: Promise<{ category?: string; entry?: string; q?: string }>
}) {
  const { game: gameSlug } = await params
  const { category, entry: entrySlug, q } = await searchParams
  const [codex, shell] = await Promise.all([
    cachedCodexByGame(gameSlug, category),
    cachedShellData(),
  ])

  const gameObj = shell.games.find((g) => g.slug === gameSlug)
  const gameName = gameObj?.shortName || gameSlug.toUpperCase()
  const query = (q ?? '').trim().toLowerCase()

  const filteredEntries = codex.entries.filter((e) => {
    if (!query) return true
    return (
      e.name.toLowerCase().includes(query) ||
      (e.summary ?? '').toLowerCase().includes(query)
    )
  })

  const selectedEntry =
    (entrySlug && filteredEntries.find((e) => e.slug === entrySlug)) ||
    filteredEntries[0] ||
    null

  const buildHref = (opts: { cat?: string; entry?: string }) => {
    const p = new URLSearchParams()
    if (opts.cat) p.set('category', opts.cat)
    if (opts.entry) p.set('entry', opts.entry)
    if (q) p.set('q', q)
    const qs = p.toString()
    return qs ? `/${gameSlug}/codex?${qs}` : `/${gameSlug}/codex`
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.webp" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: gameName, href: `/${gameSlug}` },
            { label: 'Codex' },
          ]}
        />
      </div>

      {/* HERO */}
      <header className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-2xl sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
            Encyclopedia &amp; Meta Guide
          </p>
          <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {gameName} Codex
          </h1>
          <p className="mt-1.5 text-sm text-white/75">
            Every weapon, map, agent, and mechanic explained in plain language.
          </p>
        </div>
        <ShareButton title={`${gameName} Codex`} size="sm" />
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
        {/* Left: search + category list */}
        <aside className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-4 text-white">
          <form method="GET" action={`/${gameSlug}/codex`} className="relative">
            {category && <input type="hidden" name="category" value={category} />}
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder="Search Codex…"
              aria-label="Search Codex entries"
              className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#15151A] pr-3 pl-9 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </form>

          <nav aria-label="Codex categories">
            <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:pb-0">
              <li className="shrink-0">
                <Link
                  href={buildHref({})}
                  className={`flex min-h-[40px] items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition ${
                    !category
                      ? 'bg-[#5B2FA3] text-white'
                      : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>All categories</span>
                  <span className="font-mono text-[11px] opacity-75">
                    {codex.entries.length}
                  </span>
                </Link>
              </li>
              {codex.categories.map((cat) => {
                const active = category === cat.slug
                return (
                  <li key={cat.id} className="shrink-0">
                    <Link
                      href={buildHref({ cat: cat.slug })}
                      className={`flex min-h-[40px] items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition ${
                        active
                          ? 'bg-[#5B2FA3] text-white'
                          : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-[11px] opacity-75">
                        {cat.entryCount}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        {/* Right: detail panel + entry grid */}
        <div className="space-y-6">
          {filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#111115] p-10 text-center text-white">
              <BookOpen className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
              <h2 className="mt-3 font-heading text-lg font-bold text-white">
                No Codex entries in this category
              </h2>
              <p className="mt-1 text-sm text-white/65">
                Try another category or clear your search.
              </p>
              <Link
                href={`/${gameSlug}/codex`}
                className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
              >
                All Codex entries
              </Link>
            </div>
          ) : (
            <>
              {selectedEntry && (() => {
                const heroSkills = getHeroSkills(selectedEntry)
                const activeSpells = heroSkills
                const attrs =
                  selectedEntry.attributes && typeof selectedEntry.attributes === 'object'
                    ? (selectedEntry.attributes as Record<string, unknown>)
                    : null
                const ranking =
                  attrs?.ranking && typeof attrs.ranking === 'object'
                    ? (attrs.ranking as Record<string, unknown>)
                    : null
                const ratings =
                  attrs?.ratings && typeof attrs.ratings === 'object'
                    ? (attrs.ratings as Record<string, unknown>)
                    : null
                const flatAttrEntries = attrs
                  ? Object.entries(attrs)
                      .map(([k, v]) => [k, formatAttrValue(v), v] as const)
                      .filter((x): x is readonly [string, string, unknown] => x[1] !== null)
                  : []

                return (
                <section
                  aria-label={selectedEntry.name}
                  className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 text-white shadow-xl sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#120926] p-1.5">
                        <Media
                          src={selectedEntry.imageUrl}
                          alt={selectedEntry.name}
                          fallbackText={selectedEntry.name}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-heading text-2xl font-extrabold text-white">
                          {selectedEntry.name}
                        </h2>
                        {(selectedEntry.subCategory || selectedEntry.rarityOrTier) && (
                          <p className="mt-0.5 font-mono text-xs font-bold text-[#C4A8FF] uppercase">
                            {[selectedEntry.subCategory, selectedEntry.rarityOrTier]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right side of hero name: dynamic skill/spell image tiles (label only) */}
                    {activeSpells.length > 0 && (
                      <div className="flex flex-wrap items-start gap-2.5 sm:justify-end">
                        {activeSpells.map((sk, i) => {
                          const cd = skillCooldownLabel(sk)
                          const dmg = skillDamageLabel(sk)
                          const cost =
                            sk.costLabel ||
                            (Array.isArray(sk.cost) && sk.cost.length
                              ? sk.cost.join(' / ')
                              : sk.cost != null
                                ? String(sk.cost)
                                : null)
                          const rawSlot = (sk.slot || '').trim()
                          const displayLabel = rawSlot
                            ? rawSlot.replace(/\s*\(Ultimate\)\s*/i, '').trim()
                            : `Spell ${i + 1}`
                          const shortBadge = /^passive$/i.test(displayLabel)
                            ? 'P'
                            : displayLabel.match(/\d+/)
                              ? `S${displayLabel.match(/\d+/)![0]}`
                              : `S${i + 1}`
                          const tooltip = [
                            `${displayLabel}${sk.name ? `: ${sk.name}` : ''}`,
                            cd ? `CD: ${cd}` : null,
                            cost ? `Cost: ${cost}` : null,
                            dmg ? `Base: ${dmg}` : null,
                            sk.description || null,
                          ]
                            .filter(Boolean)
                            .join('\n')
                          return (
                            <div
                              key={`${sk.name}-${i}`}
                              title={tooltip}
                              className="flex flex-col items-center gap-1"
                            >
                              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#C4B5FD]/30 bg-[#120926] shadow-md">
                                {sk.iconUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={sk.iconUrl}
                                    alt={displayLabel}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span className="font-mono text-xs font-extrabold text-[#C4A8FF]">
                                    {shortBadge}
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-[10px] font-bold tracking-wide text-[#C4A8FF] uppercase">
                                {displayLabel}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {selectedEntry.summary && (
                    <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
                      {selectedEntry.summary}
                    </p>
                  )}

                  {/* Clean Meta Ranking Strip */}
                  {ranking && (
                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
                      {ranking.tier != null && (
                        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                          <p className="font-mono text-[10px] font-bold text-amber-200/80 uppercase">Tier</p>
                          <p className="mt-0.5 font-heading text-lg font-extrabold text-amber-200">{String(ranking.tier)}</p>
                        </div>
                      )}
                      {ranking.winRate != null && (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                          <p className="font-mono text-[10px] font-bold text-white/55 uppercase">Win Rate</p>
                          <p className="mt-0.5 font-mono text-base font-extrabold text-emerald-300 tabular-nums">{String(ranking.winRate)}%</p>
                        </div>
                      )}
                      {ranking.pickRate != null && (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                          <p className="font-mono text-[10px] font-bold text-white/55 uppercase">Pick Rate</p>
                          <p className="mt-0.5 font-mono text-base font-extrabold text-white tabular-nums">{String(ranking.pickRate)}%</p>
                        </div>
                      )}
                      {ranking.banRate != null && (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                          <p className="font-mono text-[10px] font-bold text-white/55 uppercase">Ban Rate</p>
                          <p className="mt-0.5 font-mono text-base font-extrabold text-rose-300 tabular-nums">{String(ranking.banRate)}%</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Clean Ratings Bars */}
                  {ratings && (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {Object.entries(ratings).map(([rk, rv]) => {
                        const val = typeof rv === 'number' ? rv : null
                        if (val === null) return null
                        return (
                          <div key={rk} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                            <div className="flex justify-between gap-2 text-xs">
                              <span className="capitalize text-white/65">{rk}</span>
                              <span className="font-mono font-bold text-white">{val}/10</span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <div className="h-full rounded-full bg-[#8E5CF6]" style={{ width: `${Math.min(100, val * 10)}%` }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {flatAttrEntries.length > 0 && (
                    <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                      {flatAttrEntries.map(([k, display, raw]) => {
                        const num = typeof raw === 'number' ? raw : null
                        return (
                          <div
                            key={k}
                            className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-sm"
                          >
                            <div className="flex justify-between gap-2">
                              <dt className="font-medium text-white/65">
                                {formatAttrLabel(k)}
                              </dt>
                              <dd className="text-right font-bold tabular-nums text-white">
                                {display}
                              </dd>
                            </div>
                            {num !== null && num >= 0 && num <= 100 && (
                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full bg-[#8E5CF6]"
                                  style={{ width: `${num}%` }}
                                />
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </dl>
                  )}
                </section>
                )
              })()}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEntries.map((entry) => {
                  const isSelected = selectedEntry?.id === entry.id
                  const subtitle =
                    [entry.subCategory, entry.rarityOrTier].filter(Boolean).join(' · ') ||
                    (() => {
                      const first = entry.attributes
                        ? Object.entries(entry.attributes)
                            .map(([k, v]) => [k, formatAttrValue(v)] as const)
                            .find((x): x is readonly [string, string] => x[1] !== null)
                        : null
                      return first ? `${first[0]}: ${first[1]}` : ''
                    })()
                  return (
                    <Link
                      key={entry.id}
                      href={buildHref({ cat: category, entry: entry.slug })}
                      className={`flex items-center gap-3 rounded-2xl border p-4 text-white transition ${
                        isSelected
                          ? 'border-[#8E5CF6] bg-[#15151A]'
                          : 'border-white/[0.08] bg-[#111115] hover:border-[#C4B5FD]/30 hover:bg-[#15151A]'
                      }`}
                    >
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#120926] p-1">
                        <Media
                          src={entry.imageUrl}
                          alt={entry.name}
                          fallbackText={entry.name}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-contain"
                          rounded="none"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold text-white">
                          {entry.name}
                        </p>
                        {subtitle && (
                          <p className="truncate font-mono text-[11px] text-white/60">
                            {subtitle}
                          </p>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
