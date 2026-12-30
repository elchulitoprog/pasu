import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { pageTransition, pageVariants } from '../lib/motion'
import styles from './Layout.module.css'

export function Layout() {
  const location = useLocation()
  const isHome = location.pathname === '/' || location.pathname === ''
  const reduceMotion = useReducedMotion()

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          Pasu
        </Link>
        {!isHome && (
          <Link to="/" className={styles.back}>
            Inicio
          </Link>
        )}
      </header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          className={styles.main}
          variants={reduceMotion ? undefined : pageVariants}
          initial={reduceMotion ? false : 'initial'}
          animate={reduceMotion ? undefined : 'animate'}
          exit={reduceMotion ? undefined : 'exit'}
          transition={reduceMotion ? undefined : pageTransition}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
    </div>
  )
}