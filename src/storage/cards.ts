import { DEMO_CARD, DEMO_CARDS, STORAGE_KEY, type WalletCard } from '../types'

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
  const now = Date.now()
  let added = false
  for (const template of DEMO_CARDS) {
    if (cards.some((c) => c.number === template.number)) continue
    cards.push({
      ...template,
      id: crypto.randomUUID(),
      createdAt: now - cards.length,
    })
    added = true
  }
  if (!added) {
    if (cards.some((c) => c.number === DEMO_CARD.number)) {
      return loadCards()
    }
    cards.push({
      ...DEMO_CARD,
      id: crypto.randomUUID(),
      createdAt: now,
    })
  }
  saveCards(cards)
  return loadCards()
}

export function newCardId(): string {
  return crypto.randomUUID()
}