import type { Transition, Variants } from 'framer-motion'

/** Calm easing — no bounce */
export const easeOut = [0.22, 1, 0.36, 1] as const

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
}

export const detailPageVariants: Variants = {
  initial: { opacity: 0, y: '18%' },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: '10%' },
}

export const detailPageTransition: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 34,
  mass: 0.82,
}

export const pageTransition: Transition = {
  duration: 0.32,
  ease: easeOut,
}

export const gridContainerVariants: Variants = {
  animate: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
}

export const gridItemVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: easeOut },
  },
}

export const fadeUpVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: easeOut },
  },
}

export const walletRevealVariants: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: easeOut },
  },
}

/** Subtle press — disabled when user prefers reduced motion (handled by caller). */
export const pressable = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.985, y: 0 },
  transition: { duration: 0.18, ease: easeOut },
}