import { useState } from 'react'

type Props = {
  src: string | undefined
  label: string
  className?: string
  monogramClassName?: string
}

/** Inline brand mark with crisp monogram fallback when the asset fails to load. */
export function BrandLogo({ src, label, className, monogramClassName }: Props) {
  const [failed, setFailed] = useState(false)
  const initial = label.trim().charAt(0).toUpperCase() || '·'

  if (!src || failed) {
    return (
      <span className={monogramClassName} aria-hidden>
        {initial}
      </span>
    )
  }

  return (
    <img
      src={src}
      alt=""
      className={className}
      onError={() => setFailed(true)}
      decoding="async"
    />
  )
}