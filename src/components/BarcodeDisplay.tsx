import { useEffect, useRef } from 'react'
import { renderBarcode } from '../lib/barcode'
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
    if (!svg || format === 'QR') return
    svg.innerHTML = ''
    renderBarcode(svg, value, format)
  }, [value, format])

  if (format === 'QR') {
    return (
      <div className={styles.qrFallback}>
        <p className={styles.qrNote}>Código QR — muestra este número si el escáner no lee la pantalla:</p>
        <code className={styles.qrValue}>{value}</code>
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