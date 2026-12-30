import { motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { BarcodeDisplay } from '../components/BarcodeDisplay'
import { BrandLogo } from '../components/BrandLogo'
import { useCards } from '../hooks/useCards'
import { resolveCardLogo } from '../lib/brands'
import { inferBarcodeFormat } from '../lib/barcode'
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
  const [menuOpen, setMenuOpen] = useState(false)

  if (!card) {
    return (
      <div className={styles.canvas}>
        <p>Tarjeta no encontrada.</p>
        <Link to="/">Volver al inicio</Link>
      </div>
    )
  }

  const logoSrc = resolveCardLogo(card)
  const barcodeFormat = card.barcodeFormat ?? inferBarcodeFormat(card.number)
  const numberOnly = Boolean(card.barcodeOptional)
  const headline = card.merchant || card.nickname
  const subline =
    card.tier ??
    (card.nickname && card.nickname !== card.merchant ? card.nickname : undefined)

  const handleDelete = () => {
    if (confirm('¿Eliminar esta tarjeta?')) {
      remove(card.id)
      navigate('/')
    }
    setMenuOpen(false)
  }

  return (
    <div className={styles.canvas}>
      <motion.article
        className={styles.pass}
        style={cardThemeStyleVars(card)}
        variants={reduceMotion ? undefined : fadeUpVariants}
        initial={reduceMotion ? false : 'initial'}
        animate={reduceMotion ? undefined : 'animate'}
      >
        <div className={styles.shine} aria-hidden />
        <div className={styles.grain} aria-hidden />

        <header className={styles.passHeader}>
          <div className={styles.headerRow}>
            <BrandLogo
              src={logoSrc}
              label={card.merchant || card.nickname}
              className={styles.logo}
              monogramClassName={styles.monogram}
            />
            <div className={styles.titles}>
              <h1 className={styles.headline}>{headline}</h1>
              {subline ? <p className={styles.subline}>{subline}</p> : null}
            </div>
          </div>
        </header>

        <div className={styles.identity}>
          {card.memberName ? <p className={styles.memberName}>{card.memberName}</p> : null}
          {card.expiresAt ? (
            <p className={styles.meta}>Vence {card.expiresAt}</p>
          ) : card.memberSince ? (
            <p className={styles.meta}>Miembro desde {card.memberSince}</p>
          ) : null}
        </div>

        <footer className={styles.scanZone}>
          <BarcodeDisplay
            value={card.number}
            format={barcodeFormat}
            large
            numberOnly={numberOnly}
            passStyle
          />
        </footer>
      </motion.article>

      <div className={styles.toolbar}>
        <MotionLink
          to={`/tarjeta/${card.id}/editar`}
          className={styles.toolBtn}
          aria-label="Editar"
          {...(reduceMotion ? {} : pressable)}
        >
          <span className={styles.toolIcon} aria-hidden>
            ✎
          </span>
        </MotionLink>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Más acciones"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className={styles.toolIcon} aria-hidden>
            ⋯
          </span>
        </button>
      </div>

      {menuOpen ? (
        <div className={styles.sheet} role="menu">
          <button type="button" className={styles.sheetDanger} onClick={handleDelete}>
            Eliminar tarjeta
          </button>
          <button type="button" className={styles.sheetCancel} onClick={() => setMenuOpen(false)}>
            Cancelar
          </button>
        </div>
      ) : null}

      <p className={styles.tip}>
        Aumenta el brillo de la pantalla para facilitar el escaneo en caja.
      </p>
    </div>
  )
}