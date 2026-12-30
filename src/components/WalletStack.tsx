import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { easeOut, pressable } from '../lib/motion'
import type { WalletCard } from '../types'
import styles from './WalletStack.module.css'

type Props = {
  cards: WalletCard[]
  expanded: boolean
  onToggleExpand: () => void
}

const MAX_VISIBLE = 8
const STRIP_HEIGHT = 64
const PEEK = 13
const GAP_EXPANDED = 10

const MotionLink = motion.create(Link)

function stackOffset(index: number, expanded: boolean) {
  if (expanded) {
    return index * (STRIP_HEIGHT + GAP_EXPANDED)
  }
  return index * PEEK
}

function stackHeight(total: number, expanded: boolean) {
  if (total === 0) return 0
  if (expanded) {
    return STRIP_HEIGHT + (total - 1) * (STRIP_HEIGHT + GAP_EXPANDED)
  }
  return STRIP_HEIGHT + (total - 1) * PEEK
}

export function WalletStack({ cards, expanded, onToggleExpand }: Props) {
  const reduceMotion = useReducedMotion()
  const visible = cards.slice(0, MAX_VISIBLE)
  const hiddenCount = cards.length - visible.length
  const height = stackHeight(visible.length, expanded)

  return (
    <div className={styles.stackWrap}>
      <motion.ul
        className={styles.stack}
        style={{ height }}
        aria-label="Tarjetas"
        layout
        transition={reduceMotion ? { duration: 0 } : { duration: 0.42, ease: easeOut }}
      >
        {visible.map((card, index) => {
          const y = stackOffset(index, expanded)
          const initial = card.nickname.trim().charAt(0).toUpperCase() || '?'
          const accent = card.color
          const accent2 = card.secondaryColor ?? accent

          return (
            <motion.li
              key={card.id}
              className={styles.cardSlot}
              style={{ zIndex: visible.length - index }}
              animate={{ y }}
              initial={false}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 34, mass: 0.82 }
              }
            >
              <MotionLink
                to={`/tarjeta/${card.id}`}
                className={styles.strip}
                style={
                  {
                    '--card-accent': accent,
                    '--card-accent-2': accent2,
                  } as CSSProperties
                }
                onClick={(e) => {
                  if (!expanded) {
                    e.preventDefault()
                    onToggleExpand()
                  }
                }}
                {...(reduceMotion ? {} : pressable)}
              >
                <span className={styles.stripSheen} aria-hidden />
                {card.logoUrl ? (
                  <img src={card.logoUrl} alt="" className={styles.logo} />
                ) : (
                  <span className={styles.avatar}>{initial}</span>
                )}
                <span className={styles.label}>{card.nickname}</span>
              </MotionLink>
            </motion.li>
          )
        })}
      </motion.ul>

      {!expanded && visible.length > 1 && (
        <motion.button
          type="button"
          className={styles.expandHit}
          onClick={onToggleExpand}
          aria-expanded={expanded}
          aria-label="Expandir tarjetas"
          {...(reduceMotion ? {} : pressable)}
        />
      )}

      {expanded && (
        <motion.button
          type="button"
          className={styles.collapseBtn}
          onClick={onToggleExpand}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25, ease: easeOut }}
        >
          Cerrar
        </motion.button>
      )}

      {hiddenCount > 0 && (
        <p className={styles.more}>+{hiddenCount} más</p>
      )}
    </div>
  )
}