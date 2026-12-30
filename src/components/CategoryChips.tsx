import { CATEGORIES, type Category } from '../types'
import styles from './CategoryChips.module.css'

type Props = {
  selected: Category | 'Todas'
  onChange: (value: Category | 'Todas') => void
}

const ALL = 'Todas' as const

export function CategoryChips({ selected, onChange }: Props) {
  const options: (Category | typeof ALL)[] = [ALL, ...CATEGORIES]

  return (
    <div className={styles.row} role="tablist" aria-label="Filtrar por categoría">
      {options.map((cat) => (
        <button
          key={cat}
          type="button"
          role="tab"
          aria-selected={selected === cat}
          className={selected === cat ? styles.chipActive : styles.chip}
          onClick={() => onChange(cat)}
        >
          {cat}
        </button>
      ))}
    </div>
  )
}