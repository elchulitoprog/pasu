import { syncThemePrimary } from '../lib/cardTheme'
import { CATEGORIES, type Category, type WalletCard } from '../types'
import styles from './CardForm.module.css'

export type CardFormValues = Pick<
  WalletCard,
  'nickname' | 'merchant' | 'number' | 'color' | 'category' | 'logoUrl' | 'theme'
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

  const pickColor = (color: string) => {
    onChange({
      ...values,
      color,
      theme: syncThemePrimary(values.theme, color),
    })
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
      <fieldset className={styles.field}>
        <legend>Color de tarjeta</legend>
        {values.theme?.primary && (
          <p className={styles.extractedLabel}>Extraído de la foto</p>
        )}
        <div className={styles.colors}>
          {values.theme?.primary && (
            <button
              type="button"
              className={
                values.color === values.theme.primary ? styles.swatchActive : styles.swatch
              }
              style={{ background: values.theme.primary }}
              aria-label={`Primario ${values.theme.primary}`}
              onClick={() => pickColor(values.theme!.primary)}
            />
          )}
          {values.theme?.secondary && values.theme.secondary !== values.theme.primary && (
            <button
              type="button"
              className={styles.swatchMuted}
              style={{ background: values.theme.secondary }}
              aria-label={`Secundario ${values.theme.secondary}`}
              onClick={() =>
                onChange({
                  ...values,
                  color: values.theme!.primary,
                  theme: {
                    ...values.theme!,
                    secondary: values.theme!.secondary,
                  },
                })
              }
              title="Color secundario del gradiente"
            />
          )}
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={values.color === c ? styles.swatchActive : styles.swatch}
              style={{ background: c }}
              aria-label={c}
              onClick={() => pickColor(c)}
            />
          ))}
          <input
            type="color"
            className={styles.colorInput}
            value={values.color}
            onChange={(e) => pickColor(e.target.value)}
            aria-label="Elegir color"
          />
        </div>
      </fieldset>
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