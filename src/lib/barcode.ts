import JsBarcode from 'jsbarcode'
import {
  BarcodeFormat as ZxingBarcodeFormat,
  EncodeHintType,
  QRCodeWriter,
} from '@zxing/library'
import type { BarcodeFormat } from '../types'

export function inferBarcodeFormat(value: string): BarcodeFormat {
  const digits = value.replace(/\D/g, '')
  if (/^\d{13}$/.test(digits)) return 'EAN13'
  return 'CODE128'
}

export function renderBarcode(
  svg: SVGSVGElement,
  value: string,
  format: BarcodeFormat,
): void {
  const text = format === 'EAN13' ? value.replace(/\D/g, '').slice(0, 13) : value
  const jsFormat = format === 'EAN13' ? 'EAN13' : 'CODE128'
  try {
    JsBarcode(svg, text, {
      format: jsFormat,
      width: 2,
      height: 72,
      displayValue: false,
      margin: 8,
      background: 'transparent',
    })
  } catch {
    JsBarcode(svg, text, {
      format: 'CODE128',
      width: 2,
      height: 72,
      displayValue: false,
      margin: 8,
      background: 'transparent',
    })
  }
}

/** Render a QR symbol into an SVG element (membership QR from scan). */
export function renderQrCode(svg: SVGSVGElement, value: string, size = 200): void {
  const writer = new QRCodeWriter()
  const hints = new Map<EncodeHintType, unknown>()
  const matrix = writer.encode(value, ZxingBarcodeFormat.QR_CODE, size, size, hints)
  const dim = matrix.getWidth()
  const moduleSize = size / dim
  const rects: string[] = []
  for (let y = 0; y < dim; y++) {
    for (let x = 0; x < dim; x++) {
      if (matrix.get(x, y)) {
        rects.push(
          `<rect x="${x * moduleSize}" y="${y * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="currentColor"/>`,
        )
      }
    }
  }
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`)
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.innerHTML = rects.join('')
}