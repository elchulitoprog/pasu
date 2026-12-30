import { motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BarcodeDisplay } from '../components/BarcodeDisplay'
import { useCards } from '../hooks/useCards'
import { cardThemeStyleVars } from '../lib/cardTheme'
import { fadeUpVariants, pressable } from '../lib/motion'
import { getCard } from '../storage/cards'
import styles from './CardDetailPage.module.css'

const MotionLink = motion.create(Link)

export function CardDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { remove } = useCards()
  const card = id ? getCard(id) : undefined
  const reduceMotion = useReducedMotion()

  if (!card) {
    return (
      <div className={styles.page}>
        <p>Tarjeta no encontrada.</p>
        <Link to="/">Volver al inicio</Link>
      </div>
    )
  }

  const handleDelete = () => {
    if (confirm('¿Eliminar esta tarjeta?')) {
      remove(card.id)
      navigate('/')
    }
  }

  return (
    <div className={styles.page}>
      <motion.article
        className={styles.card}
        style={cardThemeStyleVars(card)}
        variants={reduceMotion ? undefined : fadeUpVariants}
        initial={reduceMotion ? false : 'initial'}
        animate={reduceMotion ? undefined : 'animate'}
      >
        <div className={styles.grain} aria-hidden />
        <div className={styles.strip} />
        <header className={styles.header}>
          {card.logoUrl ? (
            <img src={card.logoUrl} alt="" className={styles.logo} />
          ) : (
            <span className={styles.avatar}>{card.nickname.charAt(0)}</span>
          )}
          <div>
            <h1 className={styles.nickname}>{card.nickname}</h1>
            <p className={styles.merchant}>{card.merchant}</p>
          </div>
        </header>
        <div className={styles.barcode}>
          <BarcodeDisplay value={card.number} format={card.barcodeFormat} large />
        </div>
        <p className={styles.category}>{card.category}</p>
      </motion.article>

      <div className={styles.actions}>
        <MotionLink
          to={`/tarjeta/${card.id}/editar`}
          className={styles.primary}
          {...(reduceMotion ? {} : pressable)}
        >
          Editar
        </MotionLink>
        <button type="button" className={styles.danger} onClick={handleDelete}>
          Eliminar
        </button>
      </div>

      <p className={styles.tip}>Aumenta el brillo de la pantalla para facilitar el escaneo en caja.</p>
    </div>
  )
}