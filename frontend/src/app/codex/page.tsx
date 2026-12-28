import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, BookOpen, Crosshair, Map as MapIcon, Search, Shield } from 'lucide-react'
import { cachedCodexByGame, cachedEntityCredits, cachedShellData } from '@/lib/cache'
import { CreditsBar } from '@/components/wiki/CreditsBar'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { PageBackdrop } from '@/components/layout/PageBackdrop'
import { Media } from '@/components/ui/Media'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Game Codex',
  description: 'Plain-language encyclopedia of weapons, maps, agents, and mechanics across esports titles.',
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

export default async function GlobalCodexPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; category?: string; entry?: string; q?: string }>
}) {
  const { game, category, entry: entrySlug, q } = await searchParams
  const shell = await cachedShellData()
  const games = shell.games

  const selectedGame = game ? games.find((g) => g.slug === game) ?? null : null

  // LANDING VIEW: No game selected yet -> Explain Codex + Game Picker
  if (!selectedGame) {
    return (
      <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
        <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />

        <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
          <Breadcrumbs items={[{ label: 'Game Codex' }]} />
        </div>

        {/* HERO EXPLAINER */}
        <header className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0B0814]/80 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8E5CF6]/20 blur-3xl"
          />
          <div className="relative max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#5B2FA3] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              Encyclopedia &amp; Meta Guide
            </span>
            <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Game Codex
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
              Your plain-language esports reference library. Pick a title below to explore weapon stats, map callouts, agents or characters, throwables, and competitive scoring rules.
            </p>
          </div>

          <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
                <Crosshair className="h-4 w-4 text-[#C4A8FF]" aria-hidden="true" />
                Weapons &amp; Gear
              </div>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                Damage profiles, fire rates, recoil behaviour, attachments, and meta loadouts.
              </p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
                <MapIcon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Maps &amp; Zones
              </div>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                Drop spots, rotation routes, bombsites, and competitive map pool details.
              </p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-heading text-sm font-bold text-white">
                <Shield className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Agents, Roles &amp; Rules
              </div>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                Abilities, squad roles, scoring formats, and tournament mechanics explained clearly.
              </p>
            </div>
          </div>
        </header>

        {/* GAME PICKER GRID */}
        <section aria-label="Choose a game" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
                Select a Game to Open Its Codex
              </h2>
              <p className="mt-0.5 text-xs text-white/65 sm:text-sm">
                Choose any title below to browse its categories and stats.
              </p>
            </div>
            <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] font-bold text-[#C4A8FF]">
              {games.length} Titles
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {games.map((g) => (
              <Link
                key={g.id}
                href={`/codex?game=${g.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#0B0814]/75 p-4 text-white shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#8E5CF6] hover:bg-[#120926]/90 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/95 p-1.5 shadow-md sm:h-14 sm:w-14">
                    {g.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={g.logoUrl}
                        alt={g.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="font-mono text-xs font-extrabold text-[#190D33]">
                        {g.shortName || g.name.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/65 transition group-hover:border-[#8E5CF6] group-hover:bg-[#5B2FA3] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-[#C4A8FF] uppercase">
                    {g.shortName || g.slug}
                  </p>
                  <h3 className="mt-0.5 line-clamp-1 font-heading text-base font-extrabold text-white group-hover:text-[#C4A8FF] sm:text-lg">
                    {g.name}
                  </h3>
                  <p className="mt-2 font-mono text-[11px] font-semibold text-white/55">
                    Open Codex →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    )
  }

  // SELECTED GAME CODEX VIEW
  const gameSlug = selectedGame.slug
  const gameName = selectedGame.shortName || selectedGame.name || gameSlug.toUpperCase()
  const codex = await cachedCodexByGame(gameSlug, category)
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

  const entryCredits = selectedEntry
    ? await cachedEntityCredits('codex_entry', selectedEntry.id)
    : []

  const buildHref = (opts: { g?: string; cat?: string; entry?: string }) => {
    const p = new URLSearchParams()
    const targetGame = opts.g ?? gameSlug
    if (targetGame) p.set('game', targetGame)
    if (opts.cat) p.set('category', opts.cat)
    if (opts.entry) p.set('entry', opts.entry)
    if (q && !opts.g) p.set('q', q)
    const qs = p.toString()
    return qs ? `/codex?${qs}` : '/codex'
  }

  return (
    <div className="relative z-0 mx-auto max-w-[1240px] space-y-6 px-4 pt-8 pb-10 sm:px-6 sm:pt-12">
      <PageBackdrop src="/Modern Purple Esports Broadcast Backdrop.png" />

      <div className="[&_a]:text-[#C4A8FF] [&_span]:text-white/80">
        <Breadcrumbs
          items={[
            { label: 'Game Codex', href: '/codex' },
            { label: gameName },
          ]}
        />
      </div>

      {/* HERO + GAME SWITCHER */}
      <header className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-2xl backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-white/95 p-1.5 shadow-lg sm:h-16 sm:w-16">
              {selectedGame.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={selectedGame.logoUrl}
                  alt={selectedGame.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-mono text-xs font-extrabold text-[#190D33]">
                  {gameName}
                </span>
              )}
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#C4A8FF] uppercase">
                Encyclopedia &amp; Meta Guide
              </p>
              <h1 className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                {selectedGame.name} Codex
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/codex"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-white transition hover:border-white/30 hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Games
            </Link>
            <Link
              href={`/${gameSlug}`}
              className="inline-flex items-center rounded-xl border border-[#8E5CF6]/50 bg-[#5B2FA3]/60 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#5B2FA3]"
            >
              {gameName} Hub →
            </Link>
          </div>
        </div>

        {games.length > 1 && (
          <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto border-t border-white/10 pt-4 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {games.map((g) => {
              const active = g.slug === gameSlug
              return (
                <Link
                  key={g.id}
                  href={buildHref({ g: g.slug })}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[#8E5CF6] bg-[#5B2FA3] text-white shadow-sm'
                      : 'border-white/15 bg-white/[0.05] text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {g.logoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={g.logoUrl}
                      alt=""
                      className="h-4 w-4 rounded-xs object-contain"
                    />
                  )}
                  {g.shortName || g.name}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
        {/* Left: search + category list */}
        <aside className="space-y-4 rounded-3xl border border-white/15 bg-[#0B0814]/70 p-4 text-white backdrop-blur-xl">
          <form method="GET" action="/codex" className="relative">
            <input type="hidden" name="game" value={gameSlug} />
            {category && <input type="hidden" name="category" value={category} />}
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ''}
              placeholder={`Search ${gameName} Codex…`}
              aria-label="Search Codex entries"
              className="h-11 w-full rounded-xl border border-white/15 bg-[#120926]/85 pr-3 pl-9 text-sm text-white placeholder:text-white/45 focus:border-[#8E5CF6] focus:outline-none"
            />
          </form>

          <nav aria-label="Codex categories">
            <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:pb-0">
              <li className="shrink-0">
                <Link
                  href={buildHref({ g: gameSlug })}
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
                      href={buildHref({ g: gameSlug, cat: cat.slug })}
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
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#0B0814]/65 p-10 text-center text-white backdrop-blur-xl">
              <BookOpen className="mx-auto h-9 w-9 text-white/35" aria-hidden="true" />
              <h2 className="mt-3 font-heading text-lg font-bold text-white">
                No Codex entries for {gameName} yet
              </h2>
              <p className="mt-1 text-sm text-white/65">
                Try another game above, switch category, or clear your search.
              </p>
              <Link
                href="/codex"
                className="mt-5 inline-flex items-center rounded-xl bg-[#5B2FA3] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#6E3BC2]"
              >
                Choose another game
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
                  className="rounded-3xl border border-white/15 bg-[#0B0814]/75 p-5 text-white shadow-xl backdrop-blur-xl sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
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
                              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#8E5CF6]/45 bg-[#120926] shadow-md">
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

              <CreditsBar credits={entryCredits} />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEntries.map((entry) => {
                  const isSelected = selectedEntry?.id === entry.id
                  const firstStat = entry.attributes
                    ? Object.entries(entry.attributes)
                        .map(([k, v]) => [k, formatAttrValue(v)] as const)
                        .find((x): x is readonly [string, string] => x[1] !== null) ?? null
                    : null
                  return (
                    <Link
                      key={entry.id}
                      href={buildHref({ g: gameSlug, cat: category, entry: entry.slug })}
                      className={`flex items-center gap-3 rounded-2xl border p-4 text-white backdrop-blur-xl transition ${
                        isSelected
                          ? 'border-[#8E5CF6] bg-[#5B2FA3]/30'
                          : 'border-white/12 bg-[#0B0814]/65 hover:border-[#8E5CF6]/60 hover:bg-[#120926]/80'
                      }`}
                    >
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#120926] p-1">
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
                        {firstStat && (
                          <p className="truncate font-mono text-[11px] text-white/60">
                            {firstStat[0]}: {String(firstStat[1])}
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
