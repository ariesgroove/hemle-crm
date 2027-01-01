import { db, ensureMinimumId, nextAvailableId } from '../../lib/db'
import type { CrmClient } from './types'
import { addHistoryEntry } from '../history/historyRepository'

const API_URL = 'https://dummyjson.com/users?limit=100'

type DummyUsersResponse = {
  users: CrmClient[]
  total: number
}

export async function initializeClients(): Promise<CrmClient[]> {
  const initialized = await db.syncState.get('users')
  if (initialized) {
    const highest = await db.clients.orderBy('id').last()
    await ensureMinimumId('clients', highest?.id ?? 0)
    return db.clients.toArray()
  }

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
  const highest = await db.clients.orderBy('id').last()
  await ensureMinimumId('clients', highest?.id ?? 0)

  return db.clients.toArray()
}

export function getClients(): Promise<CrmClient[]> {
  return db.clients.toArray()
}

export function getClient(id: number): Promise<CrmClient | undefined> {
  return db.clients.get(id)
}

export async function addClient(client: Omit<CrmClient, 'id'>): Promise<CrmClient> {
  const duplicate = await findDuplicateClient({ ...client, id: -1 })
  if (duplicate) throw new Error('Un client similaire existe déjà dans cette entreprise.')
  const created = { ...client, id: await nextAvailableId('clients') }
  await db.clients.add(created)
  await addHistoryEntry('client', created.id, 'Client créé')
  window.dispatchEvent(new CustomEvent('hemle:clients-changed'))
  return created
}

export async function updateClient(client: CrmClient): Promise<CrmClient> {
  const duplicate = await findDuplicateClient(client)
  if (duplicate) throw new Error('Un client similaire existe déjà dans cette entreprise.')
  await db.clients.put(client)
  await addHistoryEntry('client', client.id, 'Informations du client modifiées')
  window.dispatchEvent(new CustomEvent('hemle:clients-changed'))
  return client
}

export async function findDuplicateClient(
  client: Pick<CrmClient, 'id' | 'firstName' | 'lastName' | 'email' | 'company'>,
): Promise<CrmClient | undefined> {
  const clients = await db.clients.toArray()
  return clients.find((existing) =>
    existing.id !== client.id
    && (
      existing.email.toLocaleLowerCase() === client.email.toLocaleLowerCase()
      || (
        `${existing.firstName} ${existing.lastName}`.toLocaleLowerCase()
          === `${client.firstName} ${client.lastName}`.toLocaleLowerCase()
        && existing.company.name.toLocaleLowerCase() === client.company.name.toLocaleLowerCase()
      )
    ),
  )
}

export async function deleteClient(id: number): Promise<void> {
  const activeOpportunities = await db.opportunities
    .where('clientId')
    .equals(id)
    .filter((opportunity) => opportunity.status !== 'Gagné' && opportunity.status !== 'Perdu')
    .toArray()

  if (activeOpportunities.length > 0) {
    throw new Error(
      `Suppression impossible : ${activeOpportunities.length} opportunité${activeOpportunities.length > 1 ? 's sont' : ' est'} encore active${activeOpportunities.length > 1 ? 's' : ''}.`,
    )
  }

  await ensureMinimumId('clients', id)

  await db.transaction(
    'rw',
    db.clients,
    db.opportunities,
    db.quotes,
    db.tasks,
    db.history,
    async () => {
      await db.clients.delete(id)
      const terminalOpportunities = await db.opportunities
        .where('clientId')
        .equals(id)
        .toArray()
      await Promise.all(
        terminalOpportunities.map((opportunity) =>
          db.opportunities.put({ ...opportunity, clientId: 0 }),
        ),
      )
      const quotes = await db.quotes.where('clientId').equals(id).toArray()
      await Promise.all(
        quotes.map((quote) => db.quotes.put({ ...quote, clientId: 0 })),
      )
      const tasks = await db.tasks.where('clientId').equals(id).toArray()
      await Promise.all(
        tasks.map((task) => db.tasks.put({ ...task, clientId: undefined })),
      )
      await addHistoryEntry('client', id, 'Client supprimé')
    },
  )
  window.dispatchEvent(new CustomEvent('hemle:clients-changed'))
}
