import Dexie, { type EntityTable } from 'dexie'
import type { CrmClient } from '../features/clients/types'

interface SyncState {
  key: 'users'
  initializedAt: string
}

class HemleDatabase extends Dexie {
  clients!: EntityTable<CrmClient, 'id'>
  syncState!: EntityTable<SyncState, 'key'>

  constructor() {
    super('hemle-crm')
    this.version(1).stores({
      clients: 'id, firstName, lastName, email, age',
      syncState: 'key',
    })
  }
}

export const db = new HemleDatabase()
