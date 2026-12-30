import { useCallback, useSyncExternalStore } from 'react'
import {
  addDemoCard,
  deleteCard,
  loadCards,
  saveCards,
  upsertCard,
} from '../storage/cards'
import type { WalletCard } from '../types'
import { STORAGE_KEY } from '../types'

let cachedRaw: string | null = null
let cachedCards: WalletCard[] = []

function readSnapshot(): WalletCard[] {
  const raw = localStorage.getItem(STORAGE_KEY) ?? '[]'
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedCards = loadCards()
  }
  return cachedCards
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange)
  window.addEventListener('pasu-storage', onStoreChange)
  return () => {
    window.removeEventListener('storage', onStoreChange)
    window.removeEventListener('pasu-storage', onStoreChange)
  }
}

function notify() {
  cachedRaw = null
  window.dispatchEvent(new Event('pasu-storage'))
}

export function useCards() {
  const cards = useSyncExternalStore(subscribe, readSnapshot, readSnapshot)

  const persist = useCallback((next: WalletCard[]) => {
    saveCards(next)
    notify()
  }, [])

  const save = useCallback((card: WalletCard) => {
    upsertCard(card)
    notify()
  }, [])

  const remove = useCallback((id: string) => {
    deleteCard(id)
    notify()
  }, [])

  const seedDemo = useCallback(() => {
    addDemoCard()
    notify()
  }, [])

  return { cards, persist, save, remove, seedDemo }
}