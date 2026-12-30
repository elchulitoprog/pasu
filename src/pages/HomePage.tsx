import { motion, useReducedMotion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CardTile } from '../components/CardTile'
import { CategoryChips } from '../components/CategoryChips'
import { useCards } from '../hooks/useCards'
import { fadeUpVariants, gridContainerVariants, gridItemVariants, pressable } from '../lib/motion'
import type { Category } from '../types'
import styles from './HomePage.module.css'

const MotionLink = motion.create(Link)

export function HomePage() {
  const { cards, seedDemo } = useCards()
  const [filter, setFilter] = useState<Category | 'Todas'>('Todas')
  const reduceMotion = useReducedMotion()

  const filtered = useMemo(() => {
    if (filter === 'Todas') return cards
    return cards.filter((c) => c.category === filter)
  }, [cards, filter])

  return (
    <div className={styles.page}>
      <motion.div
        className={styles.hero}
        variants={reduceMotion ? undefined : fadeUpVariants}
        initial={reduceMotion ? false : 'initial'}
        animate={reduceMotion ? undefined : 'animate'}
      >
        <h1 className={styles.visuallyHidden}>Mis tarjetas</h1>
        <p className={styles.tagline}>Tu billetera digital, sin ruido.</p>
        <MotionLink
          to="/agregar"
          className={styles.primary}
          {...(reduceMotion ? {} : pressable)}
        >
          Agregar tarjeta
        </MotionLink>
      </motion.div>

      <CategoryChips selected={filter} onChange={setFilter} />

      {cards.length === 0 ? (
        <motion.div
          className={styles.empty}
          variants={reduceMotion ? undefined : fadeUpVariants}
          initial={reduceMotion ? false : 'initial'}
          animate={reduceMotion ? undefined : 'animate'}
        >
          <motion.div className={styles.emptyIcon} aria-hidden>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="8" y="14" width="32" height="22" rx="3" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 20h32" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="14" cy="28" r="2" fill="currentColor" opacity="0.4" />
            </svg>
          </motion.div>
          <p className={styles.emptyTitle}>Aún no tienes tarjetas</p>
          <p className={styles.hint}>
            Escanea tu membresía o agrega el ejemplo de demostración para ver Pasu en acción.
          </p>
          <motion.button
            type="button"
            className={styles.secondary}
            onClick={seedDemo}
            {...(reduceMotion ? {} : pressable)}
          >
            Agregar ejemplo — Monedero Naranja
          </motion.button>
        </motion.div>
      ) : (
        <>
          <motion.ul
            className={styles.grid}
            variants={reduceMotion ? undefined : gridContainerVariants}
            initial={reduceMotion ? false : 'initial'}
            animate={reduceMotion ? undefined : 'animate'}
          >
            {filtered.map((card) => (
              <motion.li key={card.id} variants={reduceMotion ? undefined : gridItemVariants}>
                <CardTile card={card} />
              </motion.li>
            ))}
          </motion.ul>
          {filtered.length === 0 && (
            <p className={styles.noMatch}>Ninguna tarjeta en esta categoría.</p>
          )}
          <button type="button" className={styles.demoLink} onClick={seedDemo}>
            Agregar tarjeta de ejemplo
          </button>
        </>
      )}
    </div>
  )
}