export const CATEGORIES = ['Membresía', 'Descuento', 'Boleto', 'Otro'] as const
export type Category = (typeof CATEGORIES)[number]

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'QR'

export interface CardTheme {
  primary: string
  secondary?: string
  text?: string
}

export interface WalletCard {
  id: string
  nickname: string
  merchant: string
  number: string
  barcodeFormat: BarcodeFormat
  color: string
  category: Category
  logoUrl?: string
  theme?: CardTheme
  createdAt: number
}

export const STORAGE_KEY = 'pasu-cards-v1'

export const DEMO_CARD: Omit<WalletCard, 'id' | 'createdAt'> = {
  nickname: 'Monedero Naranja',
  merchant: 'La Comer',
  number: '9500000023906007',
  barcodeFormat: 'CODE128',
  color: '#F57C00',
  category: 'Membresía',
  theme: {
    primary: '#F57C00',
    secondary: '#E65100',
    text: '#faf8f4',
  },
}