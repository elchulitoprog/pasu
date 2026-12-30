import type { CSSProperties } from 'react'
import { regionBounds } from './imageRegion'
import type { CardTheme, WalletCard } from '../types'

const SAMPLE_MAX_SIDE = 360
const STRIDE = 3
const QUANT = 24

function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) => n.toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim())
  if (!m) return null
  return { r: parseInt(m[1]!, 16), g: parseInt(m[2]!, 16), b: parseInt(m[3]!, 16) }
}

function relativeLuminance(r: number, g: number, b: number): number {
  const f = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function contrastTextOn(hex: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return '#1a1614'
  const L = relativeLuminance(rgb.r, rgb.g, rgb.b)
  return L > 0.45 ? '#1a1614' : '#faf8f4'
}

function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max === 0) return 0
  return (max - min) / max
}

function isNearWhite(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max > 224 && min > 198) return true
  const avg = (r + g + b) / 3
  return avg > 212 && max - min < 38
}

function isNearBlack(r: number, g: number, b: number): boolean {
  return r < 36 && g < 36 && b < 36
}

function isDullGray(r: number, g: number, b: number): boolean {
  const spread = Math.max(r, g, b) - Math.min(r, g, b)
  const avg = (r + g + b) / 3
  if (spread < 22 && avg > 165) return true
  return saturation(r, g, b) < 0.1 && avg > 140
}

function colorDistance(a: string, b: string): number {
  const ra = hexToRgb(a)
  const rb = hexToRgb(b)
  if (!ra || !rb) return 999
  const dr = ra.r - rb.r
  const dg = ra.g - rb.g
  const db = ra.b - rb.b
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

function quantize(v: number): number {
  const q = Math.round(v / QUANT) * QUANT
  return Math.min(255, Math.max(0, q))
}

export function themeFromColor(color: string, secondary?: string): CardTheme {
  return {
    primary: color,
    secondary: secondary ?? adjustSecondary(color),
    text: contrastTextOn(color),
  }
}

function adjustSecondary(primary: string): string {
  const rgb = hexToRgb(primary)
  if (!rgb) return primary
  const { r, g, b } = rgb
  const darker = rgbToHex(
    Math.round(r * 0.72),
    Math.round(g * 0.72),
    Math.round(b * 0.72),
  )
  if (relativeLuminance(r, g, b) < 0.35) {
    return rgbToHex(
      Math.min(255, r + 48),
      Math.min(255, g + 48),
      Math.min(255, b + 48),
    )
  }
  return darker
}

type Bucket = { hex: string; weight: number; sat: number }

export function extractCardThemeFromImage(img: HTMLImageElement): CardTheme | null {
  const { sx, sy, sw, sh } = regionBounds(img.naturalWidth, img.naturalHeight, 'card')
  let dw = Math.max(1, Math.round(sw))
  let dh = Math.max(1, Math.round(sh))
  const maxSide = Math.max(dw, dh)
  if (maxSide > SAMPLE_MAX_SIDE) {
    const r = SAMPLE_MAX_SIDE / maxSide
    dw = Math.max(1, Math.round(dw * r))
    dh = Math.max(1, Math.round(dh * r))
  }

  const canvas = document.createElement('canvas')
  canvas.width = dw
  canvas.height = dh
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh)
  const { data, width, height } = ctx.getImageData(0, 0, dw, dh)

  const hist = new Map<string, Bucket>()
  const sampleEndRow = Math.floor(height * 0.55)
  for (let y = 0; y < sampleEndRow; y += STRIDE) {
    for (let x = 0; x < width; x += STRIDE) {
      const i = (y * width + x) * 4
      const r = data[i]!
      const g = data[i + 1]!
      const b = data[i + 2]!
      const a = data[i + 3]!
      if (a < 128) continue
      const lum = relativeLuminance(r, g, b)
      if (lum < 0.11 || lum > 0.82) continue
      if (isNearWhite(r, g, b) || isNearBlack(r, g, b) || isDullGray(r, g, b)) continue
      const qr = quantize(r)
      const qg = quantize(g)
      const qb = quantize(b)
      const hex = rgbToHex(qr, qg, qb)
      const sat = saturation(qr, qg, qb)
      const prev = hist.get(hex)
      if (prev) prev.weight += 1
      else hist.set(hex, { hex, weight: 1, sat })
    }
  }

  const scoreBucket = (b: Bucket) => {
    const rgb = hexToRgb(b.hex)
    let lumBoost = 1
    if (rgb) {
      const L = relativeLuminance(rgb.r, rgb.g, rgb.b)
      if (L < 0.16 || L > 0.72) lumBoost = 0.12
      else if (L >= 0.2 && L <= 0.58) lumBoost = 1.4
    }
    return b.weight * (0.2 + b.sat * b.sat * 2.8) * lumBoost
  }
  const buckets = [...hist.values()].sort((a, b) => scoreBucket(b) - scoreBucket(a))

  if (buckets.length === 0) return null

  const vivid = buckets.filter((b) => {
    if (b.sat < 0.14) return false
    const rgb = hexToRgb(b.hex)
    if (!rgb) return true
    const L = relativeLuminance(rgb.r, rgb.g, rgb.b)
    return L >= 0.16 && L <= 0.72
  })
  const primary = (vivid[0] ?? buckets[0]!).hex
  const primaryRgb = hexToRgb(primary)
  if (primaryRgb) {
    const sat = saturation(primaryRgb.r, primaryRgb.g, primaryRgb.b)
    const lum = relativeLuminance(primaryRgb.r, primaryRgb.g, primaryRgb.b)
    const spread = Math.max(primaryRgb.r, primaryRgb.g, primaryRgb.b) - Math.min(primaryRgb.r, primaryRgb.g, primaryRgb.b)
    const avg = (primaryRgb.r + primaryRgb.g + primaryRgb.b) / 3
    if (sat < 0.22 || lum > 0.72 || lum < 0.08 || (avg > 198 && spread < 42)) {
      return null
    }
  }

  let secondary: string | undefined
  for (let i = 1; i < buckets.length; i++) {
    const candidate = buckets[i]!.hex
    if (colorDistance(primary, candidate) > 42) {
      secondary = candidate
      break
    }
  }
  if (!secondary) secondary = adjustSecondary(primary)

  return {
    primary,
    secondary,
    text: contrastTextOn(primary),
  }
}

export function resolveCardTheme(card: Pick<WalletCard, 'color' | 'theme'>): CardTheme {
  if (card.theme?.primary) {
    return {
      primary: card.theme.primary,
      secondary: card.theme.secondary ?? adjustSecondary(card.theme.primary),
      text: card.theme.text ?? contrastTextOn(card.theme.primary),
    }
  }
  return themeFromColor(card.color)
}

export function cardThemeStyleVars(card: Pick<WalletCard, 'color' | 'theme'>): CSSProperties {
  const t = resolveCardTheme(card)
  return {
    '--accent': t.primary,
    '--card-accent': t.primary,
    '--accent-secondary': t.secondary ?? t.primary,
    '--card-text': t.text ?? contrastTextOn(t.primary),
  } as CSSProperties
}

export function syncThemePrimary(theme: CardTheme | undefined, primary: string): CardTheme {
  return {
    primary,
    secondary: theme?.secondary,
    text: contrastTextOn(primary),
  }
}