import { BrowserMultiFormatOneDReader, BrowserMultiFormatReader } from '@zxing/browser'
import {
  BarcodeFormat as ZxingBarcodeFormat,
  DecodeHintType,
  type Result,
} from '@zxing/library'
import { createWorker, type Worker } from 'tesseract.js'
import type { BarcodeFormat, CardTheme, Category } from '../types'
import { inferBarcodeFormat } from './barcode'
import { inferBrandId, logoUrlForBrandId } from './brands'
import { extractCardThemeFromImage, themeFromColor } from './cardTheme'
import { extractCardColorsFromCanvas, resolveCardColor } from './image-colors'
import { regionBounds, type RegionId } from './imageRegion'
import {
  inferFromOcrText,
  isGarbageDigitRun,
  shouldPreferOcrNumberOverBarcode,
  type MerchantHint,
} from './scan-parse'

export type ScanResult = {
  text: string
  barcodeFormat?: BarcodeFormat
  barcodeOptional?: boolean
  merchant?: string
  nickname?: string
  color?: string
  secondaryColor?: string
  theme?: CardTheme
  category?: Category
  memberName?: string
  tier?: string
  expiresAt?: string
  memberSince?: string
  brandId?: 'latam' | 'costco' | 'lacomer'
  logoUrl?: string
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

type BarcodeHit = {
  text: string
  barcodeFormat: BarcodeFormat
}

function normalizeBarcodeText(text: string): string {
  const trimmed = text.trim()
  const digits = trimmed.replace(/\s/g, '')
  if (/^\d{13,16}$/.test(digits)) return digits
  return trimmed
}

function barcodeLooksValid(hit: BarcodeHit): boolean {
  if (hit.barcodeFormat === 'QR') return hit.text.length > 0
  const digits = hit.text.replace(/\D/g, '')
  if (!digits) return false
  if (isGarbageDigitRun(digits)) return false
  return digits.length >= 8 && digits.length <= 20
}

async function decodeBarcodeFromImage(img: HTMLImageElement): Promise<BarcodeHit | null> {
  const direct = await tryDecodeImageElement(img)
  if (direct) {
    const text = direct.getText().trim()
    if (text) {
      const hit: BarcodeHit = {
        text: normalizeBarcodeText(text),
        barcodeFormat: mapZxingFormat(direct.getBarcodeFormat()?.toString(), text),
      }
      if (barcodeLooksValid(hit)) return hit
    }
  }

  for (const variant of buildVariants()) {
    const canvas = renderVariant(img, variant)
    if (canvas.width < 40 || canvas.height < 20) continue
    const result = tryDecodeCanvas(canvas)
    if (!result) continue
    const text = result.getText().trim()
    if (!text) continue
    const hit: BarcodeHit = {
      text: normalizeBarcodeText(text),
      barcodeFormat: mapZxingFormat(result.getBarcodeFormat()?.toString(), text),
    }
    if (barcodeLooksValid(hit)) return hit
  }
  return null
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
    { scale: 1, region: 'full', enhance: false },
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

function mergeScan(
  barcode: BarcodeHit | null,
  ocrFields: ReturnType<typeof inferFromOcrText>,
  imageColors: ReturnType<typeof extractCardColorsFromCanvas>,
  imageTheme: CardTheme | null,
): ScanResult | null {
  const ocrNumber = ocrFields.membershipNumber
  let text: string | undefined
  let source: 'barcode' | 'ocr' = 'barcode'
  let barcodeFormat: BarcodeFormat | undefined = 'CODE128'
  let barcodeOptional = false

  if (barcode && ocrNumber && shouldPreferOcrNumberOverBarcode(barcode.text, ocrNumber)) {
    text = ocrNumber
    source = 'ocr'
    barcodeFormat = inferBarcodeFormat(ocrNumber)
  } else if (barcode) {
    text = barcode.text
    source = 'barcode'
    barcodeFormat = barcode.barcodeFormat
  } else if (ocrNumber) {
    text = ocrNumber
    source = 'ocr'
    barcodeOptional = true
    barcodeFormat = undefined
  }

  if (!text) return null

  const merchantHint: MerchantHint | undefined =
    ocrFields.merchant
      ? {
          merchant: ocrFields.merchant,
          nickname: ocrFields.nickname!,
          color: ocrFields.color!,
          secondaryColor: ocrFields.secondaryColor,
          category: ocrFields.category!,
          brandId: ocrFields.brandId,
        }
      : undefined

  const theme =
    imageTheme ??
    (imageColors
      ? {
          primary: imageColors.primary,
          secondary: imageColors.secondary,
        }
      : null) ??
    (merchantHint
      ? themeFromColor(merchantHint.color, merchantHint.secondaryColor)
      : undefined)

  const primaryColor = theme?.primary ?? resolveCardColor(imageColors, merchantHint)
  const brandId =
    merchantHint?.brandId ?? inferBrandId(merchantHint?.merchant, merchantHint?.nickname)

  return {
    text,
    barcodeFormat,
    barcodeOptional,
    merchant: merchantHint?.merchant,
    nickname: merchantHint?.nickname,
    color: primaryColor,
    secondaryColor: theme?.secondary ?? imageColors?.secondary ?? merchantHint?.secondaryColor,
    theme: theme ?? themeFromColor(primaryColor, merchantHint?.secondaryColor),
    category: merchantHint?.category ?? 'Membresía',
    memberName: ocrFields.memberName,
    tier: ocrFields.tier,
    expiresAt: ocrFields.expiresAt,
    memberSince: ocrFields.memberSince,
    brandId,
    logoUrl: logoUrlForBrandId(brandId),
    source,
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
  const colorCanvas = renderVariant(img, { scale: 1, region: 'card', enhance: false })
  const imageColors = extractCardColorsFromCanvas(colorCanvas)
  const imageTheme = extractCardThemeFromImage(img)

  const [barcode, ocrText] = await Promise.all([
    decodeBarcodeFromImage(img),
    runOcrOnImage(img).catch(() => ''),
  ])
  const ocrFields = inferFromOcrText(ocrText)
  return mergeScan(barcode, ocrFields, imageColors, imageTheme)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo cargar la imagen'))
    img.src = src
  })
}