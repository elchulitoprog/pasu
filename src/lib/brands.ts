/** Bundled merchant marks — extend by adding SVG under public/brands/ and an entry here. */

export type BrandId = 'latam' | 'costco' | 'lacomer'

export type BrandEntry = {
  id: BrandId
  logoUrl: string
  /** Merchant strings that map to this brand (case-insensitive substring). */
  match: string[]
}

/** Resolve static assets under `public/` for the current Vite base (e.g. `/pasu/` on GitHub Pages). */
export function publicAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  const path = relativePath.replace(/^\//, '')
  return `${normalizedBase}${path}`
}

/** Rewrite legacy absolute `/brands/...` URLs saved before GitHub Pages base support. */
export function normalizeLogoUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  if (url.startsWith('/')) return publicAssetUrl(url.slice(1))
  return url
}

const REGISTRY: BrandEntry[] = [
  {
    id: 'latam',
    logoUrl: publicAssetUrl('brands/latam.svg'),
    match: ['latam pass', 'latam'],
  },
  {
    id: 'costco',
    logoUrl: publicAssetUrl('brands/costco.svg'),
    match: ['costco'],
  },
  {
    id: 'lacomer',
    logoUrl: publicAssetUrl('brands/lacomer.svg'),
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
  const id = card.brandId ?? inferBrandId(card.merchant, card.nickname)
  const fromBrand = logoUrlForBrandId(id)
  if (fromBrand) return fromBrand
  return normalizeLogoUrl(card.logoUrl)
}