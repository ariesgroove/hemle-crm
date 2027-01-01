import { db } from '../../lib/db'
import type { Product } from './types'

type ProductsResponse = {
  products: Product[]
  total: number
}

export async function initializeProducts(): Promise<Product[]> {
  const initialized = await db.syncState.get('products')
  if (initialized) return db.products.toArray()

  const response = await fetch('https://dummyjson.com/products?limit=100')
  if (!response.ok) throw new Error(`Chargement impossible (${response.status}).`)
  const data = (await response.json()) as ProductsResponse

  await db.transaction('rw', db.products, db.syncState, async () => {
    await db.products.bulkPut(data.products)
    await db.syncState.put({
      key: 'products',
      initializedAt: new Date().toISOString(),
    })
  })
  return db.products.toArray()
}

export function getProducts(): Promise<Product[]> {
  return db.products.toArray()
}

export function getProduct(id: number): Promise<Product | undefined> {
  return db.products.get(id)
}
