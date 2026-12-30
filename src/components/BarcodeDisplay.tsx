import { useEffect, useRef } from 'react'
import { renderBarcode, renderQrCode } from '../lib/barcode'
import type { BarcodeFormat } from '../types'
import styles from './BarcodeDisplay.module.css'

type Props = {
  value: string
  format: BarcodeFormat
  large?: boolean
}

export function BarcodeDisplay({ value, format, large }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    svg.innerHTML = ''
    if (format === 'QR') {
      renderQrCode(svg, value, large ? 240 : 200)
    } else {
      renderBarcode(svg, value, format, large)
    }
  }, [value, format, large])

  if (format === 'QR') {
    return (
      <div className={large ? styles.wrapLarge : styles.wrap}>
        <svg ref={svgRef} className={styles.qrSvg} role="img" aria-label={`Código QR ${value}`} />
        <span className={styles.number}>{value}</span>
      </div>
    )
  }

  return (
    <div className={large ? styles.wrapLarge : styles.wrap}>
      <svg ref={svgRef} className={styles.svg} role="img" aria-label={`Código de barras ${value}`} />
      <span className={styles.number}>{value}</span>
    </div>
  )
}