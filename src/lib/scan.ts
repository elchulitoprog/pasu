import { BrowserMultiFormatReader } from '@zxing/browser'
import type { BarcodeFormat } from '../types'
import { inferBarcodeFormat } from './barcode'

const reader = new BrowserMultiFormatReader()

export type ScanResult = {
  text: string
  barcodeFormat: BarcodeFormat
}

function mapZxingFormat(formatName: string | undefined, text: string): BarcodeFormat {
  if (formatName?.includes('QR')) return 'QR'
  if (formatName?.includes('EAN_13')) return 'EAN13'
  return inferBarcodeFormat(text)
}

export async function decodeFromImageFile(file: File): Promise<ScanResult | null> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const result = await reader.decodeFromImageElement(img)
    const text = result.getText()
    return {
      text,
      barcodeFormat: mapZxingFormat(result.getBarcodeFormat()?.toString(), text),
    }
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo cargar la imagen'))
    img.src = src
  })
}