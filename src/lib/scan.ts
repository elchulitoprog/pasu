import { BrowserMultiFormatOneDReader, BrowserMultiFormatReader } from '@zxing/browser'
import {
  BarcodeFormat as ZxingBarcodeFormat,
  DecodeHintType,
  type Result,
} from '@zxing/library'
import { createWorker, type Worker } from 'tesseract.js'
import type { BarcodeFormat, Category } from '../types'
import { inferBarcodeFormat } from './barcode'

export type ScanResult = {
  text: string
  barcodeFormat: BarcodeFormat
  merchant?: string
  nickname?: string
  color?: string
  category?: Category
  source: 'barcode' | 'ocr'
}

const BARCODE_HINTS = new Map<DecodeHintType, unknown>([
  [
    DecodeHintType.POSSIBLE_FORMATS,
    [
      ZxingBarcodeFormat.CODE_128,
      ZxingBarcodeFormat.CODE_39,
      ZxingBarcodeFormat.EAN_13,
      ZxingBarcodeFormat.EAN_8,
      ZxingBarcodeFormat.ITF,
      ZxingBarcodeFormat.QR_CODE,
    ],
  ],
  [DecodeHintType.TRY_HARDER, true],
])

const oneDReader = new BrowserMultiFormatOneDReader(BARCODE_HINTS)
const multiReader = new BrowserMultiFormatReader(BARCODE_HINTS)

const MAX_CANVAS_DIM = 2000

type RegionId = 'full' | 'center' | 'bottom' | 'card'

type Variant = {
  scale: number
  region: RegionId
  enhance: boolean
}

function mapZxingFormat(formatName: string | undefined, text: string): BarcodeFormat {
  if (formatName?.includes('QR')) return 'QR'
  if (formatName?.includes('EAN_13')) return 'EAN13'
  return inferBarcodeFormat(text)
}

function regionBounds(
  w: number,
  h: number,
  region: RegionId,
): { sx: number; sy: number; sw: number; sh: number } {
  switch (region) {
    case 'card':
      return { sx: w * 0.04, sy: h * 0.12, sw: w * 0.92, sh: h * 0.46 }
    case 'center': {
      const margin = 0.08
      return {
        sx: w * margin,
        sy: h * margin,
        sw: w * (1 - 2 * margin),
        sh: h * (1 - 2 * margin),
      }
    }
    case 'bottom':
      return { sx: 0, sy: h * 0.38, sw: w, sh: h * 0.62 }
    default:
      return { sx: 0, sy: 0, sw: w, sh: h }
  }
}

function applyEnhance(data: ImageData): void {
  const d = data.data
  const contrast = 1.4
  const intercept = 128 * (1 - contrast)
  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!
    const v = Math.min(255, Math.max(0, gray * contrast + intercept))
    d[i] = d[i + 1] = d[i + 2] = v
  }
}

function renderVariant(
  img: HTMLImageElement,
  variant: Variant,
): HTMLCanvasElement {
  const { sx, sy, sw, sh } = regionBounds(img.naturalWidth, img.naturalHeight, variant.region)
  let dw = Math.max(1, Math.round(sw * variant.scale))
  let dh = Math.max(1, Math.round(sh * variant.scale))
  const maxSide = Math.max(dw, dh)
  if (maxSide > MAX_CANVAS_DIM) {
    const r = MAX_CANVAS_DIM / maxSide
    dw = Math.max(1, Math.round(dw * r))
    dh = Math.max(1, Math.round(dh * r))
  }
  const canvas = document.createElement('canvas')
  canvas.width = dw
  canvas.height = dh
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return canvas
  ctx.imageSmoothingEnabled = variant.scale >= 1
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh)
  if (variant.enhance) {
    const imageData = ctx.getImageData(0, 0, dw, dh)
    applyEnhance(imageData)
    ctx.putImageData(imageData, 0, 0)
  }
  return canvas
}

function tryDecodeCanvas(canvas: HTMLCanvasElement): Result | null {
  const readers = [oneDReader, multiReader]
  for (const reader of readers) {
    try {
      return reader.decodeFromCanvas(canvas)
    } catch {
      /* next */
    }
  }
  return null
}

async function tryDecodeImageElement(img: HTMLImageElement): Promise<Result | null> {
  for (const reader of [multiReader, oneDReader]) {
    try {
      return await reader.decodeFromImageElement(img)
    } catch {
      /* next */
    }
  }
  return null
}

function buildVariants(): Variant[] {
  const priority: Variant[] = []
  for (const scale of [4, 3, 2, 1.5, 1]) {
    priority.push({ scale, region: 'card', enhance: false })
    priority.push({ scale, region: 'card', enhance: true })
  }
  for (const scale of [2, 1, 0.75]) {
    for (const region of ['center', 'bottom', 'full'] as const) {
      priority.push({ scale, region, enhance: false })
      priority.push({ scale, region, enhance: true })
    }
  }
  return priority
}

async function decodeBarcodeFromImage(img: HTMLImageElement): Promise<ScanResult | null> {
  const direct = await tryDecodeImageElement(img)
  if (direct) {
    const text = direct.getText().trim()
    if (text) {
      return {
        text: normalizeBarcodeText(text),
        barcodeFormat: mapZxingFormat(direct.getBarcodeFormat()?.toString(), text),
        source: 'barcode',
      }
    }
  }

  for (const variant of buildVariants()) {
    const canvas = renderVariant(img, variant)
    if (canvas.width < 40 || canvas.height < 20) continue
    const result = tryDecodeCanvas(canvas)
    if (!result) continue
    const text = result.getText().trim()
    if (!text) continue
    return {
      text: normalizeBarcodeText(text),
      barcodeFormat: mapZxingFormat(result.getBarcodeFormat()?.toString(), text),
      source: 'barcode',
    }
  }
  return null
}

function normalizeBarcodeText(text: string): string {
  const digits = text.replace(/\s/g, '')
  if (/^\d{13,16}$/.test(digits)) return digits
  return text.trim()
}

function extractMembershipNumber(text: string): string | null {
  const runs = text.match(/\d{13,16}/g)
  if (runs?.length) {
    return [...runs].sort((a, b) => b.length - a.length)[0] ?? null
  }
  const loose = text.replace(/\D/g, '')
  if (loose.length >= 13 && loose.length <= 16) return loose
  if (loose.length > 16) {
    const slice = loose.match(/\d{16}/)?.[0] ?? loose.match(/\d{13,16}/)?.[0]
    return slice ?? null
  }
  return null
}

type MerchantHint = {
  merchant: string
  nickname: string
  color: string
  category: Category
}

const MERCHANT_KEYWORDS: { pattern: RegExp; hint: MerchantHint }[] = [
  {
    pattern: /monedero\s*naranja|naranja/i,
    hint: {
      merchant: 'La Comer',
      nickname: 'Monedero Naranja',
      color: '#F57C00',
      category: 'Membresía',
    },
  },
  {
    pattern: /la\s*comer|lacomer/i,
    hint: {
      merchant: 'La Comer',
      nickname: 'Monedero Naranja',
      color: '#F57C00',
      category: 'Membresía',
    },
  },
  {
    pattern: /city\s*fresko|fresko/i,
    hint: {
      merchant: 'City Fresko',
      nickname: 'City Fresko',
      color: '#E53935',
      category: 'Membresía',
    },
  },
  {
    pattern: /city\s*market/i,
    hint: {
      merchant: 'City Market',
      nickname: 'City Market',
      color: '#1E88E5',
      category: 'Membresía',
    },
  },
  {
    pattern: /sumesa/i,
    hint: {
      merchant: 'Sumesa',
      nickname: 'Sumesa',
      color: '#43A047',
      category: 'Membresía',
    },
  },
]

function inferFromOcrText(text: string): Partial<ScanResult> {
  const normalized = text.toLowerCase()
  let merchantHint: MerchantHint | undefined
  for (const { pattern, hint } of MERCHANT_KEYWORDS) {
    if (pattern.test(normalized)) {
      merchantHint = hint
      break
    }
  }

  const number = extractMembershipNumber(text)
  const partial: Partial<ScanResult> = {}
  if (number) {
    partial.text = number
    partial.barcodeFormat = inferBarcodeFormat(number)
    partial.source = 'ocr'
  }
  if (merchantHint) {
    partial.merchant = merchantHint.merchant
    partial.nickname = merchantHint.nickname
    partial.color = merchantHint.color
    partial.category = merchantHint.category
  }
  return partial
}

async function withOcrWorker<T>(fn: (worker: Worker) => Promise<T>): Promise<T> {
  const worker = await createWorker('spa+eng', undefined, { logger: () => {} })
  try {
    return await fn(worker)
  } finally {
    await worker.terminate()
  }
}

async function runOcrOnImage(img: HTMLImageElement): Promise<string> {
  const crops: Variant[] = [
    { scale: 1, region: 'card', enhance: true },
    { scale: 1.5, region: 'card', enhance: true },
    { scale: 1, region: 'center', enhance: true },
    { scale: 1.25, region: 'bottom', enhance: true },
  ]
  return withOcrWorker(async (worker) => {
    const parts: string[] = []
    for (const variant of crops) {
      const canvas = renderVariant(img, variant)
      if (canvas.width < 32 || canvas.height < 32) continue
      const {
        data: { text },
      } = await worker.recognize(canvas)
      parts.push(text)
    }
    return parts.join('\n')
  })
}

function mergeScan(barcode: ScanResult | null, ocrPartial: Partial<ScanResult>): ScanResult | null {
  const text = barcode?.text ?? ocrPartial.text
  if (!text) return null

  const barcodeFormat = barcode?.barcodeFormat ?? ocrPartial.barcodeFormat ?? inferBarcodeFormat(text)
  return {
    text,
    barcodeFormat,
    merchant: ocrPartial.merchant,
    nickname: ocrPartial.nickname,
    color: ocrPartial.color,
    category: ocrPartial.category ?? 'Membresía',
    source: barcode ? 'barcode' : 'ocr',
  }
}

export async function decodeFromImageFile(file: File): Promise<ScanResult | null> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    return decodeFromImageElement(img)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function decodeFromImageElement(img: HTMLImageElement): Promise<ScanResult | null> {
  const [barcode, ocrText] = await Promise.all([
    decodeBarcodeFromImage(img),
    runOcrOnImage(img).catch(() => ''),
  ])
  const ocrPartial = inferFromOcrText(ocrText)
  return mergeScan(barcode, ocrPartial)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo cargar la imagen'))
    img.src = src
  })
}