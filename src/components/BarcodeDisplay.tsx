import { useEffect, useRef } from 'react'
import { renderBarcode, renderQrCode } from '../lib/barcode'
import type { BarcodeFormat } from '../types'
import styles from './BarcodeDisplay.module.css'

type Props = {
  value: string
  format?: BarcodeFormat
  large?: boolean
  /** Show only the membership number (no barcode/QR rendering). */
  numberOnly?: boolean
  /** Apple Pass–style scan strip (soft panel, tight padding). */
  passStyle?: boolean
}

export function BarcodeDisplay({ value, format = 'CODE128', large, numberOnly, passStyle }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg || numberOnly) return
    svg.innerHTML = ''
    if (format === 'QR') {
      renderQrCode(svg, value, large ? 240 : 200)
    } else {
      renderBarcode(svg, value, format)
    }
  }, [value, format, large, numberOnly])

  const wrapClass = passStyle
    ? `${large ? styles.wrapPassLarge : styles.wrapPass} ${large ? styles.wrapLarge : ''}`
    : large
      ? styles.wrapLarge
      : styles.wrap
  const numClass = passStyle ? styles.numberPass : styles.number
  const numOnlyClass = passStyle ? styles.numberOnlyPass : styles.numberOnly

  if (numberOnly) {
    return (
      <div className={wrapClass}>
        <p className={numOnlyClass} aria-label={`Número de membresía ${value}`}>
          {value}
        </p>
      </div>
    )
  }

  if (format === 'QR') {
    return (
      <div className={wrapClass}>
        <svg ref={svgRef} className={styles.qrSvg} role="img" aria-label={`Código QR ${value}`} />
        <span className={numClass}>{value}</span>
      </div>
    )
  }

  return (
    <div className={wrapClass}>
      <svg ref={svgRef} className={styles.svg} role="img" aria-label={`Código de barras ${value}`} />
      <span className={numClass}>{value}</span>
    </div>
  )
}