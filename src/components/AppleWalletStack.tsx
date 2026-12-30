import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from './BrandLogo'
import { resolveCardLogo } from '../lib/brands'
import { cardThemeStyleVars } from '../lib/cardTheme'
import { pressable } from '../lib/motion'
import type { WalletCard } from '../types'
import styles from './AppleWalletStack.module.css'

const STRIP_VISIBLE = 84
const STRIP_OVERLAP = 58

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
        const rightLabel = card.tier ?? card.category ?? ''
        const monogramLabel = card.merchant || card.nickname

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
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <MotionLink
              to={`/tarjeta/${card.id}`}
              className={styles.strip}
              style={cardThemeStyleVars(card) as CSSProperties}
              {...(reduceMotion ? {} : pressable)}
            >
              <div className={styles.stripInner}>
                <div className={styles.brandRow}>
                  <BrandLogo
                    src={logoSrc}
                    label={monogramLabel}
                    className={styles.logo}
                    monogramClassName={styles.avatar}
                  />
                  <span className={styles.wordmark}>{card.merchant || card.nickname}</span>
                </div>
                {rightLabel ? <span className={styles.label}>{rightLabel}</span> : null}
              </div>
            </MotionLink>
          </motion.li>
        )
      })}
    </ul>
  )
}