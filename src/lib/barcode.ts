import JsBarcode from 'jsbarcode'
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