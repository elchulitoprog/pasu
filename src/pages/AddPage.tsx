import { useCallback, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardForm, type CardFormValues } from '../components/CardForm'
import { inferBarcodeFormat } from '../lib/barcode'
import { decodeFromImageFile } from '../lib/scan'
import { newCardId } from '../storage/cards'
import { useCards } from '../hooks/useCards'
import type { BarcodeFormat, WalletCard } from '../types'
import styles from './AddPage.module.css'

type Step = 'capture' | 'review'

const emptyForm: CardFormValues = {
  nickname: '',
  merchant: '',
  number: '',
  color: '#F57C00',
  category: 'Membresía',
}

export function AddPage() {
  const navigate = useNavigate()
  const { save } = useCards()
  const fileRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>('capture')
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>('CODE128')
  const [form, setForm] = useState<CardFormValues>(emptyForm)
  const [showEditDetails, setShowEditDetails] = useState(false)
  const [manualNumber, setManualNumber] = useState('')

  const applyScanResult = useCallback(
    (result: NonNullable<Awaited<ReturnType<typeof decodeFromImageFile>>>) => {
      setBarcodeFormat(result.barcodeFormat)
      setForm((f) => ({
        ...f,
        number: result.text,
        merchant: result.merchant ?? f.merchant,
        nickname: result.nickname ?? f.nickname,
        color: result.theme?.primary ?? result.color ?? f.color,
        theme: result.theme ?? f.theme,
        category: result.category ?? f.category,
      }))
      setShowEditDetails(!(result.merchant && result.nickname))
      setStep('review')
      setScanError(null)
    },
    [],
  )

  const processFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      setScanning(true)
      setScanError(null)
      const url = URL.createObjectURL(file)
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return url
      })

      const result = await decodeFromImageFile(file)
      setScanning(false)

      if (result) {
        applyScanResult(result)
      } else {
        setScanError(
          'No encontramos código ni número en la imagen. Prueba otra foto con buena luz o ingresa el número.',
        )
      }
    },
    [applyScanResult],
  )

  const goManual = () => {
    const num = manualNumber.trim()
    if (!num) {
      setScanError('Escribe el número de membresía.')
      return
    }
    setBarcodeFormat(inferBarcodeFormat(num))
    setForm((f) => ({ ...f, number: num }))
    setShowEditDetails(true)
    setStep('review')
    setScanError(null)
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (!form.nickname.trim() || !form.merchant.trim() || !form.number.trim()) {
      setScanError('Completa apodo, comercio y número.')
      return
    }
    const card: WalletCard = {
      id: newCardId(),
      ...form,
      nickname: form.nickname.trim(),
      merchant: form.merchant.trim(),
      number: form.number.trim(),
      barcodeFormat,
      color: form.theme?.primary ?? form.color,
      theme: form.theme,
      createdAt: Date.now(),
    }
    save(card)
    navigate(`/tarjeta/${card.id}`)
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Agregar tarjeta</h1>

      {step === 'capture' && (
        <section className={styles.capture}>
          <p className={styles.lead}>Fotografía tu membresía o sube una imagen del código de barras.</p>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className={styles.hidden}
            onChange={(e) => void processFile(e.target.files?.[0])}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className={styles.hidden}
            onChange={(e) => void processFile(e.target.files?.[0])}
          />

          <button type="button" className={styles.primary} onClick={() => cameraRef.current?.click()}>
            Tomar foto
          </button>
          <button type="button" className={styles.secondary} onClick={() => fileRef.current?.click()}>
            Subir imagen
          </button>

          {scanning && <p className={styles.status}>Leyendo tarjeta…</p>}
          {scanError && <p className={styles.error}>{scanError}</p>}

          <details className={styles.manualBlock}>
            <summary>Ingresar número manualmente</summary>
            <label className={styles.manualLabel}>
              <span>Número de membresía</span>
              <input
                value={manualNumber}
                onChange={(e) => setManualNumber(e.target.value)}
                placeholder="9500000023906007"
                inputMode="numeric"
              />
            </label>
            <button type="button" className={styles.secondary} onClick={goManual}>
              Continuar sin foto
            </button>
          </details>
        </section>
      )}

      {step === 'review' && (
        <form className={styles.details} onSubmit={handleSave}>
          {previewUrl && (
            <img src={previewUrl} alt="Vista previa de la captura" className={styles.preview} />
          )}

          {!showEditDetails && (
            <div className={styles.summary} role="status">
              <p className={styles.summaryTitle}>Listo para guardar</p>
              <dl className={styles.summaryList}>
                <div>
                  <dt>Comercio</dt>
                  <dd>{form.merchant || '—'}</dd>
                </div>
                <div>
                  <dt>Apodo</dt>
                  <dd>{form.nickname || '—'}</dd>
                </div>
                <div>
                  <dt>Número</dt>
                  <dd className={styles.mono}>{form.number}</dd>
                </div>
              </dl>
            </div>
          )}

          {scanError && <p className={styles.error}>{scanError}</p>}

          {showEditDetails ? (
            <CardForm values={form} onChange={setForm} numberReadOnly={!!form.number} />
          ) : (
            <button
              type="button"
              className={styles.textBtn}
              onClick={() => setShowEditDetails(true)}
            >
              Editar detalles
            </button>
          )}

          <button type="submit" className={styles.primary}>
            Guardar tarjeta
          </button>
          <button
            type="button"
            className={styles.textBtn}
            onClick={() => {
              setStep('capture')
              setShowEditDetails(false)
              setScanError(null)
            }}
          >
            Volver a escanear
          </button>
        </form>
      )}
    </div>
  )
}