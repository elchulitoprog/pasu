import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { pressable } from '../lib/motion'
import { resolveCardLogo } from '../lib/brands'
import { cardThemeStyleVars } from '../lib/cardTheme'
import type { WalletCard } from '../types'
import styles from './CardTile.module.css'

type Props = {
  card: WalletCard
}

const MotionLink = motion.create(Link)

export function CardTile({ card }: Props) {
  const initial = card.nickname.trim().charAt(0).toUpperCase() || '?'
  const logoSrc = resolveCardLogo(card)
  const reduceMotion = useReducedMotion()

  return (
    <MotionLink
      to={`/tarjeta/${card.id}`}
      className={styles.tile}
      style={cardThemeStyleVars(card) as CSSProperties}
      {...(reduceMotion ? {} : pressable)}
    >
      <div className={styles.accent} aria-hidden />
      <div className={styles.body}>
        {logoSrc ? (
          <img src={logoSrc} alt="" className={styles.logo} />
        ) : (
          <span className={styles.avatar}>{initial}</span>
        )}
        <div className={styles.text}>
          <span className={styles.nickname}>{card.nickname}</span>
          <span className={styles.merchant}>{card.merchant}</span>
        </div>
      </div>
      <span className={styles.category}>{card.category}</span>
    </MotionLink>
  )
}