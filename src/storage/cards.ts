import { DEMO_CARD, STORAGE_KEY, type WalletCard } from '../types'

function readRaw(): WalletCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as WalletCard[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function loadCards(): WalletCard[] {
  return readRaw().sort((a, b) => b.createdAt - a.createdAt)
}

export function saveCards(cards: WalletCard[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards))
}

export function getCard(id: string): WalletCard | undefined {
  return readRaw().find((c) => c.id === id)
}

export function upsertCard(card: WalletCard): WalletCard[] {
  const cards = readRaw()
  const idx = cards.findIndex((c) => c.id === card.id)
  if (idx >= 0) cards[idx] = card
  else cards.push(card)
  saveCards(cards)
  return loadCards()
}

export function deleteCard(id: string): WalletCard[] {
  saveCards(readRaw().filter((c) => c.id !== id))
  return loadCards()
}

export function addDemoCard(): WalletCard[] {
  const cards = readRaw()
  if (cards.some((c) => c.number === DEMO_CARD.number)) {
    return loadCards()
  }
  const card: WalletCard = {
    ...DEMO_CARD,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  }
  cards.push(card)
  saveCards(cards)
  return loadCards()
}

export function newCardId(): string {
  return crypto.randomUUID()
}