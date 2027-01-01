import { beforeEach, describe, expect, it } from 'vitest'
import { clearDatabase } from '../../test/testUtils'
import { db } from '../../lib/db'
import {
  addOpportunity,
  changeOpportunityStatus,
  deleteOpportunity,
  updateOpportunity,
  weightedValue,
} from './opportunityRepository'
import type { Opportunity } from './types'

const opportunity = (overrides: Partial<Opportunity> = {}): Opportunity => ({
  id: 1,
  title: 'Affaire test',
  clientId: 1,
  amount: 2000,
  probability: 25,
  dueDate: '2027-03-01',
  status: 'Qualifié',
  owner: 'Commercial',
  notes: '',
  history: [],
  createdAt: '2027-01-01',
  updatedAt: '2027-01-01',
  ...overrides,
})

describe('pipeline opportunités', () => {
  beforeEach(async () => clearDatabase())

  it('calcule la valeur pondérée', () => {
    expect(weightedValue(opportunity())).toBe(500)
  })

  it('bloque le changement direct depuis Gagné ou Perdu', async () => {
    await db.opportunities.add(opportunity({ status: 'Gagné' }))
    await expect(
      changeOpportunityStatus(await db.opportunities.get(1) as Opportunity, 'Prospect'),
    ).rejects.toThrow(/rouverte/)
  })

  it('permet une réouverture explicite', async () => {
    await db.opportunities.add(opportunity({ status: 'Perdu' }))
    const reopened = await changeOpportunityStatus(
      await db.opportunities.get(1) as Opportunity,
      'Prospect',
      true,
    )
    expect(reopened.status).toBe('Prospect')
  })

  it('bloque updateOpportunity si terminal mais sans réouverture', async () => {
    await db.opportunities.add(opportunity({ status: 'Gagné' }))
    await expect(
      updateOpportunity(opportunity({ status: 'Perdu' }), 'Changement illégal'),
    ).rejects.toThrow(/Gagné ou Perdu/)
  })

  it('ne réutilise pas un identifiant supprimé', async () => {
    await db.opportunities.add(opportunity({ id: 1 }))
    await deleteOpportunity(1)
    const created = await addOpportunity({
      title: 'Nouvelle affaire',
      clientId: 2,
      amount: 300,
      probability: 20,
      dueDate: '2027-04-01',
      status: 'Prospect',
      owner: 'Commercial',
      notes: '',
    })
    expect(created.id).not.toBe(1)
  })
})
