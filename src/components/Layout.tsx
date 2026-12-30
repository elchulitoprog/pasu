import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { pageTransition, pageVariants } from '../lib/motion'
import styles from './Layout.module.css'

export function Layout() {
  const location = useLocation()
  const isHome = location.pathname === '/' || location.pathname === ''
  const reduceMotion = useReducedMotion()

  return (
    <div className={isHome ? `${styles.shell} ${styles.shellHome}` : styles.shell}>
      <header className={isHome ? `${styles.header} ${styles.headerHome}` : styles.header}>
        <Link to="/" className={isHome ? `${styles.brand} ${styles.brandHome}` : styles.brand}>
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
          className={isHome ? `${styles.main} ${styles.mainHome}` : styles.main}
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