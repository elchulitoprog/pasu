import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { AppleWalletStack } from '../components/AppleWalletStack'
import { useCards } from '../hooks/useCards'
import { fadeUpVariants, pressable } from '../lib/motion'
import styles from './HomePage.module.css'

export function HomePage() {
  const { cards, seedDemo } = useCards()
  const reduceMotion = useReducedMotion()

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <p className={styles.screenTitle}>Tarjetas</p>
        <Link to="/agregar" className={styles.addBtn} aria-label="Agregar tarjeta">
          <span aria-hidden>+</span>
        </Link>
      </header>

      <h1 className={styles.visuallyHidden}>Mis tarjetas</h1>

      {cards.length === 0 ? (
        <motion.div
          className={styles.empty}
          variants={reduceMotion ? undefined : fadeUpVariants}
          initial={reduceMotion ? false : 'initial'}
          animate={reduceMotion ? undefined : 'animate'}
        >
          <p className={styles.emptyTitle}>Sin tarjetas</p>
          <p className={styles.hint}>Agrega una membresía escaneando una foto o el ejemplo.</p>
          <motion.button
            type="button"
            className={styles.sampleBtn}
            onClick={seedDemo}
            {...(reduceMotion ? {} : pressable)}
          >
            Cargar tarjetas de ejemplo
          </motion.button>
          <Link to="/agregar" className={styles.addLink}>
            Agregar tarjeta
          </Link>
        </motion.div>
      ) : (
        <AppleWalletStack cards={cards} />
      )}
    </div>
  )
}