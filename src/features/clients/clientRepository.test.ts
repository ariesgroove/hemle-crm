import { beforeEach, describe, expect, it } from 'vitest'
import { clearDatabase } from '../../test/testUtils'
import { db } from '../../lib/db'
import {
  addClient,
  deleteClient,
  findDuplicateClient,
  getClient,
  updateClient,
} from './clientRepository'
import type { CrmClient } from './types'
import type { Opportunity } from '../opportunities/types'

const makeClient = (id: number, email = `client${id}@test.fr`): CrmClient => ({
  id,
  firstName: 'Ada',
  lastName: `Test${id}`,
  email,
  phone: '12345678',
  age: 30,
  birthDate: '1995-01-01',
  image: '',
  address: { address: '1 rue Test', city: 'Dakar' },
  company: { name: 'HEMLÉ', title: 'Commerciale' },
})

describe('repository clients', () => {
  beforeEach(async () => {
    await clearDatabase()
  })

  it('ajoute, modifie et persiste un client', async () => {
    const created = await addClient(makeClient(999))
    expect(created.id).toBeGreaterThan(0)

    const modified = await updateClient({ ...created, firstName: 'Grace' })
    expect((await getClient(modified.id))?.firstName).toBe('Grace')
  })

  it('détecte les doublons par email et identité', async () => {
    await db.clients.add(makeClient(1))
    const duplicateEmail = await findDuplicateClient(makeClient(2, 'client1@test.fr'))
    expect(duplicateEmail?.id).toBe(1)

    const duplicateIdentity = await findDuplicateClient({
      ...makeClient(2),
      firstName: 'Ada',
      lastName: 'Test1',
    })
    expect(duplicateIdentity).toBeDefined()
  })

  it('bloque la suppression avec une opportunité non terminale', async () => {
    await db.clients.add(makeClient(1))
    await db.opportunities.add({
      id: 1,
      title: 'Affaire active',
      clientId: 1,
      amount: 1000,
      probability: 50,
      dueDate: '2027-02-01',
      status: 'Qualifié',
      owner: 'Commercial',
      notes: '',
      history: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } satisfies Opportunity)

    await expect(deleteClient(1)).rejects.toThrow(/opportunité/)
    expect(await getClient(1)).toBeDefined()
  })

  it('détache devis et tâches et conserve les opportunités terminales', async () => {
    await db.clients.add(makeClient(1))
    await db.opportunities.add({
      id: 1,
      title: 'Affaire gagnée',
      clientId: 1,
      amount: 100,
      probability: 100,
      dueDate: '2027-02-01',
      status: 'Gagné',
      owner: 'Commercial',
      notes: '',
      history: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } satisfies Opportunity)
    await db.quotes.add({
      id: 1,
      clientId: 1,
      status: 'Brouillon',
      reference: 'DEV-0001',
      date: '2027-01-01',
      validUntil: '2027-02-01',
      lines: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    await db.tasks.add({
      id: 1,
      title: 'Tâche',
      dueDate: '2027-02-01',
      owner: 'Commercial',
      priority: 'Moyenne',
      status: 'À faire',
      completed: false,
      clientId: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [],
    })

    await deleteClient(1)
    expect(await getClient(1)).toBeUndefined()
    expect((await db.quotes.get(1))?.clientId).toBe(0)
    expect((await db.tasks.get(1))?.clientId).toBeUndefined()
    expect((await db.opportunities.get(1))?.clientId).toBe(0)
  })

  it('ne réutilise pas un identifiant supprimé', async () => {
    await db.clients.add(makeClient(1))
    await deleteClient(1)
    const created = await addClient(makeClient(999, 'new@test.fr'))
    expect(created.id).not.toBe(1)
  })
})
