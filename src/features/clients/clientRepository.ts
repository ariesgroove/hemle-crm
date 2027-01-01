import { db } from '../../lib/db'
import type { CrmClient } from './types'
import { addHistoryEntry } from '../history/historyRepository'

const API_URL = 'https://dummyjson.com/users?limit=100'

type DummyUsersResponse = {
  users: CrmClient[]
  total: number
}

export async function initializeClients(): Promise<CrmClient[]> {
  const initialized = await db.syncState.get('users')
  if (initialized) return db.clients.toArray()

  const response = await fetch(API_URL)
  if (!response.ok) {
    throw new Error(`Chargement impossible (${response.status}).`)
  }

  const data = (await response.json()) as DummyUsersResponse
  await db.transaction('rw', db.clients, db.syncState, async () => {
    await db.clients.bulkPut(data.users)
    await db.syncState.put({
      key: 'users',
      initializedAt: new Date().toISOString(),
    })
  })

  return db.clients.toArray()
}

export function getClients(): Promise<CrmClient[]> {
  return db.clients.toArray()
}

export function getClient(id: number): Promise<CrmClient | undefined> {
  return db.clients.get(id)
}

export async function addClient(client: Omit<CrmClient, 'id'>): Promise<CrmClient> {
  const highestId = await db.clients.orderBy('id').last()
  const created = { ...client, id: (highestId?.id ?? 0) + 1 }
  await db.clients.add(created)
  await addHistoryEntry('client', created.id, 'Client créé')
  window.dispatchEvent(new CustomEvent('hemle:clients-changed'))
  return created
}

export async function updateClient(client: CrmClient): Promise<CrmClient> {
  await db.clients.put(client)
  await addHistoryEntry('client', client.id, 'Informations du client modifiées')
  window.dispatchEvent(new CustomEvent('hemle:clients-changed'))
  return client
}

export async function deleteClient(id: number): Promise<void> {
  await db.clients.delete(id)
  await addHistoryEntry('client', id, 'Client supprimé')
  window.dispatchEvent(new CustomEvent('hemle:clients-changed'))
}
