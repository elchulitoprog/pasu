import { CATEGORIES, type Category } from '../types'
import styles from './CategoryChips.module.css'

type Props = {
  selected: Category | 'Todas'
  onChange: (value: Category | 'Todas') => void
  variant?: 'default' | 'wallet' | 'dark'
}

const ALL = 'Todas' as const

export function CategoryChips({ selected, onChange, variant = 'default' }: Props) {
  const options: (Category | typeof ALL)[] = [ALL, ...CATEGORIES]
  const rowClass =
    variant === 'wallet'
      ? `${styles.row} ${styles.rowWallet}`
      : variant === 'dark'
        ? `${styles.row} ${styles.rowDark}`
        : styles.row
  const activeClass =
    variant === 'wallet'
      ? styles.chipWalletActive
      : variant === 'dark'
        ? styles.chipDarkActive
        : styles.chipActive
  const chipClass =
    variant === 'wallet' ? styles.chipWallet : variant === 'dark' ? styles.chipDark : styles.chip

  return (
    <div className={rowClass} role="tablist" aria-label="Filtrar por categoría">
      {options.map((cat) => (
        <button
          key={cat}
          type="button"
          role="tab"
          aria-selected={selected === cat}
          className={selected === cat ? activeClass : chipClass}
          onClick={() => onChange(cat)}
        >
          {cat}
        </button>
      ))}
    </div>
  )
}