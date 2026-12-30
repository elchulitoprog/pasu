/** Bundled merchant marks — extend by adding SVG under public/brands/ and an entry here. */

export type BrandId = 'latam' | 'costco' | 'lacomer'

export type BrandEntry = {
  id: BrandId
  logoUrl: string
  /** Merchant strings that map to this brand (case-insensitive substring). */
  match: string[]
}

const REGISTRY: BrandEntry[] = [
  {
    id: 'latam',
    logoUrl: '/brands/latam.svg',
    match: ['latam pass', 'latam'],
  },
  {
    id: 'costco',
    logoUrl: '/brands/costco.svg',
    match: ['costco'],
  },
  {
    id: 'lacomer',
    logoUrl: '/brands/lacomer.svg',
    match: ['la comer', 'lacomer', 'monedero naranja'],
  },
]

export function logoUrlForBrandId(brandId: BrandId | string | undefined): string | undefined {
  if (!brandId) return undefined
  return REGISTRY.find((b) => b.id === brandId)?.logoUrl
}

export function inferBrandId(merchant: string | undefined, nickname?: string): BrandId | undefined {
  const blob = `${merchant ?? ''} ${nickname ?? ''}`.toLowerCase()
  if (!blob.trim()) return undefined
  for (const entry of REGISTRY) {
    if (entry.match.some((m) => blob.includes(m))) return entry.id
  }
  return undefined
}

export function resolveCardLogo(card: {
  brandId?: string
  merchant?: string
  nickname?: string
  logoUrl?: string
}): string | undefined {
  if (card.logoUrl) return card.logoUrl
  const id = card.brandId ?? inferBrandId(card.merchant, card.nickname)
  return logoUrlForBrandId(id)
}