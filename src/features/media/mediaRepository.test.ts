import { beforeEach, describe, expect, it } from 'vitest'
import { clearDatabase } from '../../test/testUtils'
import {
  addAttachment,
  MAX_FILE_SIZE,
  MAX_QUOTA,
  getAttachmentQuota,
} from './mediaRepository'

describe('médias', () => {
  beforeEach(async () => clearDatabase())

  it('refuse un fichier vide', async () => {
    const file = new File([], 'vide.pdf', { type: 'application/pdf' })
    await expect(addAttachment('client', 1, file)).rejects.toThrow(/vide/)
  })

  it('refuse un format non autorisé', async () => {
    const file = new File(['test'], 'script.exe', { type: 'application/octet-stream' })
    await expect(addAttachment('client', 1, file)).rejects.toThrow(/Format/)
  })

  it('refuse un fichier supérieur à 10 Mo', async () => {
    const file = new File([new Uint8Array(MAX_FILE_SIZE + 1)], 'grand.pdf', { type: 'application/pdf' })
    await expect(addAttachment('client', 1, file)).rejects.toThrow(/10 Mo/)
  })

  it('refuse un dépassement du quota de 50 Mo', async () => {
    for (let index = 0; index < 6; index += 1) {
      const size = 9 * 1024 * 1024
      const file = new File([new Uint8Array(size)], `fichier-${index}.pdf`, { type: 'application/pdf' })
      if (index < 5) await addAttachment('client', 1, file)
      else await expect(addAttachment('client', 1, file)).rejects.toThrow(/Quota/)
    }
    expect(await getAttachmentQuota('client', 1)).toBeLessThanOrEqual(MAX_QUOTA)
  })
})
