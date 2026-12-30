import { motion, useReducedMotion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CategoryChips } from '../components/CategoryChips'
import { WalletStack } from '../components/WalletStack'
import { useCards } from '../hooks/useCards'
import { fadeUpVariants, pressable, walletRevealVariants } from '../lib/motion'
import type { Category } from '../types'
import styles from './HomePage.module.css'

const MotionLink = motion.create(Link)

export function HomePage() {
  const { cards, seedDemo } = useCards()
  const [filter, setFilter] = useState<Category | 'Todas'>('Todas')
  const [fanned, setFanned] = useState(false)
  const reduceMotion = useReducedMotion()

  const filtered = useMemo(() => {
    if (filter === 'Todas') return cards
    return cards.filter((c) => c.category === filter)
  }, [cards, filter])

  return (
    <div className={styles.page}>
      <h1 className={styles.visuallyHidden}>Mis tarjetas</h1>

      <motion.section
        className={styles.wallet}
        variants={reduceMotion ? undefined : walletRevealVariants}
        initial={reduceMotion ? false : 'initial'}
        animate={reduceMotion ? undefined : 'animate'}
      >
        <div className={styles.walletFold} aria-hidden />
        <div className={styles.walletLeather} aria-hidden />
        <motion.div
          className={styles.walletInner}
          variants={reduceMotion ? undefined : fadeUpVariants}
          initial={reduceMotion ? false : 'initial'}
          animate={reduceMotion ? undefined : 'animate'}
        >
          <div className={styles.walletHead}>
            <p className={styles.brandMark}>Pasu</p>
            <p className={styles.tagline}>Tu billetera digital, sin ruido.</p>
          </div>

          {cards.length > 0 && (
            <CategoryChips
              selected={filter}
              onChange={(cat) => {
                setFilter(cat)
                setFanned(false)
              }}
              variant="wallet"
            />
          )}

          {cards.length === 0 ? (
            <motion.div
              className={styles.empty}
              variants={reduceMotion ? undefined : fadeUpVariants}
              initial={reduceMotion ? false : 'initial'}
              animate={reduceMotion ? undefined : 'animate'}
            >
              <div className={styles.emptyPocket} aria-hidden />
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
              fanned={fanned}
              onToggleFan={() => setFanned((v) => !v)}
            />
          )}

          <div className={styles.walletFoot}>
            <MotionLink
              to="/agregar"
              className={styles.primary}
              {...(reduceMotion ? {} : pressable)}
            >
              Agregar tarjeta
            </MotionLink>
            {cards.length > 0 && (
              <button type="button" className={styles.demoLink} onClick={seedDemo}>
                Agregar tarjeta de ejemplo
              </button>
            )}
          </div>
        </motion.div>
        <div className={styles.walletStitch} aria-hidden />
      </motion.section>
    </div>
  )
}