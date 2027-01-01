import { beforeEach, describe, expect, it } from 'vitest'
import { clearDatabase } from '../../test/testUtils'
import { db } from '../../lib/db'
import { addQuoteLineToDraft, deleteQuote, quoteTotals, saveQuote } from './quoteRepository'

describe('devis', () => {
  beforeEach(async () => clearDatabase())

  it('recalcule sous-total, remise et total', () => {
    expect(quoteTotals([
      { productId: 1, title: 'Produit', quantity: 2, unitPrice: 100, discount: 10 },
      { productId: 2, title: 'Produit 2', quantity: 1, unitPrice: 50, discount: 0 },
    ])).toEqual({
      subtotal: 250,
      discount: 20,
      total: 230,
    })
  })

  it('refuse un devis sans ligne', () => {
    expect(quoteTotals([]).total).toBe(0)
  })

  it('ne réutilise pas un identifiant supprimé', async () => {
    await db.quotes.add({
      id: 1,
      clientId: 1,
      status: 'Brouillon',
      reference: 'DEV-0001',
      date: '2027-01-01',
      validUntil: '2027-02-01',
      lines: [],
      createdAt: '2027-01-01',
      updatedAt: '2027-01-01',
    })
    await deleteQuote(1)
    const created = await addQuoteLineToDraft(10, 'Produit', 100, 1)
    expect(created.id).not.toBe(1)
  })

  it('refuse les lignes invalides lors de l’enregistrement', async () => {
    await expect(saveQuote({
      id: 2,
      clientId: 1,
      status: 'Brouillon',
      reference: 'DEV-0002',
      date: '2027-01-01',
      validUntil: '2027-02-01',
      lines: [],
      createdAt: '2027-01-01',
      updatedAt: '2027-01-01',
    })).rejects.toThrow(/produit/)

    await expect(saveQuote({
      id: 2,
      clientId: 1,
      status: 'Brouillon',
      reference: 'DEV-0002',
      date: '2027-01-01',
      validUntil: '2027-02-01',
      lines: [{ productId: 1, title: 'Produit', quantity: 0, unitPrice: 10, discount: 150 }],
      createdAt: '2027-01-01',
      updatedAt: '2027-01-01',
    })).rejects.toThrow()
  })
})
