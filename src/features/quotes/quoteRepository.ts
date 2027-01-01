import { db, ensureMinimumId, nextAvailableId } from '../../lib/db'
import { getClient, initializeClients } from '../clients/clientRepository'
import type { Quote, QuoteLine } from './types'
import { addHistoryEntry } from '../history/historyRepository'

type CartProduct = {
  id: number
  title: string
  price: number
  quantity: number
  discountPercentage: number
}

type Cart = {
  id: number
  userId: number
  products: CartProduct[]
}

type CartsResponse = {
  carts: Cart[]
}

export function quoteTotals(lines: QuoteLine[]) {
  const subtotal = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  )
  const discount = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity * (line.discount / 100),
    0,
  )
  return { subtotal, discount, total: Math.max(0, subtotal - discount) }
}

export async function initializeQuotes(): Promise<Quote[]> {
  await initializeClients()
  const initialized = await db.syncState.get('quotes')
  if (initialized) {
    const highest = await db.quotes.orderBy('id').last()
    await ensureMinimumId('quotes', highest?.id ?? 0)
    return db.quotes.toArray()
  }

  const response = await fetch('https://dummyjson.com/carts?limit=30')
  if (!response.ok) throw new Error(`Chargement impossible (${response.status}).`)
  const data = (await response.json()) as CartsResponse
  const quotes: Quote[] = []

  for (const cart of data.carts) {
    const client = await getClient(cart.userId)
    if (!client || cart.products.length === 0) continue
    const now = new Date()
    const validUntil = new Date(now)
    validUntil.setDate(validUntil.getDate() + 30)
    quotes.push({
      id: cart.id,
      clientId: client.id,
      status: cart.id % 4 === 0 ? 'Accepté' : cart.id % 3 === 0 ? 'Envoyé' : 'Brouillon',
      reference: `DEV-${String(cart.id).padStart(4, '0')}`,
      date: now.toISOString().slice(0, 10),
      validUntil: validUntil.toISOString().slice(0, 10),
      lines: cart.products.map((product) => ({
        productId: product.id,
        title: product.title,
        quantity: product.quantity,
        unitPrice: product.price,
        discount: Math.min(100, Math.max(0, product.discountPercentage)),
      })),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    })
  }

  await db.transaction('rw', db.quotes, db.syncState, async () => {
    await db.quotes.bulkPut(quotes)
    await db.syncState.put({
      key: 'quotes',
      initializedAt: nowIso(),
    })
  })
  const highest = await db.quotes.orderBy('id').last()
  await ensureMinimumId('quotes', highest?.id ?? 0)
  return db.quotes.toArray()
}

function nowIso(): string {
  return new Date().toISOString()
}

export function getQuotes(): Promise<Quote[]> {
  return db.quotes.toArray()
}

export function getQuote(id: number): Promise<Quote | undefined> {
  return db.quotes.get(id)
}

export function getQuotesByClient(clientId: number): Promise<Quote[]> {
  return db.quotes.where('clientId').equals(clientId).toArray()
}

export async function deleteQuote(id: number): Promise<void> {
  await ensureMinimumId('quotes', id)
  await db.quotes.delete(id)
  await addHistoryEntry('quote', id, 'Devis supprimé')
}

export async function saveQuote(quote: Quote): Promise<Quote> {
  if (quote.lines.length === 0) throw new Error('Le devis doit contenir au moins un produit.')
  if (quote.lines.some((line) => line.quantity <= 0)) {
    throw new Error('Chaque quantité doit être supérieure à zéro.')
  }
  if (quote.lines.some((line) => line.discount < 0 || line.discount > 100)) {
    throw new Error('Chaque remise doit être comprise entre 0 et 100 %.')
  }
  const updated = { ...quote, updatedAt: nowIso() }
  await db.quotes.put(updated)
  await addHistoryEntry('quote', updated.id, 'Devis enregistré')
  return updated
}

export async function addQuoteLineToDraft(
  productId: number,
  title: string,
  unitPrice: number,
  clientId: number,
): Promise<Quote> {
  const existingDraft = (await db.quotes.where('status').equals('Brouillon').toArray())
    .find((quote) => quote.clientId === clientId)

  if (existingDraft) {
    const existingLine = existingDraft.lines.find((line) => line.productId === productId)
    const lines = existingLine
      ? existingDraft.lines.map((line) =>
          line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line,
        )
      : [...existingDraft.lines, { productId, title, unitPrice, quantity: 1, discount: 0 }]
    const updated = { ...existingDraft, lines, updatedAt: nowIso() }
    await db.quotes.put(updated)
    await addHistoryEntry('quote', updated.id, 'Produit ajouté au devis')
    return updated
  }

  const id = await nextAvailableId('quotes')
  const now = new Date()
  const validUntil = new Date(now)
  validUntil.setDate(validUntil.getDate() + 30)
  const quote: Quote = {
    id,
    clientId,
    status: 'Brouillon',
    reference: `DEV-${String(id).padStart(4, '0')}`,
    date: now.toISOString().slice(0, 10),
    validUntil: validUntil.toISOString().slice(0, 10),
    lines: [{ productId, title, unitPrice, quantity: 1, discount: 0 }],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  }
  await db.quotes.add(quote)
  await addHistoryEntry('quote', quote.id, 'Devis créé avec une ligne produit')
  return quote
}
