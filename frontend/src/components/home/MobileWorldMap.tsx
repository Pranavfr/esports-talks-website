'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  geoCentroid,
  geoMercator,
  geoPath,
  type GeoPermissibleObjects,
} from 'd3-geo'
import { feature } from 'topojson-client'
import countriesAtlas from 'world-atlas/countries-110m.json'
import { ArrowUpRight, X } from 'lucide-react'
import type { GlobeEntityItem, GlobeRegionBucket } from './RegionalOrgsGlobe'

// Taller vertical aspect ratio + Mercator projection naturally stretches countries tall & bold for mobile
const MAP_WIDTH = 720
const MAP_HEIGHT = 660

type AtlasTopology = Parameters<typeof feature>[0]

interface AtlasCountryFeature {
  type: 'Feature'
  id?: string | number
  properties?: { name?: string }
  geometry: GeoPermissibleObjects
}

// Centered to frame NA, LATAM, EU, MENA, India, SEA, East Asia, and AU generously edge-to-edge
const PROJECTION = geoMercator()
  .scale(158)
  .center([16, 18])
  .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 24])
const PATH_GEN = geoPath(PROJECTION)

const COUNTRY_PATHS: { name: string; d: string; key: string; cx: number; cy: number }[] = (() => {
  const topo = countriesAtlas as unknown as AtlasTopology
  const obj = (countriesAtlas as unknown as { objects: { countries: unknown } }).objects.countries
  const fc = feature(topo, obj as never) as unknown as { features: AtlasCountryFeature[] }
  return fc.features
    .map((f, idx) => {
      const name = (f.properties?.name || '').trim()
      if (!name || name === 'Antarctica') return null
      const d = PATH_GEN(f.geometry)
      if (!d) return null
      const centroid = geoCentroid(f.geometry)
      const pt = PROJECTION(centroid) ?? [MAP_WIDTH / 2, MAP_HEIGHT / 2]
      return { name, d, key: String(f.id ?? idx), cx: pt[0], cy: pt[1] }
    })
    .filter((x): x is { name: string; d: string; key: string; cx: number; cy: number } => Boolean(x))
})()

function normalizeCountry(raw?: string | null): string {
  const s = (raw ?? '').trim().toLowerCase()
  if (!s) return ''
  if (s === 'in' || s === 'ind' || s === 'india') return 'india'
  if (s === 'us' || s === 'usa' || s === 'united states' || s === 'united states of america')
    return 'united states of america'
  if (s === 'uk' || s === 'gb' || s === 'great britain' || s === 'united kingdom')
    return 'united kingdom'
  if (s === 'kr' || s === 'korea' || s === 'south korea') return 'south korea'
  if (s === 'cn' || s === 'china') return 'china'
  if (s === 'jp' || s === 'japan') return 'japan'
  if (s === 'id' || s === 'indonesia') return 'indonesia'
  if (s === 'ph' || s === 'philippines') return 'philippines'
  if (s === 'th' || s === 'thailand') return 'thailand'
  if (s === 'vn' || s === 'vietnam') return 'vietnam'
  if (s === 'my' || s === 'malaysia') return 'malaysia'
  if (s === 'sg' || s === 'singapore') return 'singapore'
  if (s === 'br' || s === 'brazil') return 'brazil'
  if (s === 'de' || s === 'germany') return 'germany'
  if (s === 'fr' || s === 'france') return 'france'
  if (s === 'es' || s === 'spain') return 'spain'
  if (s === 'se' || s === 'sweden') return 'sweden'
  if (s === 'dk' || s === 'denmark') return 'denmark'
  if (s === 'ua' || s === 'ukraine') return 'ukraine'
  if (s === 'ru' || s === 'russia' || s === 'russian federation') return 'russia'
  if (s === 'kz' || s === 'kazakhstan') return 'kazakhstan'
  if (s === 'by' || s === 'belarus') return 'belarus'
  if (s === 'uz' || s === 'uzbekistan') return 'uzbekistan'
  if (s === 'mn' || s === 'mongolia') return 'mongolia'
  if (s === 'tr' || s === 'turkey' || s === 'türkiye' || s === 'turkiye') return 'turkey'
  if (s === 'sa' || s === 'saudi arabia') return 'saudi arabia'
  if (s === 'ae' || s === 'uae' || s === 'united arab emirates') return 'united arab emirates'
  if (s === 'au' || s === 'australia') return 'australia'
  if (s === 'ca' || s === 'canada') return 'canada'
  if (s === 'mx' || s === 'mexico') return 'mexico'
  if (s === 'ar' || s === 'argentina') return 'argentina'
  if (s === 'pk' || s === 'pakistan') return 'pakistan'
  if (s === 'np' || s === 'nepal') return 'nepal'
  if (s === 'bd' || s === 'bangladesh') return 'bangladesh'
  return s
}

interface MobileWorldMapProps {
  regions: GlobeRegionBucket[]
  allEntities: GlobeEntityItem[]
  totalOrgs: number
  totalTeams: number
}

// Radial scatter offsets so multiple org logos inside a single country stay legible
const PIN_OFFSETS: Array<[number, number]> = [
  [0, 0],
  [5.2, -3.4],
  [-5.2, 3.2],
  [4.8, 3.6],
]

// Larger visual spread for huge landmasses (Russia, Canada, USA, China, Brazil, India)
const WIDE_PIN_OFFSETS: Array<[number, number]> = [
  [-6, 0],
  [0, -3.6],
  [6, 1.2],
  [2.5, 4.2],
]

const MAJOR_COUNTRIES = new Set([
  'russia',
  'united states of america',
  'canada',
  'india',
  'china',
  'brazil',
  'south korea',
  'indonesia',
  'germany',
  'france',
  'united kingdom',
])

export function MobileWorldMap({ regions, allEntities }: MobileWorldMapProps) {
  const [selected, setSelected] = useState<{
    label: string
    xPct: number
    yPct: number
    items: GlobeEntityItem[]
  } | null>(null)
  const [expanded, setExpanded] = useState(false)

  const entitiesByCountry = useMemo(() => {
    const map = new Map<string, GlobeEntityItem[]>()
    for (const item of allEntities) {
      const k = normalizeCountry(item.countryName)
      if (!k) continue
      const list = map.get(k) ?? []
      list.push(item)
      map.set(k, list)
    }
    return map
  }, [allEntities])

  // Subtle curved network arcs linking major regional hubs (pure static SVG, 0 runtime cost)
  const hubArcs = useMemo(() => {
    const pts = regions
      .slice(0, 6)
      .map((r) => PROJECTION([r.lng, r.lat]))
      .filter((p): p is [number, number] => Boolean(p))
    const arcs: string[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!
      const b = pts[i + 1]!
      const mx = (a[0] + b[0]) / 2
      const my = (a[1] + b[1]) / 2 - Math.min(64, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.22)
      arcs.push(`M ${a[0].toFixed(1)} ${a[1].toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`)
    }
    return arcs
  }, [regions])

  // Plot org logo pins PER COUNTRY (2+ per country, 3-4 for bigger countries, up to 64 total)
  const countryPins = useMemo(() => {
    const pins: Array<{
      id: string
      countryName: string
      org: GlobeEntityItem
      items: GlobeEntityItem[]
      xPct: number
      yPct: number
      isPrimary: boolean
    }> = []

    const rankedCountries = COUNTRY_PATHS.map((c) => {
      const normName = normalizeCountry(c.name)
      const items = entitiesByCountry.get(normName) ?? []
      return { country: c, normName, items }
    })
      .filter((x) => x.items.length > 0)
      .sort((a, b) => b.items.length - a.items.length)

    // Pass 1: Ensure every country gets up to 2 logos first (so USA, Canada, Russia, etc. are never starved)
    const remainingByCountry: Array<{
      country: (typeof COUNTRY_PATHS)[number]
      normName: string
      items: GlobeEntityItem[]
      extraPicks: GlobeEntityItem[]
      baseX: number
      baseY: number
    }> = []

    for (const { country, normName, items } of rankedCountries) {
      if (pins.length >= 64) break
      const baseX = (country.cx / MAP_WIDTH) * 100
      const baseY = (country.cy / MAP_HEIGHT) * 100
      if (baseX < 2 || baseX > 98 || baseY < 4 || baseY > 96) continue

      const withLogos = items.filter((i) => Boolean(i.logoUrl))
      const pool = withLogos.length > 0 ? withLogos : items
      const isMajor = MAJOR_COUNTRIES.has(normName)
      const maxForCountry = isMajor
        ? Math.min(4, Math.max(2, pool.length))
        : pool.length >= 5
          ? 3
          : Math.min(2, pool.length)
      const offsets = isMajor ? WIDE_PIN_OFFSETS : PIN_OFFSETS

      const initialPicks = pool.slice(0, Math.min(2, maxForCountry))
      initialPicks.forEach((org, idx) => {
        if (pins.length >= 64) return
        const [ox, oy] = offsets[idx] ?? [0, 0]
        pins.push({
          id: `${country.key}-${org.id}`,
          countryName: country.name,
          org,
          items,
          xPct: Math.max(4, Math.min(96, baseX + ox)),
          yPct: Math.max(6, Math.min(94, baseY + oy)),
          isPrimary: idx === 0,
        })
      })

      const extraPicks = pool.slice(initialPicks.length, maxForCountry)
      if (extraPicks.length > 0) {
        remainingByCountry.push({ country, normName, items, extraPicks, baseX, baseY })
      }
    }

    // Pass 2: Add 3rd & 4th logos for bigger countries
    for (const { country, normName, items, extraPicks, baseX, baseY } of remainingByCountry) {
      if (pins.length >= 64) break
      const offsets = MAJOR_COUNTRIES.has(normName) ? WIDE_PIN_OFFSETS : PIN_OFFSETS
      extraPicks.forEach((org, idx) => {
        if (pins.length >= 64) return
        const [ox, oy] = offsets[idx + 2] ?? [0, 0]
        pins.push({
          id: `${country.key}-${org.id}`,
          countryName: country.name,
          org,
          items,
          xPct: Math.max(4, Math.min(96, baseX + ox)),
          yPct: Math.max(6, Math.min(94, baseY + oy)),
          isPrimary: false,
        })
      })
    }

    return pins
  }, [entitiesByCountry])

  const openCountryPopup = (countryName: string, xPct: number, yPct: number, preloaded?: GlobeEntityItem[]) => {
    setExpanded(false)
    if (selected?.label === countryName) {
      setSelected(null)
      return
    }
    const items =
      preloaded ??
      entitiesByCountry.get(normalizeCountry(countryName)) ??
      allEntities.filter(
        (e) =>
          (e.countryName ?? '').toLowerCase().includes(countryName.toLowerCase()) ||
          e.regionLabel.toLowerCase().includes(countryName.toLowerCase())
      )
    setSelected({ label: countryName, xPct, yPct, items })
  }

  const visibleItems = selected
    ? expanded
      ? selected.items.slice(0, 10)
      : selected.items.slice(0, 3)
    : []

  const popupLeftPct = selected ? Math.max(26, Math.min(74, selected.xPct)) : 50
  const showBelow = selected ? selected.yPct < 52 : false

  const getCountryFill = (count: number, isSelected: boolean) => {
    if (isSelected) return '#8B5CF6'
    if (count >= 10) return 'rgba(109, 70, 198, 0.88)'
    if (count >= 3) return 'rgba(84, 58, 148, 0.8)'
    if (count >= 1) return 'rgba(60, 44, 108, 0.74)'
    return 'rgba(30, 24, 50, 0.65)'
  }

  return (
    <div className="relative -mx-3.5 mt-4 mb-4 w-[calc(100%+1.75rem)] overflow-visible bg-transparent sm:mx-0 sm:my-0 sm:w-full">
      {/* Subtle radial glow vignette blending directly into the page background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(109,40,217,0.16)_0%,transparent_70%)]"
      />

      {/* Tall Mercator SVG World Map — pure clean countries, zero square gridlines */}
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="relative z-0 h-auto w-full touch-pan-y overflow-hidden select-none bg-transparent"
        role="img"
        aria-label="World esports map"
      >
        <g>
          {COUNTRY_PATHS.map((c) => {
            const count = entitiesByCountry.get(normalizeCountry(c.name))?.length ?? 0
            const isSelected = selected?.label === c.name
            return (
              <path
                key={c.key}
                d={c.d}
                onClick={() =>
                  openCountryPopup(
                    c.name,
                    (c.cx / MAP_WIDTH) * 100,
                    (c.cy / MAP_HEIGHT) * 100
                  )
                }
                fill={getCountryFill(count, isSelected)}
                stroke={
                  isSelected
                    ? '#EDE9FE'
                    : count > 0
                      ? 'rgba(196, 181, 253, 0.55)'
                      : 'rgba(196, 181, 253, 0.16)'
                }
                strokeWidth={isSelected ? 1.3 : 0.5}
                className="cursor-pointer transition-colors duration-150"
              />
            )
          })}
        </g>

        <g fill="none" stroke="rgba(196, 181, 253, 0.25)" strokeWidth={0.85} strokeDasharray="3 4">
          {hubArcs.map((d, idx) => (
            <path key={idx} d={d} />
          ))}
        </g>
      </svg>

      {/* Per-Country Org Logo Pins floating directly on the map (up to 24 pins) */}
      {countryPins.map((pin) => {
        const isAct = selected?.label === pin.countryName
        return (
          <button
            key={pin.id}
            type="button"
            onClick={() => openCountryPopup(pin.countryName, pin.xPct, pin.yPct, pin.items)}
            aria-label={`${pin.org.name} — ${pin.countryName}`}
            style={{
              left: `${pin.xPct.toFixed(3)}%`,
              top: `${pin.yPct.toFixed(3)}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute flex items-center justify-center overflow-hidden rounded-full border bg-[#100D1B]/95 p-0.5 shadow-md transition active:scale-95 ${
              pin.isPrimary ? 'z-20 h-7 w-7' : 'z-10 h-6 w-6 opacity-95'
            } ${
              isAct
                ? 'scale-110 border-amber-300 ring-2 ring-amber-300/35'
                : 'border-[#C4B5FD]/55'
            }`}
          >
            {pin.org.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={pin.org.logoUrl}
                alt={pin.org.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="font-mono text-[8px] font-bold text-[#DDD6FE]">
                {pin.org.shortCode.slice(0, 2)}
              </span>
            )}
          </button>
        )
      })}

      {/* Anchored Pop-Up right ON the map at the tapped country/pin */}
      {selected && (
        <div
          style={{
            left: `${popupLeftPct.toFixed(3)}%`,
            top: `${selected.yPct.toFixed(3)}%`,
            transform: showBelow ? 'translate(-50%, 14px)' : 'translate(-50%, calc(-100% - 14px))',
          }}
          className="absolute z-30 w-[252px] max-w-[92%] rounded-xl border border-white/20 bg-[#0E0C16]/96 p-2.5 shadow-2xl"
          role="dialog"
          aria-label={`${selected.label} organizations`}
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="truncate font-heading text-[11px] font-black tracking-wide text-white uppercase">
              {selected.label}{' '}
              <span className="font-mono text-[9px] font-semibold text-[#C4B5FD]">
                ({selected.items.length})
              </span>
            </p>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close popup"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.1] text-white/80"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          {visibleItems.length === 0 ? (
            <p className="py-1 text-center text-[10px] text-[#9CA3AF]">
              No orgs mapped yet.
            </p>
          ) : (
            <div className="grid max-h-[150px] grid-cols-1 gap-1 overflow-y-auto">
              {visibleItems.map((org) => (
                <Link
                  key={org.id}
                  href={org.href}
                  onClick={() => setSelected(null)}
                  className="flex items-center gap-2 rounded-lg bg-white/[0.05] px-2 py-1.5 active:bg-white/[0.12]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-white/[0.06] p-0.5">
                    {org.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={org.logoUrl}
                        alt={org.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="font-mono text-[8px] font-bold text-[#DDD6FE]">
                        {org.shortCode.slice(0, 2)}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 truncate text-[11px] font-bold text-white">
                    {org.name}
                  </span>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-1.5 flex items-center justify-between border-t border-white/[0.08] pt-1.5">
            {selected.items.length > visibleItems.length ? (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="font-mono text-[9px] font-bold text-[#C4B5FD] uppercase"
              >
                +{selected.items.length - visibleItems.length} more
              </button>
            ) : expanded && selected.items.length > 3 ? (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="font-mono text-[9px] font-bold text-[#9CA3AF] uppercase"
              >
                Less
              </button>
            ) : (
              <span />
            )}
            <Link
              href="/orgs"
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold text-white uppercase"
            >
              All Orgs <ArrowUpRight className="h-2.5 w-2.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
