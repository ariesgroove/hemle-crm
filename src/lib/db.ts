import Dexie, { type EntityTable } from 'dexie'
import type { CrmClient } from '../features/clients/types'
import type { Opportunity } from '../features/opportunities/types'
import type { Product } from '../features/products/types'
import type { Quote } from '../features/quotes/types'

interface SyncState {
  key: 'users' | 'opportunities' | 'products' | 'quotes'
  initializedAt: string
}

class HemleDatabase extends Dexie {
  clients!: EntityTable<CrmClient, 'id'>
  syncState!: EntityTable<SyncState, 'key'>
  opportunities!: EntityTable<Opportunity, 'id'>
  products!: EntityTable<Product, 'id'>
  quotes!: EntityTable<Quote, 'id'>

  constructor() {
    super('hemle-crm')
    this.version(1).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
    })
    this.version(2).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
      opportunities: 'id, clientId, status, dueDate',
    })
    this.version(3).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
      opportunities: 'id, clientId, status, dueDate',
      products: 'id, title, category, price, stock',
      quotes: 'id, clientId, status, updatedAt',
    })
  }
}

export const db = new HemleDatabase()
