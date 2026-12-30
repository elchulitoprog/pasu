import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { resolveCardLogo } from '../lib/brands'
import { cardThemeStyleVars } from '../lib/cardTheme'
import { pressable } from '../lib/motion'
import type { WalletCard } from '../types'
import styles from './AppleWalletStack.module.css'

const STRIP_VISIBLE = 80
const STRIP_OVERLAP = 56

type Props = {
  cards: WalletCard[]
}

const MotionLink = motion.create(Link)

export function AppleWalletStack({ cards }: Props) {
  const reduceMotion = useReducedMotion()
  const ordered = [...cards].sort((a, b) => b.createdAt - a.createdAt)

  return (
    <ul className={styles.stack} aria-label="Tarjetas guardadas">
      {ordered.map((card, index) => {
        const logoSrc = resolveCardLogo(card)
        const initial = card.nickname.trim().charAt(0).toUpperCase() || '?'
        const rightLabel = card.tier ?? card.category ?? card.nickname

        return (
          <motion.li
            key={card.id}
            className={styles.slot}
            style={
              {
                zIndex: index + 1,
                marginTop: index === 0 ? 0 : -STRIP_OVERLAP,
                '--strip-height': `${STRIP_VISIBLE}px`,
              } as CSSProperties
            }
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04, duration: 0.35 }}
          >
            <MotionLink
              to={`/tarjeta/${card.id}`}
              className={styles.strip}
              style={cardThemeStyleVars(card) as CSSProperties}
              {...(reduceMotion ? {} : pressable)}
            >
              <div className={styles.stripInner}>
                {logoSrc ? (
                  <img src={logoSrc} alt="" className={styles.logo} />
                ) : (
                  <span className={styles.avatar}>{initial}</span>
                )}
                <span className={styles.label}>{rightLabel}</span>
              </div>
            </MotionLink>
          </motion.li>
        )
      })}
    </ul>
  )
}