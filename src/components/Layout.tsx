import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { detailPageTransition, detailPageVariants, pageTransition, pageVariants } from '../lib/motion'
import styles from './Layout.module.css'

export function Layout() {
  const location = useLocation()
  const isHome = location.pathname === '/' || location.pathname === ''
  const isCardDetail = /^\/tarjeta\/[^/]+$/.test(location.pathname)
  const isAdd = location.pathname === '/agregar'
  const isPremiumShell = isHome || isCardDetail || isAdd
  const reduceMotion = useReducedMotion()

  const shellClass = isPremiumShell
    ? `${styles.shell} ${styles.shellPremium}${isHome ? ` ${styles.shellHome}` : ''}${isCardDetail ? ` ${styles.shellDetail}` : ''}${isAdd ? ` ${styles.shellAdd}` : ''}`
    : styles.shell

  const variants = isCardDetail ? detailPageVariants : pageVariants
  const transition = isCardDetail ? detailPageTransition : pageTransition

  return (
    <div className={shellClass}>
      {!isHome && (
        <header className={styles.header}>
          <Link to="/" className={styles.back}>
            Tarjetas
          </Link>
        </header>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          className={isHome ? styles.mainHome : styles.main}
          variants={reduceMotion ? undefined : variants}
          initial={reduceMotion ? false : 'initial'}
          animate={reduceMotion ? undefined : 'animate'}
          exit={reduceMotion ? undefined : 'exit'}
          transition={reduceMotion ? undefined : transition}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
    </div>
  )
}