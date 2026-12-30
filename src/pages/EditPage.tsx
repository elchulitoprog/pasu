import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CardForm, type CardFormValues } from '../components/CardForm'
import { inferBarcodeFormat } from '../lib/barcode'
import { getCard } from '../storage/cards'
import { useCards } from '../hooks/useCards'
import styles from './EditPage.module.css'

export function EditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { save } = useCards()
  const existing = id ? getCard(id) : undefined

  const [form, setForm] = useState<CardFormValues | null>(() =>
    existing
      ? {
          nickname: existing.nickname,
          merchant: existing.merchant,
          number: existing.number,
          color: existing.color,
          category: existing.category,
          logoUrl: existing.logoUrl,
          memberName: existing.memberName ?? '',
          expiresAt: existing.expiresAt ?? '',
          memberSince: existing.memberSince ?? '',
          tier: existing.tier ?? '',
          brandId: existing.brandId,
        }
      : null,
  )
  const [error, setError] = useState<string | null>(null)

  if (!existing || !form) {
    return (
      <div className={styles.page}>
        <p>Tarjeta no encontrada.</p>
        <Link to="/">Volver al inicio</Link>
      </div>
    )
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.nickname.trim() || !form.merchant.trim() || !form.number.trim()) {
      setError('Completa apodo, comercio y número.')
      return
    }
    const barcodeFormat =
      form.number.trim() === existing.number
        ? existing.barcodeFormat
        : inferBarcodeFormat(form.number.trim())
    save({
      ...existing,
      ...form,
      nickname: form.nickname.trim(),
      merchant: form.merchant.trim(),
      number: form.number.trim(),
      barcodeFormat,
    })
    navigate(`/tarjeta/${existing.id}`)
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Editar tarjeta</h1>
      <form className={styles.form} onSubmit={handleSubmit}>
        {error && <p className={styles.error}>{error}</p>}
        <CardForm values={form} onChange={setForm} />
        <button type="submit" className={styles.primary}>
          Guardar cambios
        </button>
        <Link to={`/tarjeta/${existing.id}`} className={styles.cancel}>
          Cancelar
        </Link>
      </form>
    </div>
  )
}