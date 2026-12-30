import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { resolveCardLogo } from '../lib/brands'
import { cardThemeStyleVars } from '../lib/cardTheme'
import { easeOut, pressable } from '../lib/motion'
import type { WalletCard } from '../types'
import styles from './WalletStack.module.css'

type Props = {
  cards: WalletCard[]
  fanned: boolean
  onToggleFan: () => void
}

const MAX_VISIBLE = 6
const MotionLink = motion.create(Link)

function stackLayout(index: number, total: number, fanned: boolean) {
  if (fanned) {
    const mid = (total - 1) / 2
    const spread = index - mid
    return {
      rotate: spread * 6,
      x: spread * 28,
      y: Math.abs(spread) * -4,
      zIndex: index + 1,
    }
  }
  const depth = total - 1 - index
  return {
    rotate: -2.5 + index * 1.2,
    x: index * 3,
    y: depth * -10,
    zIndex: index + 1,
  }
}

export function WalletStack({ cards, fanned, onToggleFan }: Props) {
  const reduceMotion = useReducedMotion()
  const visible = cards.slice(0, MAX_VISIBLE)
  const hiddenCount = cards.length - visible.length

  return (
    <div className={styles.stackWrap}>
      <motion.button
        type="button"
        className={styles.stackHit}
        onClick={onToggleFan}
        aria-expanded={fanned}
        aria-label={fanned ? 'Cerrar tarjetas' : 'Abrir tarjetas en abanico'}
        {...(reduceMotion ? {} : pressable)}
      />
      <ul className={styles.stack} aria-label="Tarjetas en la billetera">
        {visible.map((card, index) => {
          const layout = stackLayout(index, visible.length, fanned)
          const initial = card.nickname.trim().charAt(0).toUpperCase() || '?'
          const logoSrc = resolveCardLogo(card)

          return (
            <motion.li
              key={card.id}
              className={styles.cardSlot}
              animate={layout}
              initial={false}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 380, damping: 32, mass: 0.85 }
              }
            >
              <MotionLink
                to={`/tarjeta/${card.id}`}
                className={styles.cardFace}
                style={cardThemeStyleVars(card) as CSSProperties}
                onClick={(e) => {
                  if (!fanned) {
                    e.preventDefault()
                    onToggleFan()
                  }
                }}
                {...(reduceMotion ? {} : pressable)}
              >
                <div className={styles.cardTexture} aria-hidden />
                <div className={styles.cardStripe} aria-hidden />
                <div className={styles.cardBody}>
                  {logoSrc ? (
                    <img src={logoSrc} alt="" className={styles.logo} />
                  ) : (
                    <span className={styles.avatar}>{initial}</span>
                  )}
                  <div className={styles.cardText}>
                    <span className={styles.nickname}>{card.nickname}</span>
                    <span className={styles.merchant}>{card.merchant}</span>
                  </div>
                </div>
                <span className={styles.category}>{card.category}</span>
              </MotionLink>
            </motion.li>
          )
        })}
      </ul>
      {hiddenCount > 0 && (
        <p className={styles.more}>+{hiddenCount} más en la billetera</p>
      )}
      <motion.button
        type="button"
        className={styles.fanToggle}
        onClick={onToggleFan}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: easeOut }}
      >
        {fanned ? 'Cerrar tarjetas' : 'Abrir tarjeta'}
      </motion.button>
    </div>
  )
}