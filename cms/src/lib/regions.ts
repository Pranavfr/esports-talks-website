export interface RegionOption {
  code: string
  label: string
}

export const ESPORTS_REGIONS: RegionOption[] = [
  { code: 'IN', label: 'India (IN)' },
  { code: 'SA', label: 'South Asia (SA)' },
  { code: 'SEA', label: 'Southeast Asia (SEA)' },
  { code: 'APAC', label: 'Asia-Pacific (APAC)' },
  { code: 'EMEA', label: 'EMEA (Europe & MENA)' },
  { code: 'EU', label: 'Europe (EU)' },
  { code: 'NA', label: 'North America (NA)' },
  { code: 'LATAM', label: 'Latin America (LATAM)' },
  { code: 'BR', label: 'Brazil (BR)' },
  { code: 'KR', label: 'South Korea (KR)' },
  { code: 'JP', label: 'Japan (JP)' },
  { code: 'CN', label: 'China (CN)' },
  { code: 'MEA', label: 'Middle East & Africa (MEA)' },
  { code: 'GLOBAL', label: 'Global / Multi-Region' },
]

export function formatRegionLabel(code: string | null | undefined): string {
  const clean = (code || 'IN').trim().toUpperCase()
  const match = ESPORTS_REGIONS.find((r) => r.code === clean)
  return match ? match.label : clean
}
