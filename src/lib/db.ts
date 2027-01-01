import Dexie, { type EntityTable } from 'dexie'
import type { CrmClient } from '../features/clients/types'
import type { Opportunity } from '../features/opportunities/types'
import type { Product } from '../features/products/types'
import type { Quote } from '../features/quotes/types'
import type { Task } from '../features/tasks/types'
import type { Attachment } from '../features/media/types'
import type { HistoryEntry } from '../features/history/types'

interface IdCounter {
  key: 'clients' | 'opportunities' | 'quotes' | 'tasks'
  value: number
}

interface SyncState {
  key: 'users' | 'opportunities' | 'products' | 'quotes' | 'tasks'
  initializedAt: string
}

class HemleDatabase extends Dexie {
  clients!: EntityTable<CrmClient, 'id'>
  syncState!: EntityTable<SyncState, 'key'>
  opportunities!: EntityTable<Opportunity, 'id'>
  products!: EntityTable<Product, 'id'>
  quotes!: EntityTable<Quote, 'id'>
  tasks!: EntityTable<Task, 'id'>
  attachments!: EntityTable<Attachment, 'id'>
  history!: EntityTable<HistoryEntry, 'id'>
  idCounters!: EntityTable<IdCounter, 'key'>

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
    this.version(4).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
      opportunities: 'id, clientId, status, dueDate',
      products: 'id, title, category, price, stock',
      quotes: 'id, clientId, status, updatedAt',
      tasks: 'id, dueDate, priority, status, owner, clientId, opportunityId',
    })
    this.version(5).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
      opportunities: 'id, clientId, status, dueDate',
      products: 'id, title, category, price, stock',
      quotes: 'id, clientId, status, updatedAt',
      tasks: 'id, dueDate, priority, status, owner, clientId, opportunityId',
      attachments: 'id, ownerType, ownerId, createdAt',
      history: 'id, ownerType, ownerId, date',
    })
    this.version(6).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
      opportunities: 'id, clientId, status, dueDate',
      products: 'id, title, category, price, stock',
      quotes: 'id, clientId, status, updatedAt',
      tasks: 'id, dueDate, priority, status, owner, clientId, opportunityId',
      attachments: 'id, ownerType, ownerId, createdAt',
      history: 'id, ownerType, ownerId, date',
      idCounters: 'key',
    })
  }
}

export const db = new HemleDatabase()

export async function nextAvailableId(
  key: 'clients' | 'opportunities' | 'quotes' | 'tasks',
): Promise<number> {
  return db.transaction('rw', db.idCounters, async () => {
    const counter = await db.idCounters.get(key)
    const next = (counter?.value ?? 0) + 1
    await db.idCounters.put({ key, value: next })
    return next
  })
}

export async function ensureMinimumId(
  key: 'clients' | 'opportunities' | 'quotes' | 'tasks',
  minimum: number,
): Promise<void> {
  await db.transaction('rw', db.idCounters, async () => {
    const counter = await db.idCounters.get(key)
    if (!counter || counter.value < minimum) {
      await db.idCounters.put({ key, value: minimum })
    }
  })
}
