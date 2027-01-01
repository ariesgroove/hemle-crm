import { db, ensureMinimumId, nextAvailableId } from '../../lib/db'
import { getClient, initializeClients } from '../clients/clientRepository'
import type { Opportunity, OpportunityHistory, OpportunityStatus } from './types'
import { addHistoryEntry } from '../history/historyRepository'

type Cart = {
  id: number
  userId: number
  total: number
}

type CartsResponse = {
  carts: Cart[]
}

export function weightedValue(opportunity: Opportunity): number {
  return opportunity.amount * opportunity.probability / 100
}

export function addHistory(
  opportunity: Opportunity,
  action: string,
  author = 'Utilisateur',
): OpportunityHistory[] {
  return [
    ...opportunity.history,
    {
      id: `${opportunity.id}-${Date.now()}-${opportunity.history.length}`,
      action,
      date: new Date().toISOString(),
      author,
    },
  ]
}

export async function initializeOpportunities(): Promise<Opportunity[]> {
  await initializeClients()
  const initialized = await db.syncState.get('opportunities')
  if (initialized) {
    const highest = await db.opportunities.orderBy('id').last()
    await ensureMinimumId('opportunities', highest?.id ?? 0)
    return db.opportunities.toArray()
  }

  const response = await fetch('https://dummyjson.com/carts?limit=30')
  if (!response.ok) throw new Error(`Chargement impossible (${response.status}).`)
  const data = (await response.json()) as CartsResponse

  const statuses: OpportunityStatus[] = ['Prospect', 'Qualifié', 'Proposition', 'Gagné', 'Perdu']
  const opportunities: Opportunity[] = []

  for (const cart of data.carts) {
    const client = await getClient(cart.userId)
    if (!client) continue
    const index = opportunities.length
    const status = statuses[index % statuses.length]
    const probability = status === 'Gagné' ? 100 : status === 'Perdu' ? 0 : 25 + (index % 4) * 20
    const due = new Date()
    due.setDate(due.getDate() + 7 + (index % 45))
    opportunities.push({
      id: cart.id,
      title: `Affaire ${client.company.name}`,
      clientId: client.id,
      amount: Math.round(cart.total * 100) / 100,
      probability,
      dueDate: due.toISOString().slice(0, 10),
      status,
      owner: 'Commercial',
      notes: `Opportunité issue du panier DummyJSON ${cart.id}.`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [{
        id: `initial-${cart.id}`,
        action: `Créée depuis le panier DummyJSON ${cart.id}`,
        date: new Date().toISOString(),
        author: 'Système',
      }],
    })
  }

  await db.transaction('rw', db.opportunities, db.syncState, async () => {
    await db.opportunities.bulkPut(opportunities)
    await db.syncState.put({
      key: 'opportunities',
      initializedAt: new Date().toISOString(),
    })
  })
  const highest = await db.opportunities.orderBy('id').last()
  await ensureMinimumId('opportunities', highest?.id ?? 0)
  return db.opportunities.toArray()
}

export function getOpportunities(): Promise<Opportunity[]> {
  return db.opportunities.toArray()
}

export function getOpportunity(id: number): Promise<Opportunity | undefined> {
  return db.opportunities.get(id)
}

export function getOpportunitiesByClient(clientId: number): Promise<Opportunity[]> {
  return db.opportunities.where('clientId').equals(clientId).toArray()
}

export async function addOpportunity(
  values: Omit<Opportunity, 'id' | 'history' | 'createdAt' | 'updatedAt'>,
): Promise<Opportunity> {
  const now = new Date().toISOString()
  const opportunity: Opportunity = {
    ...values,
    id: await nextAvailableId('opportunities'),
    createdAt: now,
    updatedAt: now,
    history: [{
      id: `created-${Date.now()}`,
      action: 'Opportunité créée',
      date: now,
      author: 'Utilisateur',
    }],
  }
  await db.opportunities.add(opportunity)
  await addHistoryEntry('opportunity', opportunity.id, 'Opportunité créée')
  return opportunity
}

export async function updateOpportunity(
  opportunity: Opportunity,
  action: string,
  author = 'Utilisateur',
): Promise<Opportunity> {
  const stored = await db.opportunities.get(opportunity.id)
  if (
    stored
    && (stored.status === 'Gagné' || stored.status === 'Perdu')
    && opportunity.status !== stored.status
    && !action.toLocaleLowerCase().includes('réouverte')
  ) {
    throw new Error('Une opportunité Gagné ou Perdu doit être rouverte avant tout changement d’état.')
  }
  const updated: Opportunity = {
    ...opportunity,
    updatedAt: new Date().toISOString(),
    history: addHistory(opportunity, action, author),
  }
  await db.opportunities.put(updated)
  await addHistoryEntry('opportunity', updated.id, action)
  return updated
}

export async function deleteOpportunity(id: number): Promise<void> {
  await ensureMinimumId('opportunities', id)
  await db.opportunities.delete(id)
  await addHistoryEntry('opportunity', id, 'Opportunité supprimée')
}

export async function changeOpportunityStatus(
  opportunity: Opportunity,
  status: OpportunityStatus,
  reopening = false,
): Promise<Opportunity> {
  if ((opportunity.status === 'Gagné' || opportunity.status === 'Perdu') && !reopening) {
    throw new Error('L’opportunité Gagné ou Perdu doit être rouverte explicitement.')
  }
  if (reopening && (opportunity.status !== 'Gagné' && opportunity.status !== 'Perdu')) {
    throw new Error('La réouverture concerne uniquement Gagné ou Perdu.')
  }
  const targetStatus = reopening ? 'Prospect' : status
  const action = reopening
    ? `${opportunity.status} → réouverte en Prospect`
    : `État changé : ${opportunity.status} → ${targetStatus}`
  return updateOpportunity({ ...opportunity, status: targetStatus }, action)
}
