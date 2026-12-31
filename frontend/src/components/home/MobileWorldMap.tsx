'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { geoCentroid, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from 'd3-geo'
import { feature } from 'topojson-client'
import countriesAtlas from 'world-atlas/countries-110m.json'
import { ArrowUpRight, X } from 'lucide-react'
import type { GlobeEntityItem, GlobeRegionBucket } from './RegionalOrgsGlobe'

const MAP_WIDTH = 720
const MAP_HEIGHT = 360

type AtlasTopology = Parameters<typeof feature>[0]

interface AtlasCountryFeature {
  type: 'Feature'
  id?: string | number
  properties?: { name?: string }
  geometry: GeoPermissibleObjects
}

// Pre-compute all SVG country paths & centroids once at module load (0 runtime CPU!)
const PROJECTION = geoNaturalEarth1()
  .scale(132)
  .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 10])
const PATH_GEN = geoPath(PROJECTION)

const COUNTRY_PATHS: { name: string; d: string; key: string; cx: number; cy: number }[] = (() => {
  const topo = countriesAtlas as unknown as AtlasTopology
  const obj = (countriesAtlas as unknown as { objects: { countries: unknown } }).objects.countries
  const fc = feature(topo, obj as never) as unknown as { features: AtlasCountryFeature[] }
  return fc.features
    .map((f, idx) => {
      const d = PATH_GEN(f.geometry)
      const name = (f.properties?.name || '').trim()
      if (!d || !name) return null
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
  if (s === 'ru' || s === 'russia') return 'russia'
  if (s === 'tr' || s === 'turkey' || s === 'türkiye') return 'turkey'
  if (s === 'sa' || s === 'saudi arabia') return 'saudi arabia'
  if (s === 'au' || s === 'australia') return 'australia'
  if (s === 'ca' || s === 'canada') return 'canada'
  return s
}

interface MobileWorldMapProps {
  regions: GlobeRegionBucket[]
  allEntities: GlobeEntityItem[]
  totalOrgs: number
  totalTeams: number
}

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

  // Static org logo pins sitting right on each regional hub (just like the desktop globe!)
  const hubPins = useMemo(() => {
    return regions
      .map((r) => {
        const pt = PROJECTION([r.lng, r.lat])
        if (!pt) return null
        const leadOrg = r.items.find((i) => Boolean(i.logoUrl)) ?? r.items[0] ?? null
        if (!leadOrg) return null
        return {
          region: r,
          leadOrg,
          xPct: Math.max(6, Math.min(94, (pt[0] / MAP_WIDTH) * 100)),
          yPct: Math.max(8, Math.min(90, (pt[1] / MAP_HEIGHT) * 100)),
        }
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
  }, [regions])

  const openCountryPopup = (c: { name: string; cx: number; cy: number }) => {
    setExpanded(false)
    if (selected?.label === c.name) {
      setSelected(null)
      return
    }
    const exact = entitiesByCountry.get(normalizeCountry(c.name)) ?? []
    const items =
      exact.length > 0
        ? exact
        : allEntities.filter(
            (e) =>
              (e.countryName ?? '').toLowerCase().includes(c.name.toLowerCase()) ||
              e.regionLabel.toLowerCase().includes(c.name.toLowerCase())
          )
    setSelected({
      label: c.name,
      xPct: (c.cx / MAP_WIDTH) * 100,
      yPct: (c.cy / MAP_HEIGHT) * 100,
      items,
    })
  }

  const openRegionPopup = (region: GlobeRegionBucket, xPct: number, yPct: number) => {
    setExpanded(false)
    if (selected?.label === region.label) {
      setSelected(null)
      return
    }
    setSelected({ label: region.label, xPct, yPct, items: region.items })
  }

  const visibleItems = selected
    ? expanded
      ? selected.items.slice(0, 10)
      : selected.items.slice(0, 4)
    : []

  // Keep the on-map popup cleanly clamped inside left/right bounds
  const popupLeftPct = selected ? Math.max(24, Math.min(76, selected.xPct)) : 50
  const showBelow = selected ? selected.yPct < 48 : false

  return (
    <div className="relative w-full bg-transparent">
      {/* Pure SVG World Map sitting directly on the actual page background */}
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="h-auto w-full touch-pan-y select-none bg-transparent"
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
                onClick={() => openCountryPopup(c)}
                fill={
                  isSelected
                    ? '#8B5CF6'
                    : count > 0
                      ? 'rgba(76, 54, 132, 0.72)'
                      : 'rgba(34, 26, 58, 0.65)'
                }
                stroke={
                  isSelected
                    ? '#EDE9FE'
                    : count > 0
                      ? 'rgba(196, 181, 253, 0.52)'
                      : 'rgba(196, 181, 253, 0.18)'
                }
                strokeWidth={isSelected ? 1.25 : 0.45}
                className="cursor-pointer transition-colors duration-150"
              />
            )
          })}
        </g>
      </svg>

      {/* Org Logo Pins floating directly on the map (static HTML, zero rAF!) */}
      {hubPins.map((pin) => {
        const isAct = selected?.label === pin.region.label
        return (
          <button
            key={pin.region.key}
            type="button"
            onClick={() => openRegionPopup(pin.region, pin.xPct, pin.yPct)}
            aria-label={`${pin.region.label} organizations`}
            style={{
              left: `${pin.xPct}%`,
              top: `${pin.yPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute z-10 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border bg-[#100D1B]/95 p-1 shadow-md transition active:scale-95 ${
              isAct
                ? 'scale-110 border-amber-300 ring-2 ring-amber-300/35'
                : 'border-[#C4B5FD]/55'
            }`}
          >
            {pin.leadOrg.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={pin.leadOrg.logoUrl}
                alt={pin.leadOrg.name}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="font-mono text-[8px] font-bold text-[#DDD6FE]">
                {pin.leadOrg.shortCode.slice(0, 2)}
              </span>
            )}
          </button>
        )
      })}

      {/* Anchored Pop-Up right ON the map at the tapped country/pin */}
      {selected && (
        <div
          style={{
            left: `${popupLeftPct}%`,
            top: `${selected.yPct}%`,
            transform: showBelow ? 'translate(-50%, 14px)' : 'translate(-50%, calc(-100% - 14px))',
          }}
          className="absolute z-30 w-[236px] max-w-[90%] rounded-xl border border-white/20 bg-[#0E0C16]/96 p-2.5 shadow-2xl"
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
            <div className="grid max-h-[140px] grid-cols-1 gap-1 overflow-y-auto">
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
            ) : expanded && selected.items.length > 4 ? (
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
