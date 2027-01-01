import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearDatabase } from '../../test/testUtils'
import { initializeClients } from './clientRepository'

describe('panne réseau', () => {
  beforeEach(async () => clearDatabase())
  afterEach(() => vi.unstubAllGlobals())

  it('remonte une erreur exploitable si DummyJSON est indisponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('offline')))
    await expect(initializeClients()).rejects.toThrow()
  })
})
