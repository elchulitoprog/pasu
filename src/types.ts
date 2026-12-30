export const CATEGORIES = ['Membresía', 'Descuento', 'Boleto', 'Otro'] as const
export type Category = (typeof CATEGORIES)[number]

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'QR'

export interface CardTheme {
  primary: string
  secondary?: string
  text?: string
}

export type BrandId = 'latam' | 'costco' | 'lacomer'

export interface WalletCard {
  id: string
  nickname: string
  merchant: string
  number: string
  /** Omitted when the card is number-only (no scannable barcode on the physical card). */
  barcodeFormat?: BarcodeFormat
  /** When true, detail view shows the number prominently without rendering a barcode. */
  barcodeOptional?: boolean
  color: string
  /** Optional second accent for card gradients. */
  secondaryColor?: string
  theme?: CardTheme
  category: Category
  memberName?: string
  tier?: string
  expiresAt?: string
  memberSince?: string
  brandId?: BrandId
  logoUrl?: string
  createdAt: number
}

export const STORAGE_KEY = 'pasu-cards-v1'

export const DEMO_CARDS: Omit<WalletCard, 'id' | 'createdAt'>[] = [
  {
    nickname: 'LATAM Pass Gold',
    merchant: 'LATAM Pass',
    number: '400001047580',
    barcodeOptional: true,
    color: '#1a0a2e',
    secondaryColor: '#c9a227',
    theme: { primary: '#1a0a2e', secondary: '#c9a227', text: '#faf8f4' },
    category: 'Membresía',
    brandId: 'latam',
    memberName: 'EGOR KOROLEVITCH',
    tier: 'Gold',
    memberSince: '03/28',
  },
  {
    nickname: 'Costco',
    merchant: 'Costco',
    number: '900044931689',
    barcodeFormat: 'CODE128',
    color: '#003366',
    secondaryColor: '#E4A826',
    theme: { primary: '#003366', secondary: '#E4A826', text: '#f5f5f7' },
    category: 'Membresía',
    brandId: 'costco',
    memberName: 'EGOR TEST',
    tier: 'Dorado Ejecutivo',
    expiresAt: 'Mayo 2027',
  },
  {
    nickname: 'Monedero Naranja',
    merchant: 'La Comer',
    number: '9500000023906007',
    barcodeFormat: 'CODE128',
    color: '#F57C00',
    theme: { primary: '#F57C00', secondary: '#E65100', text: '#faf8f4' },
    category: 'Membresía',
    brandId: 'lacomer',
  },
]

export const DEMO_CARD: Omit<WalletCard, 'id' | 'createdAt'> = {
  nickname: 'Monedero Naranja',
  merchant: 'La Comer',
  number: '9500000023906007',
  barcodeFormat: 'CODE128',
  color: '#F57C00',
  category: 'Membresía',
  brandId: 'lacomer',
  theme: {
    primary: '#F57C00',
    secondary: '#E65100',
    text: '#faf8f4',
  },
}