import { CATEGORIES, type Category, type WalletCard } from '../types'
import styles from './CardForm.module.css'

export type CardFormValues = Pick<
  WalletCard,
  | 'nickname'
  | 'merchant'
  | 'number'
  | 'color'
  | 'category'
  | 'logoUrl'
  | 'brandId'
  | 'memberName'
  | 'expiresAt'
  | 'memberSince'
  | 'tier'
>

type Props = {
  values: CardFormValues
  onChange: (values: CardFormValues) => void
  numberReadOnly?: boolean
}

const PRESET_COLORS = ['#F57C00', '#E53935', '#1E88E5', '#43A047', '#8E24AA', '#212121']

export function CardForm({ values, onChange, numberReadOnly }: Props) {
  const set = <K extends keyof CardFormValues>(key: K, value: CardFormValues[K]) => {
    onChange({ ...values, [key]: value })
  }

  return (
    <div className={styles.form}>
      <label className={styles.field}>
        <span>Apodo</span>
        <input
          value={values.nickname}
          onChange={(e) => set('nickname', e.target.value)}
          placeholder="Monedero Naranja"
          autoComplete="off"
        />
      </label>
      <label className={styles.field}>
        <span>Comercio</span>
        <input
          value={values.merchant}
          onChange={(e) => set('merchant', e.target.value)}
          placeholder="La Comer"
          autoComplete="organization"
        />
      </label>
      <label className={styles.field}>
        <span>Número de membresía</span>
        <input
          value={values.number}
          onChange={(e) => set('number', e.target.value)}
          placeholder="9500000023906007"
          readOnly={numberReadOnly}
          inputMode="numeric"
          autoComplete="off"
        />
      </label>
      <fieldset className={styles.field}>
        <legend>Categoría</legend>
        <div className={styles.categories}>
          {CATEGORIES.map((cat) => (
            <label key={cat} className={styles.radio}>
              <input
                type="radio"
                name="category"
                checked={values.category === cat}
                onChange={() => set('category', cat as Category)}
              />
              {cat}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={styles.field}>
        <span>Color de tarjeta</span>
        <div className={styles.colors}>
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={values.color === c ? styles.swatchActive : styles.swatch}
              style={{ background: c }}
              aria-label={c}
              onClick={() => set('color', c)}
            />
          ))}
          <input
            type="color"
            className={styles.colorInput}
            value={values.color}
            onChange={(e) => set('color', e.target.value)}
            aria-label="Elegir color"
          />
        </div>
      </label>
      <label className={styles.field}>
        <span>Logo (URL opcional)</span>
        <input
          value={values.logoUrl ?? ''}
          onChange={(e) => set('logoUrl', e.target.value || undefined)}
          placeholder="https://…"
          inputMode="url"
          autoComplete="off"
        />
      </label>
    </div>
  )
}