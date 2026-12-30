/** Pure OCR/barcode text parsing — testable without images. */

const MEMBERSHIP_LABEL =
  /(?:n[uú]mero\s+de\s+membres[ií]a|n[uú]mero\s+socio|membership\s+(?:number|#|no\.?)|member\s+number|no\.?\s*de\s+socio|nro\.?\s*socio|member\s*(?:id|#)|socio\s*#|membres[ií]a\s*#?|^\s*socio\s*$)/im

const EXPIRY_LABEL =
  /(?:vence|vencimiento|expira|expires?|valid\s+(?:thru|through|until)|fecha\s+de\s+vencimiento)/i

const MEMBER_SINCE_LABEL =
  /(?:miembro\s+desde|member\s+since|socio\s+desde|fecha\s+de\s+alta)/i

const NAME_LABEL =
  /(?:nombre|name|titular|member\s*name|socio)/i

const DIGIT_RUN = /\d{8,20}/g

export type OcrExtraction = {
  membershipNumber?: string
  memberName?: string
  expiresAt?: string
  memberSince?: string
  tier?: string
  merchantKeyword?: string
}

export type NumberCandidate = {
  value: string
  score: number
  reason: string
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export function isReasonableMembershipLength(digits: string): boolean {
  return digits.length >= 10 && digits.length <= 16
}

/** Reject digit runs that are too short or impossibly long for membership cards. */
export function isGarbageDigitRun(digits: string): boolean {
  return digits.length > 16 || digits.length < 8
}

function scoreDigitRun(digits: string, labelProximity: number): number {
  if (isGarbageDigitRun(digits)) return -100
  let score = labelProximity
  if (digits.length >= 10 && digits.length <= 14) score += 40
  else if (digits.length === 16) score += 20
  else if (digits.length === 15) score += 10
  else score -= 20
  return score
}

function numberOnLine(line: string): string | null {
  const runs = line.match(DIGIT_RUN)
  if (!runs?.length) return null
  const candidates = runs
    .map((r) => digitsOnly(r))
    .filter((d) => d.length >= 8 && !isGarbageDigitRun(d))
  if (!candidates.length) return null
  return [...candidates].sort((a, b) => scoreDigitRun(b, 0) - scoreDigitRun(a, 0))[0] ?? null
}

export function extractLabeledMembershipNumber(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (!MEMBERSHIP_LABEL.test(line)) continue
    const sameLine = line.replace(MEMBERSHIP_LABEL, '')
    const fromSame = numberOnLine(sameLine)
    if (fromSame && isReasonableMembershipLength(fromSame)) return fromSame
    const next = lines[i + 1]
    if (next) {
      const fromNext = numberOnLine(next)
      if (fromNext && isReasonableMembershipLength(fromNext)) return fromNext
    }
    const inline = line.match(
      /(?:membres[ií]a|socio|member(?:ship)?|nro\.?|#)\s*[:\-]?\s*(\d{8,16})\b/i,
    )
    if (inline?.[1]) {
      const d = digitsOnly(inline[1])
      if (!isGarbageDigitRun(d) && d.length >= 10) return d
    }
  }
  return null
}

export function rankMembershipCandidates(text: string): NumberCandidate[] {
  const labeled = extractLabeledMembershipNumber(text)
  const candidates: NumberCandidate[] = []
  if (labeled) {
    candidates.push({ value: labeled, score: 120, reason: 'labeled' })
  }

  const lines = text.split(/\r?\n/)
  for (const line of lines) {
    const runs = line.match(DIGIT_RUN) ?? []
    for (const run of runs) {
      const d = digitsOnly(run)
      if (d.length < 10 || isGarbageDigitRun(d)) continue
      const nearLabel = MEMBERSHIP_LABEL.test(line) ? 30 : 0
      const score = scoreDigitRun(d, nearLabel)
      if (score > 0) {
        candidates.push({ value: d, score, reason: nearLabel ? 'line+near-label' : 'line' })
      }
    }
  }

  const seen = new Set<string>()
  return candidates
    .filter((c) => {
      if (seen.has(c.value)) return false
      seen.add(c.value)
      return true
    })
    .sort((a, b) => b.score - a.score)
}

export function pickBestMembershipNumber(text: string): string | null {
  const ranked = rankMembershipCandidates(text)
  return ranked[0]?.value ?? null
}

export function extractExpiry(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const monthNames =
    /(?:ene|enero|feb|febrero|mar|marzo|abr|abril|may|mayo|jun|junio|jul|julio|ago|agosto|sep|septiembre|oct|octubre|nov|noviembre|dic|diciembre|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const next = lines[i + 1] ?? ''
    const labeled = EXPIRY_LABEL.test(line)
    if (!labeled && !monthNames.test(line) && !monthNames.test(next)) continue
    const blob = labeled ? `${line} ${next}` : `${line} ${next}`
    const m =
      blob.match(new RegExp(`${monthNames.source}\\s*\\d{2,4}`, 'i')) ??
      blob.match(/\d{1,2}[/.-]\d{2,4}/) ??
      blob.match(/\d{4}[/.-]\d{1,2}/)
    if (m) {
      return m[0].replace(EXPIRY_LABEL, '').trim()
    }
  }
  return null
}

const SKIP_NAME_LINE =
  /latam|pass|gold|platinum|black|socio|member|saldo|puntos|nro|n[uú]mero|^\d+$/i

function looksLikePersonName(line: string): boolean {
  const t = line.trim()
  if (t.length < 4 || t.length > 48) return false
  if (/^\d/.test(t) || SKIP_NAME_LINE.test(t)) return false
  if (/^[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s'.-]{3,}$/.test(t)) return true
  if (/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+$/.test(t)) return true
  return false
}

export function extractMemberName(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (/nro\.?\s*socio/i.test(line) || MEMBERSHIP_LABEL.test(line)) continue
    if (!NAME_LABEL.test(line)) continue
    const after = line.replace(NAME_LABEL, '').replace(/[:\-]/g, '').trim()
    if (after.length >= 2 && !/^\d+$/.test(after)) return after
    const next = lines[i + 1]
    if (next && next.length >= 2 && !/^\d{6,}$/.test(next) && !MEMBERSHIP_LABEL.test(next)) {
      return next
    }
  }
  for (const line of lines) {
    if (looksLikePersonName(line)) return line
  }
  return null
}

const TIER_WORDS = ['black', 'platinum', 'gold', 'silver', 'elite', 'diamante', 'preferente']

export function extractTier(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  for (const line of lines) {
    for (const tier of TIER_WORDS) {
      const re = new RegExp(`\\b${tier}\\b`, 'i')
      if (re.test(line)) {
        return tier.charAt(0).toUpperCase() + tier.slice(1).toLowerCase()
      }
    }
  }
  return null
}

function extractLabeledDate(text: string, label: RegExp): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (!label.test(line)) continue
    const blob = `${line} ${lines[i + 1] ?? ''}`
    const m =
      blob.match(/\d{1,2}[/.-]\d{2,4}/) ??
      blob.match(/\d{4}[/.-]\d{1,2}/)
    if (m) return m[0]
  }
  return null
}

export function extractMemberSince(text: string): string | null {
  return extractLabeledDate(text, MEMBER_SINCE_LABEL)
}

/** Short MM/YY style date on loyalty screenshots when not labeled as expiry. */
export function extractAmbiguousShortDate(text: string): string | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  for (const line of lines) {
    if (EXPIRY_LABEL.test(line) || MEMBER_SINCE_LABEL.test(line)) continue
    if (MEMBERSHIP_LABEL.test(line)) continue
    const m = line.match(/^\d{1,2}\/\d{2}$/)
    if (m) return m[0]
  }
  return null
}

export type MerchantHint = {
  merchant: string
  nickname: string
  color: string
  secondaryColor?: string
  category: 'Membresía' | 'Descuento' | 'Boleto' | 'Otro'
  brandId?: 'latam' | 'costco' | 'lacomer'
}

type MerchantRule = {
  pattern: RegExp
  weight: number
  hint: MerchantHint | ((text: string) => MerchantHint)
}

const MERCHANT_KEYWORDS: MerchantRule[] = [
  {
    pattern: /latam\s*pass|\blatam\b/i,
    weight: 96,
    hint: (text) => {
      const tier = extractTier(text)
      return {
        merchant: 'LATAM Pass',
        nickname: tier ? `LATAM Pass ${tier}` : 'LATAM Pass',
        color: '#1a0a2e',
        secondaryColor: '#c9a227',
        category: 'Membresía',
        brandId: 'latam',
      }
    },
  },
  {
    pattern: /\bcostco\b|costco\s*wholesale/i,
    weight: 100,
    hint: {
      merchant: 'Costco',
      nickname: 'Costco',
      color: '#003366',
      secondaryColor: '#E4A826',
      category: 'Membresía',
      brandId: 'costco',
    },
  },
  {
    pattern: /monedero\s*naranja/i,
    weight: 90,
    hint: {
      merchant: 'La Comer',
      nickname: 'Monedero Naranja',
      color: '#F57C00',
      category: 'Membresía',
      brandId: 'lacomer',
    },
  },
  {
    pattern: /\bla\s*comer\b|lacomer/i,
    weight: 80,
    hint: {
      merchant: 'La Comer',
      nickname: 'Monedero Naranja',
      color: '#F57C00',
      category: 'Membresía',
      brandId: 'lacomer',
    },
  },
  {
    pattern: /city\s*fresko|fresko/i,
    weight: 70,
    hint: {
      merchant: 'City Fresko',
      nickname: 'City Fresko',
      color: '#E53935',
      category: 'Membresía',
    },
  },
  {
    pattern: /city\s*market/i,
    weight: 70,
    hint: {
      merchant: 'City Market',
      nickname: 'City Market',
      color: '#1E88E5',
      category: 'Membresía',
    },
  },
  {
    pattern: /sumesa/i,
    weight: 70,
    hint: {
      merchant: 'Sumesa',
      nickname: 'Sumesa',
      color: '#43A047',
      category: 'Membresía',
    },
  },
]

export function inferMerchantFromText(text: string): MerchantHint | undefined {
  const normalized = text.toLowerCase()
  let best: { hint: MerchantHint; weight: number } | undefined
  for (const entry of MERCHANT_KEYWORDS) {
    if (!entry.pattern.test(normalized)) continue
    const hint = typeof entry.hint === 'function' ? entry.hint(text) : entry.hint
    if (!best || entry.weight > best.weight) {
      best = { hint, weight: entry.weight }
    }
  }
  return best?.hint
}

export function inferFromOcrText(text: string): OcrExtraction & Partial<MerchantHint> {
  const merchantHint = inferMerchantFromText(text)
  const membershipNumber = pickBestMembershipNumber(text) ?? undefined
  const memberName = extractMemberName(text) ?? undefined
  const tier = extractTier(text) ?? undefined
  let expiresAt = extractExpiry(text) ?? undefined
  let memberSince = extractMemberSince(text) ?? undefined
  if (!expiresAt && !memberSince) {
    const short = extractAmbiguousShortDate(text)
    if (short) memberSince = short
  }
  return {
    membershipNumber,
    memberName,
    expiresAt,
    memberSince,
    tier,
    ...merchantHint,
  }
}

export function shouldPreferOcrNumberOverBarcode(
  barcodeDigits: string,
  ocrNumber: string,
): boolean {
  const b = digitsOnly(barcodeDigits)
  const o = digitsOnly(ocrNumber)
  if (!o || !isReasonableMembershipLength(o)) return false
  if (b === o) return false
  if (isGarbageDigitRun(b) || b.length > 14) return true
  if (isReasonableMembershipLength(o) && (b.length > 14 || !isReasonableMembershipLength(b))) {
    return true
  }
  return false
}