import { useEffect, useRef } from 'react'
import { renderBarcode, renderQrCode } from '../lib/barcode'
import type { BarcodeFormat } from '../types'
import styles from './BarcodeDisplay.module.css'

type Props = {
  value: string
  format: BarcodeFormat
  large?: boolean
  /** Apple Wallet pass scan strip (full-width barcode, tight padding). */
  passStyle?: boolean
  /** Show membership number only (no barcode graphic). */
  numberOnly?: boolean
}

export function BarcodeDisplay({ value, format, large, passStyle, numberOnly }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (numberOnly) return
    const svg = svgRef.current
    if (!svg) return
    svg.innerHTML = ''
    if (format === 'QR') {
      renderQrCode(svg, value, large ? 240 : 200)
    } else {
      renderBarcode(svg, value, format, large)
    }
  }, [value, format, large, numberOnly])

  const wrapClass = passStyle
    ? styles.passWrap
    : large
      ? styles.wrapLarge
      : styles.wrap

  if (numberOnly) {
    return (
      <div className={wrapClass}>
        <p className={styles.numberOnly}>{value}</p>
      </div>
    )
  }

  if (format === 'QR') {
    return (
      <div className={wrapClass}>
        <svg ref={svgRef} className={styles.qrSvg} role="img" aria-label={`Código QR ${value}`} />
        <span className={styles.number}>{value}</span>
      </div>
    )
  }

  return (
    <div className={wrapClass}>
      <svg ref={svgRef} className={styles.svg} role="img" aria-label={`Código de barras ${value}`} />
      <span className={styles.number}>{value}</span>
    </div>
  )
}