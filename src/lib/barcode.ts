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
  large = false,
): void {
  const text = format === 'EAN13' ? value.replace(/\D/g, '').slice(0, 13) : value
  const jsFormat = format === 'EAN13' ? 'EAN13' : 'CODE128'
  const opts = {
    format: jsFormat,
    width: large ? 3.5 : 2,
    height: large ? 120 : 72,
    displayValue: false,
    margin: large ? 1 : 8,
    background: 'transparent',
  }
  try {
    JsBarcode(svg, text, opts)
  } catch {
    JsBarcode(svg, text, {
      format: 'CODE128',
      width: large ? 3.5 : 2,
      height: large ? 120 : 72,
      displayValue: false,
      margin: large ? 1 : 8,
      background: 'transparent',
    })
  }
  if (large) {
    svg.removeAttribute('width')
    svg.removeAttribute('height')
    svg.style.width = '100%'
    svg.style.maxWidth = '100%'
    svg.style.height = 'auto'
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