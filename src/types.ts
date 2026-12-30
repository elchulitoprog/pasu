export const CATEGORIES = ['Membresía', 'Descuento', 'Boleto', 'Otro'] as const
export type Category = (typeof CATEGORIES)[number]

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'QR'

export interface WalletCard {
  id: string
  nickname: string
  merchant: string
  number: string
  barcodeFormat: BarcodeFormat
  color: string
  /** Optional second accent for card gradients. */
  secondaryColor?: string
  category: Category
  memberName?: string
  expiresAt?: string
  logoUrl?: string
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
}