import { useCallback, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CardForm, type CardFormValues } from '../components/CardForm'
import { resolveCardLogo } from '../lib/brands'
import { inferBarcodeFormat } from '../lib/barcode'
import { decodeFromImageFile } from '../lib/scan'
import { newCardId } from '../storage/cards'
import { useCards } from '../hooks/useCards'
import type { BarcodeFormat, BrandId, CardTheme, WalletCard } from '../types'
import styles from './AddPage.module.css'

type Step = 'capture' | 'review'

function blankForm(): CardFormValues {
  return {
    nickname: '',
    merchant: '',
    number: '',
    color: '#212121',
    category: 'Membresía',
    memberName: '',
    expiresAt: '',
    memberSince: '',
    tier: '',
  }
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
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat | undefined>('CODE128')
  const [barcodeOptional, setBarcodeOptional] = useState(false)
  const [scanSource, setScanSource] = useState<'barcode' | 'ocr' | null>(null)
  const [secondaryColor, setSecondaryColor] = useState<string | undefined>()
  const [theme, setTheme] = useState<CardTheme | undefined>()
  const [brandId, setBrandId] = useState<BrandId | undefined>()
  const [logoPreview, setLogoPreview] = useState<string | undefined>()
  const [form, setForm] = useState<CardFormValues>(blankForm)
  const [showEditDetails, setShowEditDetails] = useState(false)
  const [manualNumber, setManualNumber] = useState('')

  const resetForNewCapture = useCallback(() => {
    setForm(blankForm())
    setBarcodeFormat('CODE128')
    setBarcodeOptional(false)
    setScanSource(null)
    setSecondaryColor(undefined)
    setTheme(undefined)
    setBrandId(undefined)
    setLogoPreview(undefined)
    setShowEditDetails(false)
    setScanError(null)
  }, [])

  const applyScanResult = useCallback(
    (result: NonNullable<Awaited<ReturnType<typeof decodeFromImageFile>>>) => {
      setBarcodeFormat(result.barcodeFormat)
      setBarcodeOptional(Boolean(result.barcodeOptional))
      setScanSource(result.source)
      setSecondaryColor(result.secondaryColor)
      setTheme(result.theme)
      setBrandId(result.brandId)
      setLogoPreview(resolveCardLogo({ brandId: result.brandId, logoUrl: result.logoUrl }))
      setForm({
        nickname: result.nickname ?? '',
        merchant: result.merchant ?? '',
        number: result.text,
        color: result.color ?? '#212121',
        category: result.category ?? 'Membresía',
        memberName: result.memberName ?? '',
        expiresAt: result.expiresAt ?? '',
        memberSince: result.memberSince ?? '',
        tier: result.tier ?? '',
        logoUrl: result.logoUrl,
        brandId: result.brandId,
      })
      setShowEditDetails(false)
      setStep('review')
      setScanError(null)
    },
    [],
  )

  const processFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      resetForNewCapture()
      setScanning(true)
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
    [applyScanResult, resetForNewCapture],
  )

  const goManual = () => {
    const num = manualNumber.trim()
    if (!num) {
      setScanError('Escribe el número de membresía.')
      return
    }
    resetForNewCapture()
    setBarcodeFormat(inferBarcodeFormat(num))
    setForm({ ...blankForm(), number: num })
    setShowEditDetails(true)
    setStep('review')
    setScanError(null)
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    const nickname = form.nickname.trim() || form.merchant.trim()
    if (!form.merchant.trim() || !form.number.trim()) {
      setScanError('Completa comercio y número.')
      return
    }
    if (!nickname) {
      setScanError('Falta un apodo o comercio.')
      return
    }
    const card: WalletCard = {
      id: newCardId(),
      nickname,
      merchant: form.merchant.trim(),
      number: form.number.trim(),
      barcodeFormat: barcodeOptional ? undefined : barcodeFormat,
      barcodeOptional,
      color: form.color,
      secondaryColor,
      theme,
      category: form.category,
      memberName: form.memberName?.trim() || undefined,
      expiresAt: form.expiresAt?.trim() || undefined,
      memberSince: form.memberSince?.trim() || undefined,
      tier: form.tier?.trim() || undefined,
      brandId: form.brandId ?? brandId,
      logoUrl: form.logoUrl ?? logoPreview,
      createdAt: Date.now(),
    }
    save(card)
    navigate(`/tarjeta/${card.id}`)
  }

  const hasScanSummary = Boolean(form.number)
  const canQuickSave = Boolean(form.merchant.trim() && form.number.trim())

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

          {scanning && (
            <p className={`${styles.status} ${styles.statusPulse}`}>Leyendo…</p>
          )}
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

          {hasScanSummary && !showEditDetails && (
            <div className={styles.summary} role="status">
              <p className={styles.summaryTitle}>Revisa los datos detectados</p>
              {logoPreview ? (
                <div className={styles.brandPreview}>
                  <img src={logoPreview} alt="" className={styles.brandLogo} />
                  <span>{form.merchant || form.nickname}</span>
                </div>
              ) : null}
              <dl className={styles.summaryList}>
                <div>
                  <dt>Comercio</dt>
                  <dd>{form.merchant || '—'}</dd>
                </div>
                <div>
                  <dt>Apodo</dt>
                  <dd>{form.nickname || form.merchant || '—'}</dd>
                </div>
                <div>
                  <dt>Número</dt>
                  <dd className={styles.mono}>{form.number}</dd>
                </div>
                {form.tier ? (
                  <div>
                    <dt>Nivel</dt>
                    <dd>{form.tier}</dd>
                  </div>
                ) : null}
                {form.memberName ? (
                  <div>
                    <dt>Titular</dt>
                    <dd>{form.memberName}</dd>
                  </div>
                ) : null}
                {form.expiresAt ? (
                  <div>
                    <dt>Vencimiento</dt>
                    <dd>{form.expiresAt}</dd>
                  </div>
                ) : null}
                {form.memberSince ? (
                  <div>
                    <dt>Miembro desde</dt>
                    <dd>{form.memberSince}</dd>
                  </div>
                ) : null}
                {scanSource ? (
                  <div>
                    <dt>Lectura</dt>
                    <dd>
                      {barcodeOptional
                        ? 'Número (sin código de barras)'
                        : barcodeFormat === 'QR'
                          ? 'Código QR'
                          : scanSource === 'barcode'
                            ? 'Código de barras'
                            : 'OCR'}
                    </dd>
                  </div>
                ) : null}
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

          <button type="submit" className={styles.primary} disabled={!canQuickSave}>
            Guardar tarjeta
          </button>
          <button
            type="button"
            className={styles.textBtn}
            onClick={() => {
              setStep('capture')
              resetForNewCapture()
            }}
          >
            Volver a escanear
          </button>
        </form>
      )}
    </div>
  )
}