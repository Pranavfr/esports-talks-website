'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  geoArea,
  geoCentroid,
  geoContains,
  geoDistance,
  geoGraticule10,
  geoOrthographic,
  geoPath,
  type GeoPermissibleObjects,
} from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import countriesAtlas from 'world-atlas/countries-110m.json'
import gsap from 'gsap'
import {
  ArrowUpRight,
  Globe2,
  MapPin,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ZoomIn,
} from 'lucide-react'
import { MobileWorldMap } from './MobileWorldMap'

export interface GlobeEntityItem {
  id: string
  name: string
  shortCode: string
  logoUrl: string
  href: string
  regionKey: string
  regionLabel: string
  countryName?: string
  kind: 'org' | 'team'
  metricLabel?: string
}

export interface GlobeRegionBucket {
  key: string
  label: string
  lat: number
  lng: number
  totalCount: number
  items: GlobeEntityItem[]
}

interface RegionalOrgsGlobeProps {
  regions: GlobeRegionBucket[]
  allEntities?: GlobeEntityItem[]
  totalOrgs: number
  totalTeams: number
  embedded?: boolean
  variant?: 'section' | 'hero'
}

interface GlobePin extends GlobeEntityItem {
  lat: number
  lng: number
}

interface CountryFeature {
  type: 'Feature'
  id?: string | number
  properties?: { name?: string }
  geometry: GeoPermissibleObjects
}

interface SelectedCountryState {
  name: string
  lat: number
  lng: number
  targetZoom: number
  regionKey: string
}

const LOGICAL_SIZE = 540
const BASE_GLOBE_RADIUS = 232

// Pre-decode Natural Earth 110m world country boundaries once at module load
type AtlasTopology = Parameters<typeof feature>[0]
type AtlasCountriesObject = Parameters<typeof mesh>[1]

const ATLAS_TOPOLOGY = countriesAtlas as unknown as AtlasTopology
const ATLAS_COUNTRIES_OBJ = (
  countriesAtlas as unknown as { objects: { countries: AtlasCountriesObject } }
).objects.countries

const COUNTRIES_FC = feature(
  ATLAS_TOPOLOGY,
  ATLAS_COUNTRIES_OBJ as never
) as unknown as {
  type: 'FeatureCollection'
  features: CountryFeature[]
}

const COUNTRY_BORDERS = mesh(
  ATLAS_TOPOLOGY,
  ATLAS_COUNTRIES_OBJ,
  (a, b) => a !== b
)

const GRATICULE = geoGraticule10()
const SPHERE: GeoPermissibleObjects = { type: 'Sphere' }

// Map Natural Earth country names -> EsportsTalks region keys so clicking any country
// always locates country-exact orgs first and falls back cleanly to its competitive circuit.
const COUNTRY_TO_REGION_KEY: Record<string, string> = {
  India: 'IN',
  Pakistan: 'IN',
  Nepal: 'IN',
  Bangladesh: 'IN',
  'Sri Lanka': 'IN',
  Afghanistan: 'IN',
  Bhutan: 'IN',
  Indonesia: 'SEA',
  Malaysia: 'SEA',
  Philippines: 'SEA',
  Thailand: 'SEA',
  Vietnam: 'SEA',
  Myanmar: 'SEA',
  Cambodia: 'SEA',
  Laos: 'SEA',
  Brunei: 'SEA',
  'Timor-Leste': 'SEA',
  'South Korea': 'EA',
  Japan: 'EA',
  China: 'EA',
  Taiwan: 'EA',
  Mongolia: 'EA',
  'North Korea': 'EA',
  'United States of America': 'NA',
  Canada: 'NA',
  Mexico: 'NA',
  'Dominican Rep.': 'NA',
  'Puerto Rico': 'NA',
  Cuba: 'NA',
  Jamaica: 'NA',
  'Costa Rica': 'NA',
  Panama: 'NA',
  Guatemala: 'NA',
  Honduras: 'NA',
  'El Salvador': 'NA',
  Nicaragua: 'NA',
  Bahamas: 'NA',
  Haiti: 'NA',
  Belize: 'NA',
  Brazil: 'LATAM',
  Argentina: 'LATAM',
  Chile: 'LATAM',
  Colombia: 'LATAM',
  Peru: 'LATAM',
  Venezuela: 'LATAM',
  Uruguay: 'LATAM',
  Ecuador: 'LATAM',
  Bolivia: 'LATAM',
  Paraguay: 'LATAM',
  Guyana: 'LATAM',
  Suriname: 'LATAM',
  'United Kingdom': 'EU',
  Germany: 'EU',
  France: 'EU',
  Spain: 'EU',
  Italy: 'EU',
  Portugal: 'EU',
  Netherlands: 'EU',
  Belgium: 'EU',
  Switzerland: 'EU',
  Austria: 'EU',
  Poland: 'EU',
  Sweden: 'EU',
  Denmark: 'EU',
  Norway: 'EU',
  Finland: 'EU',
  Ireland: 'EU',
  Ukraine: 'EU',
  Russia: 'CIS',
  Turkey: 'EU',
  Greece: 'EU',
  Czechia: 'EU',
  Romania: 'EU',
  Hungary: 'EU',
  Serbia: 'EU',
  Croatia: 'EU',
  Bulgaria: 'EU',
  Belarus: 'CIS',
  Estonia: 'EU',
  Latvia: 'EU',
  Lithuania: 'EU',
  Slovakia: 'EU',
  Slovenia: 'EU',
  'Bosnia and Herz.': 'EU',
  Macedonia: 'EU',
  Albania: 'EU',
  Moldova: 'EU',
  Iceland: 'EU',
  Luxembourg: 'EU',
  Montenegro: 'EU',
  Kosovo: 'EU',
  Cyprus: 'EU',
  'N. Cyprus': 'EU',
  Georgia: 'EU',
  Armenia: 'EU',
  Azerbaijan: 'EU',
  Kazakhstan: 'CIS',
  Uzbekistan: 'EU',
  Kyrgyzstan: 'EU',
  Tajikistan: 'EU',
  Turkmenistan: 'EU',
  'Saudi Arabia': 'MENA',
  'United Arab Emirates': 'MENA',
  Qatar: 'MENA',
  Kuwait: 'MENA',
  Oman: 'MENA',
  Egypt: 'MENA',
  Jordan: 'MENA',
  Iraq: 'MENA',
  Lebanon: 'MENA',
  Syria: 'MENA',
  Yemen: 'MENA',
  Iran: 'MENA',
  Israel: 'MENA',
  Palestine: 'MENA',
  Morocco: 'MENA',
  Tunisia: 'MENA',
  Algeria: 'MENA',
  Libya: 'MENA',
  Australia: 'OCE',
  'New Zealand': 'OCE',
  Fiji: 'OCE',
  'Papua New Guinea': 'OCE',
  'New Caledonia': 'OCE',
}

function computeCountryZoom(country: CountryFeature): number {
  const area = geoArea(country as unknown as GeoPermissibleObjects)
  if (area > 0.3) return 1.48
  if (area > 0.14) return 1.75
  if (area > 0.05) return 2.05
  if (area > 0.015) return 2.35
  return 2.65
}

function scatterRingAroundCenter(
  items: GlobeEntityItem[],
  centerLat: number,
  centerLng: number,
  radiusDeg: number
): GlobePin[] {
  const count = items.length
  if (count === 0) return []
  const cosLat = Math.max(0.42, Math.cos((centerLat * Math.PI) / 180))

  return items.map((item, idx) => {
    if (count === 1 || (idx === 0 && count >= 5)) {
      return {
        ...item,
        lat: Math.max(-75, Math.min(75, centerLat)),
        lng: centerLng,
      }
    }

    const ringItems = count >= 5 ? count - 1 : count
    const ringIndex = count >= 5 ? idx - 1 : idx
    const angle = (ringIndex / ringItems) * Math.PI * 2 - Math.PI / 2
    const latOffset = Math.sin(angle) * radiusDeg * 0.78
    const lngOffset = (Math.cos(angle) * radiusDeg) / cosLat

    return {
      ...item,
      lat: Math.max(-75, Math.min(75, centerLat + latOffset)),
      lng: centerLng + lngOffset,
    }
  })
}

function distributeRegionPins(regions: GlobeRegionBucket[]): GlobePin[] {
  const pins: GlobePin[] = []
  for (const region of regions) {
    const items = region.items.slice(0, 6)
    pins.push(
      ...scatterRingAroundCenter(
        items,
        region.lat,
        region.lng,
        items.length >= 5 ? 11.2 : 8.2
      )
    )
  }
  return pins
}

function EntityLogoAvatar({
  item,
  sizeClass = 'h-9 w-9',
}: {
  item: Pick<GlobeEntityItem, 'name' | 'shortCode' | 'logoUrl'>
  sizeClass?: string
}) {
  const [failed, setFailed] = useState(false)
  const fallbackCode = (item.shortCode || item.name.slice(0, 2))
    .toUpperCase()
    .slice(0, 3)

  if (!item.logoUrl || failed) {
    return (
      <span
        className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-[#8B5CF6]/35 bg-[#120C22] text-[10px] font-bold tracking-tight text-[#C4B5FD]`}
      >
        {fallbackCode}
      </span>
    )
  }

  const pxSize = sizeClass.includes('h-10')
    ? 40
    : sizeClass.includes('h-8')
      ? 32
      : sizeClass.includes('h-7')
        ? 28
        : sizeClass.includes('h-6')
          ? 24
          : 36

  return (
    <img
      src={item.logoUrl}
      alt={item.name}
      width={pxSize}
      height={pxSize}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{ width: pxSize, height: pxSize, objectFit: 'contain' }}
      className={`${sizeClass} shrink-0 rounded-full border border-white/20 bg-zinc-950/90 object-contain p-1`}
    />
  )
}

export function RegionalOrgsGlobe({
  regions,
  allEntities,
  totalOrgs,
  totalTeams,
  embedded = false,
  variant = 'section',
}: RegionalOrgsGlobeProps) {
  const sortedRegions = useMemo(
    () => [...regions].sort((a, b) => b.totalCount - a.totalCount),
    [regions]
  )

  const entityPool = useMemo(() => {
    if (allEntities && allEntities.length > 0) return allEntities
    const flat: GlobeEntityItem[] = []
    const seen = new Set<string>()
    for (const r of sortedRegions) {
      for (const item of r.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          flat.push(item)
        }
      }
    }
    return flat
  }, [allEntities, sortedRegions])

  const defaultRegion = sortedRegions[0] ?? null
  const [activeRegionKey, setActiveRegionKey] = useState<string>('all')
  const [selectedCountry, setSelectedCountry] = useState<SelectedCountryState | null>(
    null
  )
  const [displayZoom, setDisplayZoom] = useState<number>(1)
  const [isAutoRotating, setIsAutoRotating] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null)
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null)
  const [viewportMode, setViewportMode] = useState<'unknown' | 'mobile' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'unknown'
    return window.matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop'
  })

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const sync = () => setViewportMode(mq.matches ? 'mobile' : 'desktop')
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isVisibleRef = useRef(true)
  const isPageVisibleRef = useRef(true)
  const needsRenderRef = useRef(true)
  const pinRefs = useRef<Record<string, HTMLAnchorElement | null>>({})

  const rotationRef = useRef<{ lambda: number; phi: number }>({
    lambda: defaultRegion ? -defaultRegion.lng : -78,
    phi: defaultRegion ? -Math.max(-42, Math.min(42, defaultRegion.lat)) : -20,
  })
  const zoomRef = useRef<{ scale: number }>({ scale: 1 })

  const autoRotateRef = useRef(isAutoRotating)
  autoRotateRef.current = isAutoRotating

  const activeRegionKeyRef = useRef(activeRegionKey)
  activeRegionKeyRef.current = activeRegionKey

  const selectedCountryNameRef = useRef<string | null>(null)
  selectedCountryNameRef.current = selectedCountry?.name ?? null

  const hoveredCountryRef = useRef<string | null>(null)
  hoveredCountryRef.current = hoveredCountry

  const dragStateRef = useRef<{
    active: boolean
    startX: number
    startY: number
    lastX: number
    lastY: number
    movedPx: number
    vx: number
    vy: number
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
    vx: 0,
    vy: 0,
  })

  const spinTweenRef = useRef<gsap.core.Tween | null>(null)
  const zoomTweenRef = useRef<gsap.core.Tween | null>(null)

  // Compute matched DB entities for clicked country (strict exact country match —
  // never dump unrelated EU/regional orgs into countries like Russia or Kazakhstan).
  const countryMatchResult = useMemo(() => {
    if (!selectedCountry) return null
    const countryNameLower = selectedCountry.name.toLowerCase()
    const exactMatches = entityPool.filter(
      (item) => (item.countryName ?? '').toLowerCase() === countryNameLower
    )
    return {
      isExactCountry: exactMatches.length > 0,
      items: exactMatches,
    }
  }, [entityPool, selectedCountry])

  // Active pins displayed directly over the globe:
  // - In Country Zoom mode: show matched org logo pins arranged right over the zoomed country map!
  // - In Overview / Region mode: show regional org logo pins across the continents.
  const globePins = useMemo(() => {
    if (selectedCountry && countryMatchResult) {
      const topItems = countryMatchResult.items.slice(0, 8)
      const scatterDeg = Math.max(3.6, 9.5 / Math.max(1, selectedCountry.targetZoom))
      return scatterRingAroundCenter(
        topItems,
        selectedCountry.lat,
        selectedCountry.lng,
        scatterDeg
      )
    }
    return distributeRegionPins(sortedRegions)
  }, [selectedCountry, countryMatchResult, sortedRegions])

  const globePinsRef = useRef<GlobePin[]>(globePins)
  globePinsRef.current = globePins

  const hubArcs = useMemo<GeoPermissibleObjects[]>(() => {
    if (sortedRegions.length < 2) return []
    const hubs = sortedRegions.slice(0, 6)
    const arcs: GeoPermissibleObjects[] = []
    for (let i = 0; i < hubs.length; i += 1) {
      const a = hubs[i]
      const b = hubs[(i + 1) % hubs.length]
      arcs.push({
        type: 'LineString',
        coordinates: [
          [a.lng, a.lat],
          [b.lng, b.lat],
        ],
      })
    }
    return arcs
  }, [sortedRegions])

  // Cards displayed in the left-side directory card
  const visibleCards = useMemo(() => {
    if (selectedCountry && countryMatchResult) {
      return countryMatchResult.items.slice(0, 6)
    }
    if (activeRegionKey === 'all') {
      const picked: GlobeEntityItem[] = []
      const seen = new Set<string>()
      for (const region of sortedRegions) {
        for (const item of region.items) {
          if (!seen.has(item.id)) {
            seen.add(item.id)
            picked.push(item)
            break
          }
        }
        if (picked.length >= 6) break
      }
      if (picked.length < 6) {
        for (const region of sortedRegions) {
          for (const item of region.items) {
            if (!seen.has(item.id)) {
              seen.add(item.id)
              picked.push(item)
            }
            if (picked.length >= 6) break
          }
          if (picked.length >= 6) break
        }
      }
      return picked
    }
    const target = sortedRegions.find((r) => r.key === activeRegionKey)
    return (target?.items ?? []).slice(0, 6)
  }, [activeRegionKey, countryMatchResult, selectedCountry, sortedRegions])

  const activeRegionBucket = useMemo(
    () => sortedRegions.find((r) => r.key === activeRegionKey) ?? null,
    [activeRegionKey, sortedRegions]
  )

  const animateCamera = useCallback(
    (targetLng: number, targetLat: number, targetScale: number, duration = 1.0) => {
      spinTweenRef.current?.kill()
      zoomTweenRef.current?.kill()

      const targetLambda = -targetLng
      const currentLambda = rotationRef.current.lambda
      let deltaLambda = ((targetLambda - currentLambda + 540) % 360) - 180
      if (deltaLambda < -180) deltaLambda += 360

      const targetPhi = -Math.max(-62, Math.min(62, targetLat))

      spinTweenRef.current = gsap.to(rotationRef.current, {
        lambda: currentLambda + deltaLambda,
        phi: targetPhi,
        duration,
        ease: 'power3.out',
      })

      zoomTweenRef.current = gsap.to(zoomRef.current, {
        scale: targetScale,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          setDisplayZoom(Number(zoomRef.current.scale.toFixed(1)))
        },
        onComplete: () => {
          setDisplayZoom(Number(targetScale.toFixed(1)))
        },
      })
    },
    []
  )

  const selectCountry = useCallback(
    (country: CountryFeature) => {
      const name = country.properties?.name
      if (!name) return

      const [cLng, cLat] = geoCentroid(country as unknown as GeoPermissibleObjects)
      if (!Number.isFinite(cLng) || !Number.isFinite(cLat)) return

      const targetZoom = computeCountryZoom(country)
      const mappedRegionKey = COUNTRY_TO_REGION_KEY[name] ?? 'GLOBAL'

      setIsAutoRotating(false)
      setActiveRegionKey(mappedRegionKey)
      setSelectedCountry({
        name,
        lat: cLat,
        lng: cLng,
        targetZoom,
        regionKey: mappedRegionKey,
      })

      animateCamera(cLng, cLat, targetZoom, 0.95)
    },
    [animateCamera]
  )

  const focusRegion = useCallback(
    (regionKey: string) => {
      setSelectedCountry(null)
      setActiveRegionKey(regionKey)
      if (regionKey === 'all') {
        setIsAutoRotating(true)
        zoomTweenRef.current?.kill()
        zoomTweenRef.current = gsap.to(zoomRef.current, {
          scale: 1,
          duration: 0.85,
          ease: 'power2.out',
          onUpdate: () => setDisplayZoom(Number(zoomRef.current.scale.toFixed(1))),
        })
        return
      }
      const target = sortedRegions.find((r) => r.key === regionKey)
      if (!target) return

      setIsAutoRotating(false)
      animateCamera(target.lng, target.lat, 1.18, 1.0)
    },
    [animateCamera, sortedRegions]
  )

  const adjustZoom = useCallback((delta: number) => {
    zoomTweenRef.current?.kill()
    const next = Math.max(1.0, Math.min(3.2, zoomRef.current.scale + delta))
    zoomTweenRef.current = gsap.to(zoomRef.current, {
      scale: next,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => setDisplayZoom(Number(zoomRef.current.scale.toFixed(1))),
    })
  }, [])

  const resetGlobe = useCallback(() => {
    setSelectedCountry(null)
    setActiveRegionKey('all')
    setIsAutoRotating(true)
    const targetLng = defaultRegion ? defaultRegion.lng : 78
    const targetLat = defaultRegion ? Math.max(-42, Math.min(42, defaultRegion.lat)) : 20
    animateCamera(targetLng, targetLat, 1.0, 0.9)
  }, [animateCamera, defaultRegion])

  // Continuous d3-geo orthographic rendering + zoom + projected pins (desktop only!)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75)
    canvas.width = LOGICAL_SIZE * dpr
    canvas.height = LOGICAL_SIZE * dpr

    const projection = geoOrthographic()
      .scale(BASE_GLOBE_RADIUS)
      .translate([LOGICAL_SIZE / 2, LOGICAL_SIZE / 2])
      .clipAngle(90)
      .precision(isMobile ? 1.2 : 0.45)

    const path = geoPath(projection, ctx)

    let rafId = 0
    let lastLambda = Number.NaN
    let lastPhi = Number.NaN
    let lastZoom = Number.NaN

    // Pause globe rendering completely when scrolled off-screen or tab is hidden
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = Boolean(entry?.isIntersecting)
        if (isVisibleRef.current) needsRenderRef.current = true
      },
      { rootMargin: '120px 0px' }
    )
    io.observe(canvas)

    const onVisibilityChange = () => {
      isPageVisibleRef.current = !document.hidden
      if (isPageVisibleRef.current) needsRenderRef.current = true
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    const renderFrame = () => {
      rafId = window.requestAnimationFrame(renderFrame)
      if (!isVisibleRef.current || !isPageVisibleRef.current) return

      const drag = dragStateRef.current

      if (!drag.active) {
        if (Math.abs(drag.vx) > 0.01 || Math.abs(drag.vy) > 0.01) {
          rotationRef.current.lambda += drag.vx
          rotationRef.current.phi = Math.max(
            -68,
            Math.min(68, rotationRef.current.phi + drag.vy)
          )
          drag.vx *= 0.92
          drag.vy *= 0.92
        } else if (autoRotateRef.current) {
          rotationRef.current.lambda -= 0.14
        }
      }

      const { lambda, phi } = rotationRef.current
      const activeScale = BASE_GLOBE_RADIUS * zoomRef.current.scale

      // Skip redrawing identical idle frames (huge Android battery & scroll win)
      if (
        !needsRenderRef.current &&
        Math.abs(lambda - lastLambda) < 0.001 &&
        Math.abs(phi - lastPhi) < 0.001 &&
        Math.abs(activeScale - lastZoom) < 0.01
      ) {
        return
      }
      needsRenderRef.current = false
      lastLambda = lambda
      lastPhi = phi
      lastZoom = activeScale

      projection.scale(activeScale).rotate([lambda, phi, 0])

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE)

      const center = LOGICAL_SIZE / 2

      // Deep plum-obsidian ocean sphere fill
      const oceanGrad = ctx.createRadialGradient(
        center - activeScale * 0.34,
        center - activeScale * 0.32,
        activeScale * 0.12,
        center,
        center,
        activeScale
      )
      oceanGrad.addColorStop(0, '#22173B')
      oceanGrad.addColorStop(0.65, '#120C22')
      oceanGrad.addColorStop(1, '#080611')

      ctx.beginPath()
      path(SPHERE)
      ctx.fillStyle = oceanGrad
      ctx.fill()

      // Subtle latitude / longitude graticule lines
      ctx.beginPath()
      path(GRATICULE)
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.08)'
      ctx.lineWidth = 0.65
      ctx.stroke()

      // Render every country polygon cleanly in rich dark violet
      const activeHoverCountry = hoveredCountryRef.current
      const activeSelectedCountry = selectedCountryNameRef.current

      for (const country of COUNTRIES_FC.features) {
        const cName = country.properties?.name
        const isSelected = Boolean(activeSelectedCountry) && cName === activeSelectedCountry
        const isHovered = Boolean(activeHoverCountry) && cName === activeHoverCountry
        ctx.beginPath()
        path(country as unknown as GeoPermissibleObjects)
        if (isSelected) {
          ctx.fillStyle = 'rgba(139, 92, 246, 0.48)'
        } else if (isHovered) {
          ctx.fillStyle = 'rgba(167, 139, 250, 0.3)'
        } else {
          ctx.fillStyle = activeSelectedCountry ? '#1D1533' : '#261B44'
        }
        ctx.fill()
      }

      // Draw crisp coastlines + inter-country borders
      ctx.beginPath()
      path(COUNTRIES_FC as unknown as GeoPermissibleObjects)
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.24)'
      ctx.lineWidth = 0.65
      ctx.stroke()

      ctx.beginPath()
      path(COUNTRY_BORDERS as unknown as GeoPermissibleObjects)
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.3)'
      ctx.lineWidth = 0.7
      ctx.stroke()

      // Emphasize hovered country outline
      if (activeHoverCountry && activeHoverCountry !== activeSelectedCountry) {
        const matchedHover = COUNTRIES_FC.features.find(
          (f) => f.properties?.name === activeHoverCountry
        )
        if (matchedHover) {
          ctx.beginPath()
          path(matchedHover as unknown as GeoPermissibleObjects)
          ctx.strokeStyle = 'rgba(196, 181, 253, 0.85)'
          ctx.lineWidth = 1.25
          ctx.stroke()
        }
      }

      // Emphasize clicked / zoomed selected country outline
      if (activeSelectedCountry) {
        const matchedSelected = COUNTRIES_FC.features.find(
          (f) => f.properties?.name === activeSelectedCountry
        )
        if (matchedSelected) {
          ctx.beginPath()
          path(matchedSelected as unknown as GeoPermissibleObjects)
          ctx.strokeStyle = 'rgba(221, 214, 254, 1)'
          ctx.lineWidth = 2.0
          ctx.stroke()
        }
      }

      // Draw geodesic arcs only when not zoomed into a single country
      if (!activeSelectedCountry) {
        ctx.save()
        ctx.setLineDash([4, 5])
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.42)'
        ctx.lineWidth = 1.15
        for (const arc of hubArcs) {
          ctx.beginPath()
          path(arc)
          ctx.stroke()
        }
        ctx.restore()
      }

      // Sphere horizon rim highlight
      ctx.beginPath()
      path(SPHERE)
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.48)'
      ctx.lineWidth = 1.4
      ctx.stroke()

      ctx.restore()

      // Project DB Org & Team logo pins live on the zoomed/rotated map
      const viewCenterCoords: [number, number] = [-lambda, -phi]
      const currentFilter = activeRegionKeyRef.current
      const currentPins = globePinsRef.current
      const inCountryMode = Boolean(activeSelectedCountry)

      for (const pin of currentPins) {
        const el = pinRefs.current[pin.id]
        if (!el) continue

        const projected = projection([pin.lng, pin.lat])
        const distRad = geoDistance([pin.lng, pin.lat], viewCenterCoords)
        const inViewportBounds =
          Boolean(projected) &&
          Math.hypot(projected![0] - center, projected![1] - center) <= center - 24

        const isFront =
          inViewportBounds && distRad < Math.PI / 2 - 0.14

        if (!isFront || !projected) {
          el.style.opacity = '0'
          el.style.pointerEvents = 'none'
          el.style.transform = 'translate3d(-9999px, -9999px, 0) scale(0.6)'
          continue
        }

        const isRegionMatch =
          inCountryMode || currentFilter === 'all' || pin.regionKey === currentFilter

        const limbFactor = Math.max(0, Math.min(1, (Math.PI / 2 - distRad) / 0.52))
        const targetOpacity = isRegionMatch ? (inCountryMode ? 1 : 0.25 + 0.75 * limbFactor) : 0.16
        const targetScale = inCountryMode
          ? 1.08
          : isRegionMatch
          ? 0.8 + 0.24 * limbFactor
          : 0.72

        const pctX = (projected[0] / LOGICAL_SIZE) * 100
        const pctY = (projected[1] / LOGICAL_SIZE) * 100

        el.style.left = `${pctX}%`
        el.style.top = `${pctY}%`
        el.style.opacity = targetOpacity.toFixed(3)
        el.style.pointerEvents = limbFactor > 0.12 && isRegionMatch ? 'auto' : 'none'
        el.style.zIndex = isRegionMatch ? String(Math.round(10 + limbFactor * 20)) : '5'
        el.style.transform = `translate3d(-50%, -50%, 0) scale(${targetScale.toFixed(3)})`
      }
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => {
      window.cancelAnimationFrame(rafId)
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      spinTweenRef.current?.kill()
      zoomTweenRef.current?.kill()
    }
  }, [hubArcs, viewportMode])

  // Helper to resolve Natural Earth country under pointer coordinate using current zoom scale
  const hitTestCountry = useCallback((clientX: number, clientY: number): CountryFeature | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_SIZE
    const y = ((clientY - rect.top) / rect.height) * LOGICAL_SIZE
    const activeScale = BASE_GLOBE_RADIUS * zoomRef.current.scale
    const distFromCenter = Math.hypot(x - LOGICAL_SIZE / 2, y - LOGICAL_SIZE / 2)

    if (distFromCenter > activeScale) return null

    const projection = geoOrthographic()
      .scale(activeScale)
      .translate([LOGICAL_SIZE / 2, LOGICAL_SIZE / 2])
      .clipAngle(90)
      .rotate([rotationRef.current.lambda, rotationRef.current.phi, 0])

    const coords = projection.invert?.([x, y])
    if (!coords || Number.isNaN(coords[0]) || Number.isNaN(coords[1])) return null

    for (const c of COUNTRIES_FC.features) {
      if (geoContains(c as unknown as GeoPermissibleObjects, coords)) {
        return c
      }
    }
    return null
  }, [])

  const touchAxisRef = useRef<'none' | 'x' | 'y'>('none')

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    spinTweenRef.current?.kill()
    touchAxisRef.current = e.pointerType === 'touch' ? 'none' : 'x'
    if (e.pointerType !== 'touch') {
      setIsDragging(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
      vx: 0,
      vy: 0,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current
    if (drag.active) {
      // On touch devices, let vertical swipes scroll the page naturally!
      if (e.pointerType === 'touch' && touchAxisRef.current === 'none') {
        const totalDx = Math.abs(e.clientX - drag.startX)
        const totalDy = Math.abs(e.clientY - drag.startY)
        if (totalDx < 6 && totalDy < 6) return
        if (totalDy > totalDx) {
          // Vertical scroll intent -> release immediately so page scrolls smoothly
          touchAxisRef.current = 'y'
          drag.active = false
          setIsDragging(false)
          return
        }
        // Horizontal drag intent -> engage globe spin
        touchAxisRef.current = 'x'
        setIsDragging(true)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // ignore if capture unavailable
        }
      }
      if (touchAxisRef.current === 'y') return

      const dx = e.clientX - drag.lastX
      const dy = e.clientY - drag.lastY
      drag.movedPx += Math.hypot(dx, dy)
      drag.lastX = e.clientX
      drag.lastY = e.clientY

      // Scale sensitivity down smoothly when zoomed in for precise panning
      const sensitivity = 0.28 / Math.max(1, zoomRef.current.scale * 0.72)
      if (drag.movedPx > 4 && variant !== 'hero') {
        setIsAutoRotating(false)
      }
      rotationRef.current.lambda += dx * sensitivity
      rotationRef.current.phi = Math.max(
        -68,
        Math.min(68, rotationRef.current.phi - dy * sensitivity)
      )
      drag.vx = dx * sensitivity * 0.6
      drag.vy = -dy * sensitivity * 0.6
      needsRenderRef.current = true
      return
    }

    if (e.pointerType === 'touch') return
    const hit = hitTestCountry(e.clientX, e.clientY)
    const foundName = hit?.properties?.name ?? null
    if (foundName !== hoveredCountry) {
      setHoveredCountry(foundName)
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current
    const wasClick = drag.active && drag.movedPx <= 6 && touchAxisRef.current !== 'y'
    drag.active = false
    touchAxisRef.current = 'none'
    setIsDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (wasClick) {
      const clickedCountry = hitTestCountry(e.clientX, e.clientY)
      if (clickedCountry) {
        if (selectedCountry?.name === clickedCountry.properties?.name) {
          resetGlobe()
        } else {
          selectCountry(clickedCountry)
        }
        needsRenderRef.current = true
      } else if (selectedCountry) {
        resetGlobe()
        needsRenderRef.current = true
      }
    }
  }

  if (sortedRegions.length === 0) {
    return null
  }

  // On mobile phones (< 768px), render MobileWorldMap immediately.
  // On desktop & initial SSR render, mount the real globe canvas right away so there's zero delayed flash!
  if (viewportMode === 'mobile') {
    return (
      <MobileWorldMap
        regions={sortedRegions}
        allEntities={entityPool}
        totalOrgs={totalOrgs}
        totalTeams={totalTeams}
      />
    )
  }

  const renderGlobeStage = (maxWidthClass: string) => (
    <div className={`relative aspect-square w-full ${maxWidthClass} select-none overflow-hidden rounded-full`}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (!dragStateRef.current.active) setHoveredCountry(null)
        }}
        className={`h-full w-full touch-pan-y ${
          isDragging
            ? 'cursor-grabbing'
            : hoveredCountry
            ? 'cursor-pointer'
            : 'cursor-grab'
        }`}
      />

      {/* Hardware-projected Org & Team logo medallions */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {globePins.map((pin) => {
          const isHovered = hoveredPinId === pin.id
          const isCountryFocused = Boolean(selectedCountry)
          return (
            <Link
              key={`${selectedCountry?.name ?? 'world'}-${pin.id}`}
              ref={(el) => {
                pinRefs.current[pin.id] = el
              }}
              href={pin.href}
              onMouseEnter={() => setHoveredPinId(pin.id)}
              onMouseLeave={() => setHoveredPinId(null)}
              onClick={(e) => {
                if (dragStateRef.current.movedPx > 6) {
                  e.preventDefault()
                }
              }}
              style={{
                position: 'absolute',
                opacity: 0,
                transition: 'opacity 140ms linear',
              }}
              className="group pointer-events-auto"
            >
              <div className="relative flex flex-col items-center">
                <div
                  className={`rounded-full border bg-[#0B0814]/95 p-0.5 shadow-lg transition-transform duration-150 ${
                    isHovered
                      ? 'scale-125 border-[#C4B5FD] ring-2 ring-[#8B5CF6]/55'
                      : isCountryFocused
                      ? 'border-[#A78BFA]/85 ring-2 ring-[#8B5CF6]/30 group-hover:scale-115 group-hover:border-[#DDD6FE]'
                      : 'border-white/30 group-hover:scale-115 group-hover:border-[#A78BFA]'
                  }`}
                >
                  <EntityLogoAvatar
                    item={pin}
                    sizeClass={
                      isCountryFocused
                        ? 'h-9 w-9 sm:h-10 sm:w-10'
                        : variant === 'hero'
                        ? 'h-7 w-7 sm:h-8 sm:w-8'
                        : 'h-8 w-8 sm:h-9 sm:w-9'
                    }
                  />
                </div>

                {isCountryFocused && !isHovered && (
                  <span className="mt-1 rounded-full border border-white/15 bg-[#0B0C11]/90 px-1.5 py-0.5 text-[9px] font-semibold tracking-tight text-white shadow">
                    {pin.shortCode}
                  </span>
                )}

                {isHovered && (
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#8B5CF6]/50 bg-[#0B0814]/95 px-2.5 py-1.5 text-left shadow-xl sm:backdrop-blur-md">
                    <p className="text-[11px] font-semibold text-white">
                      {pin.name}
                    </p>
                    <p className="text-[10px] text-[#C4B5FD]">
                      {pin.countryName || pin.regionLabel} · {pin.kind.toUpperCase()}
                    </p>
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )

  if (variant === 'hero') {
    return (
      <div className="relative flex flex-col items-center text-white">
        {/* Render mobile map strictly on <768px via CSS while desktop globe renders on Frame 1 */}
        <div className="block w-full md:hidden">
          <MobileWorldMap
            regions={sortedRegions}
            allEntities={entityPool}
            totalOrgs={totalOrgs}
            totalTeams={totalTeams}
          />
        </div>
        <div className="relative hidden w-full items-center justify-center md:flex">
          {renderGlobeStage('max-w-[340px] sm:max-w-[400px]')}
        </div>

        {/* Shown only when a user clicks a country on the globe */}
        {selectedCountry && (
          <div className="relative z-20 mt-2.5 flex w-full max-w-[460px] flex-col gap-1.5 rounded-xl border border-[#8B5CF6]/35 bg-[#0D0A16]/90 p-2.5 sm:backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                <MapPin className="h-3.5 w-3.5 text-[#C4B5FD]" />
                <span>{selectedCountry.name}</span>
                <span className="rounded-full bg-[#8B5CF6]/20 px-1.5 py-0.5 font-mono text-[9px] text-[#DDD6FE]">
                  {countryMatchResult?.items.length ?? 0} tracked
                </span>
              </div>
              <button
                type="button"
                onClick={resetGlobe}
                className="shrink-0 rounded-full border border-[#8B5CF6]/45 bg-[#8B5CF6]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#DDD6FE] transition hover:bg-[#8B5CF6] hover:text-white"
              >
                Reset
              </button>
            </div>
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto [scrollbar-width:none]">
              {visibleCards.length > 0 ? (
                visibleCards.slice(0, 5).map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="group flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 transition hover:border-[#C4B5FD]"
                  >
                    <EntityLogoAvatar item={item} sizeClass="h-5 w-5" />
                    <span className="max-w-[96px] truncate text-[10px] font-semibold text-white group-hover:text-[#C4B5FD]">
                      {item.name}
                    </span>
                  </Link>
                ))
              ) : (
                <span className="text-[11px] text-zinc-400">
                  No tracked orgs in {selectedCountry.name} yet.
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <section
      className={
        embedded
          ? 'w-full'
          : 'mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16'
      }
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0C11] text-white shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
        {/* Subtle square telemetry grid + warm amber-gold top spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-12 h-80 w-80 rounded-full bg-amber-400/12 blur-[110px]"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-10 lg:p-12">
          {/* Left Column: Country/Region Spotlight & Org Logo Grid */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-amber-300 uppercase">
              <Globe2 className="h-3.5 w-3.5" />
              <span>Click Any Country Map to Zoom</span>
            </div>

            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {selectedCountry ? selectedCountry.name : 'Worldwide Orgs & Squads'}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
                {selectedCountry ? (
                  countryMatchResult?.isExactCountry ? (
                    <>
                      Showing{' '}
                      <span className="font-semibold text-white">
                        {countryMatchResult.items.length}
                      </span>{' '}
                      verified esports organization{countryMatchResult.items.length === 1 ? '' : 's'} &amp;
                      squad{countryMatchResult.items.length === 1 ? '' : 's'} anchored in{' '}
                      <span className="font-semibold text-amber-300">
                        {selectedCountry.name}
                      </span>
                      .
                    </>
                  ) : countryMatchResult && countryMatchResult.items.length > 0 ? (
                    <>
                      Zoomed into{' '}
                      <span className="font-semibold text-amber-300">
                        {selectedCountry.name}
                      </span>
                      . Displaying{' '}
                      <span className="font-semibold text-white">
                        {countryMatchResult.items.length}
                      </span>{' '}
                      regional circuit organizations covering this territory.
                    </>
                  ) : (
                    <>
                      No organizations currently tracked in{' '}
                      <span className="font-semibold text-amber-300">
                        {selectedCountry.name}
                      </span>{' '}
                      yet. Click another country or reset the globe.
                    </>
                  )
                ) : (
                  <>
                    Click any country on the 3D map to zoom right in and inspect{' '}
                    <span className="font-semibold text-white">
                      {totalOrgs.toLocaleString()}
                    </span>{' '}
                    organizations and{' '}
                    <span className="font-semibold text-white">
                      {totalTeams.toLocaleString()}
                    </span>{' '}
                    competitive squads live across verified territories.
                  </>
                )}
              </p>
            </div>

            {/* Interactive Region Selector Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => focusRegion('all')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                  activeRegionKey === 'all' && !selectedCountry
                    ? 'border-amber-400 bg-amber-400 text-black shadow-[0_0_20px_rgba(250,204,21,0.3)]'
                    : 'border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span>All Regions</span>
              </button>

              {sortedRegions.map((region) => {
                const isActive =
                  !selectedCountry && activeRegionKey === region.key
                return (
                  <button
                    key={region.key}
                    type="button"
                    onClick={() => focusRegion(region.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? 'border-amber-400 bg-amber-400 text-black shadow-[0_0_20px_rgba(250,204,21,0.3)]'
                        : 'border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <span>{region.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        isActive ? 'bg-black/15 text-black' : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {region.totalCount}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Active Country / Region Organization Logo Showcase */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    {selectedCountry
                      ? `${selectedCountry.name} · ${
                          countryMatchResult?.isExactCountry
                            ? 'Country Orgs'
                            : 'Regional Circuit'
                        }`
                      : activeRegionBucket
                      ? `${activeRegionBucket.label} (${activeRegionBucket.totalCount} tracked)`
                      : 'Featured Global Logos'}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {selectedCountry && (
                    <button
                      type="button"
                      onClick={resetGlobe}
                      className="text-xs font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                      Zoom Out
                    </button>
                  )}
                  <Link
                    href="/orgs"
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 transition-colors hover:text-amber-200"
                  >
                    <span>Directory</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {visibleCards.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {visibleCards.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#12141D] p-2.5 transition-all hover:border-amber-400/50 hover:bg-[#171A26]"
                    >
                      <EntityLogoAvatar item={item} sizeClass="h-11 w-11" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-white group-hover:text-amber-300">
                            {item.name}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-zinc-400">
                          <span className="uppercase">{item.kind}</span>
                          <span>·</span>
                          <span className="truncate">
                            {item.countryName || item.metricLabel || item.regionLabel}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/15 bg-[#12141D]/60 p-5 text-center text-xs text-zinc-400">
                  No tracked organizations for this territory yet. Click another country on the
                  globe or browse the{' '}
                  <Link href="/orgs" className="text-amber-300 underline">
                    full directory
                  </Link>
                  .
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Natural Earth Country Globe */}
          <div className="relative flex flex-col items-center justify-center lg:col-span-7">
            {/* Top HUD bar over the globe */}
            <div className="z-20 mb-2 flex w-full max-w-[540px] flex-wrap items-center justify-between gap-2 px-2">
              <div className="inline-flex min-h-[30px] items-center gap-2 rounded-full border border-white/12 bg-black/60 px-3 py-1 text-xs text-zinc-300 sm:backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span>
                  {hoveredCountry
                    ? `${hoveredCountry} · Click to inspect`
                    : selectedCountry
                    ? `${selectedCountry.name} · ${displayZoom.toFixed(1)}x zoom`
                    : activeRegionBucket
                    ? activeRegionBucket.label
                    : 'Click any country · Drag to spin'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {displayZoom > 1.05 && (
                  <span className="inline-flex h-8 items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 text-[11px] font-semibold text-amber-300">
                    <ZoomIn className="h-3 w-3" />
                    <span>{displayZoom.toFixed(1)}x</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => adjustZoom(0.45)}
                  title="Zoom in"
                  aria-label="Zoom in"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 sm:backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.45)}
                  title="Zoom out"
                  aria-label="Zoom out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 sm:backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-amber-300"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAutoRotating((prev) => !prev)}
                  title={isAutoRotating ? 'Pause rotation' : 'Resume rotation'}
                  aria-label={isAutoRotating ? 'Pause rotation' : 'Resume rotation'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 sm:backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-amber-300"
                >
                  {isAutoRotating ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetGlobe}
                  title="Reset view"
                  aria-label="Reset view"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 sm:backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {renderGlobeStage('max-w-[540px]')}
          </div>
        </div>
      </div>
    </section>
  )
}
