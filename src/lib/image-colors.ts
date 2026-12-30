import type { MerchantHint } from './scan-parse'

export type CardColors = {
  primary: string
  secondary: string
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`
}

function isNeutral(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max > 245 && min > 200) return true
  if (max < 35) return true
  if (max - min < 18) return true
  return false
}

/** Sample saturated colors from the card region for gradient accents. */
export function extractCardColorsFromImageData(data: ImageData): CardColors | null {
  const { data: px, width, height } = data
  const buckets = new Map<string, { r: number; g: number; b: number; n: number; sat: number }>()

  const step = Math.max(2, Math.floor(Math.sqrt((width * height) / 4000)))
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4
      const r = px[i]!
      const g = px[i + 1]!
      const b = px[i + 2]!
      if (isNeutral(r, g, b)) continue
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const sat = max === 0 ? 0 : (max - min) / max
      if (sat < 0.12) continue
      const key = `${Math.round(r / 32)}-${Math.round(g / 32)}-${Math.round(b / 32)}`
      const prev = buckets.get(key)
      if (prev) {
        prev.r += r
        prev.g += g
        prev.b += b
        prev.n += 1
        prev.sat += sat
      } else {
        buckets.set(key, { r, g, b, n: 1, sat })
      }
    }
  }

  const ranked = [...buckets.values()]
    .map((b) => ({
      r: b.r / b.n,
      g: b.g / b.n,
      b: b.b / b.n,
      weight: b.n * (b.sat / b.n),
    }))
    .sort((a, b) => b.weight - a.weight)

  if (ranked.length < 1) return null
  const primary = ranked[0]!
  const secondary =
    ranked.find((c) => {
      const dr = Math.abs(c.r - primary.r)
      const dg = Math.abs(c.g - primary.g)
      const db = Math.abs(c.b - primary.b)
      return dr + dg + db > 80
    }) ?? ranked[1] ?? primary

  return {
    primary: rgbToHex(primary.r, primary.g, primary.b),
    secondary: rgbToHex(secondary.r, secondary.g, secondary.b),
  }
}

export function extractCardColorsFromCanvas(
  canvas: HTMLCanvasElement,
): CardColors | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  try {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return extractCardColorsFromImageData(imageData)
  } catch {
    return null
  }
}

export function resolveCardColor(
  fromImage: CardColors | null,
  merchant?: MerchantHint,
): string {
  if (fromImage?.primary) return fromImage.primary
  if (merchant?.color) return merchant.color
  return '#212121'
}