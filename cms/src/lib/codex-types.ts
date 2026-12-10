import {
  Box,
  Car,
  Cpu,
  Crosshair,
  Flame,
  Heart,
  Map as MapIcon,
  Shield,
  Sparkles,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type {
  CodexExtraSpec,
  CodexFieldDef,
  CodexIconKey,
  CodexRequirementItem,
  CodexVariantRow,
  GalleryImageItem,
} from '@esportstalks/backend'

export interface CodexGameItem {
  id: string
  slug: string
  name: string
  shortName: string
  engineType: string
  accentColor: string
  logoUrl?: string | null
  entryCount: number
  categoryCount: number
}

export interface CodexCategoryItem {
  id: string
  gameId: string
  slug: string
  name: string
  singularName: string
  description: string | null
  iconKey: string
  accentColor: string
  subCategories: string[]
  attributeSchema: CodexFieldDef[]
  variantColumns: string[]
  sortOrder: number
  isActive: boolean
  entryCount?: number
}

export interface CodexEntryItem {
  id: string
  gameId: string
  categoryId: string
  slug: string
  name: string
  subCategory: string | null
  rarityOrTier: string | null
  patchVersion: string | null
  summary: string | null
  descriptionMarkdown: string | null
  imageUrl: string | null
  galleryUrls?: GalleryImageItem[]
  tags: string[]
  attributes: Record<string, unknown>
  requirements: CodexRequirementItem[]
  variants: CodexVariantRow[]
  extraSpecs: CodexExtraSpec[]
  sourceUrl: string | null
  sortOrder: number
  isActive: boolean
  isVerified: boolean
  createdByEmail?: string | null
  updatedByEmail?: string | null
}

export const CODEX_ICON_COMPONENTS: Record<CodexIconKey, LucideIcon> = {
  crosshair: Crosshair,
  car: Car,
  flame: Flame,
  wrench: Wrench,
  shield: Shield,
  heart: Heart,
  map: MapIcon,
  users: Users,
  sparkles: Sparkles,
  cpu: Cpu,
  box: Box,
}

export const CODEX_ICON_LABELS: { key: CodexIconKey; label: string }[] = [
  { key: 'crosshair', label: 'Weapons / Aim' },
  { key: 'car', label: 'Vehicles' },
  { key: 'flame', label: 'Throwables / Fire' },
  { key: 'wrench', label: 'Attachments / Mods' },
  { key: 'shield', label: 'Armor / Defense' },
  { key: 'heart', label: 'Healing / Meds' },
  { key: 'map', label: 'Maps / Zones' },
  { key: 'users', label: 'Agents / Heroes' },
  { key: 'sparkles', label: 'Items / Gear' },
  { key: 'cpu', label: 'Perks / Tech' },
  { key: 'box', label: 'General Material' },
]

export function getCodexIconComponent(iconKey?: string | null): LucideIcon {
  if (iconKey && iconKey in CODEX_ICON_COMPONENTS) {
    return CODEX_ICON_COMPONENTS[iconKey as CodexIconKey]
  }
  return Box
}

export function formatCodexAttrValue(
  value: unknown,
  field?: CodexFieldDef
): string {
  if (value === undefined || value === null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) {
    const clean = value.map((v) => String(v).trim()).filter(Boolean)
    return clean.length > 0 ? clean.join(', ') : '—'
  }
  const str = String(value).trim()
  if (!str) return '—'
  if (field?.unit && !str.toLowerCase().includes(field.unit.toLowerCase())) {
    return `${str} ${field.unit}`
  }
  return str
}
