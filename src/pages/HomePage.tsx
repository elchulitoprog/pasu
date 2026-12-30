import { motion, useReducedMotion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { CategoryChips } from '../components/CategoryChips'
import { WalletStack } from '../components/WalletStack'
import { useCards } from '../hooks/useCards'
import { fadeUpVariants, pressable } from '../lib/motion'
import type { Category } from '../types'
import styles from './HomePage.module.css'

export function HomePage() {
  const { cards, seedDemo } = useCards()
  const [filter, setFilter] = useState<Category | 'Todas'>('Todas')
  const [expanded, setExpanded] = useState(false)
  const reduceMotion = useReducedMotion()

  const filtered = useMemo(() => {
    if (filter === 'Todas') return cards
    return cards.filter((c) => c.category === filter)
  }, [cards, filter])

  return (
    <div className={styles.page}>
      <h1 className={styles.visuallyHidden}>Mis tarjetas</h1>

      {cards.length > 0 && (
        <CategoryChips
          selected={filter}
          onChange={(cat) => {
            setFilter(cat)
            setExpanded(false)
          }}
          variant="dark"
        />
      )}

      {cards.length === 0 ? (
        <motion.div
          className={styles.empty}
          variants={reduceMotion ? undefined : fadeUpVariants}
          initial={reduceMotion ? false : 'initial'}
          animate={reduceMotion ? undefined : 'animate'}
        >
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
      ) : filtered.length === 0 ? (
        <p className={styles.noMatch}>Ninguna tarjeta en esta categoría.</p>
      ) : (
        <WalletStack
          cards={filtered}
          expanded={expanded}
          onToggleExpand={() => setExpanded((v) => !v)}
        />
      )}

      {cards.length > 0 && (
        <button type="button" className={styles.demoLink} onClick={seedDemo}>
          Agregar tarjeta de ejemplo
        </button>
      )}
    </div>
  )
}