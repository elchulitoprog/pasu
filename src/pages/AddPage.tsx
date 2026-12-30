import { useCallback, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardForm, type CardFormValues } from '../components/CardForm'
import { inferBarcodeFormat } from '../lib/barcode'
import { decodeFromImageFile } from '../lib/scan'
import { newCardId } from '../storage/cards'
import { useCards } from '../hooks/useCards'
import type { BarcodeFormat, WalletCard } from '../types'
import styles from './AddPage.module.css'

type Step = 'capture' | 'details'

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
  const [manualNumber, setManualNumber] = useState('')

  const processFile = useCallback(async (file: File | undefined) => {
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
      setBarcodeFormat(result.barcodeFormat)
      setForm((f) => ({ ...f, number: result.text }))
      setManualNumber(result.text)
      setStep('details')
    } else {
      setScanError('No pudimos leer un código en la imagen. Ingresa el número manualmente.')
      setStep('details')
    }
  }, [])

  const goManual = () => {
    const num = manualNumber.trim() || form.number.trim()
    if (!num) {
      setScanError('Escribe el número de membresía.')
      return
    }
    setBarcodeFormat(inferBarcodeFormat(num))
    setForm((f) => ({ ...f, number: num }))
    setStep('details')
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

          {scanning && <p className={styles.status}>Leyendo código…</p>}

          <div className={styles.manualBlock}>
            <label className={styles.manualLabel}>
              <span>O ingresa el número manualmente</span>
              <input
                value={manualNumber}
                onChange={(e) => setManualNumber(e.target.value)}
                placeholder="9500000023906007"
                inputMode="numeric"
              />
            </label>
            <button type="button" className={styles.secondary} onClick={goManual}>
              Continuar sin escanear
            </button>
          </div>
        </section>
      )}

      {step === 'details' && (
        <form className={styles.details} onSubmit={handleSave}>
          {previewUrl && (
            <img src={previewUrl} alt="Vista previa de la captura" className={styles.preview} />
          )}
          {scanError && <p className={styles.error}>{scanError}</p>}
          <CardForm values={form} onChange={setForm} />
          <button type="submit" className={styles.primary}>
            Guardar tarjeta
          </button>
          <button
            type="button"
            className={styles.textBtn}
            onClick={() => {
              setStep('capture')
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