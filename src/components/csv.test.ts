import { describe, expect, it } from 'vitest'
import { escapeCsv, escapeFormula } from '../lib/csv'

describe('export CSV', () => {
  it('conserve les accents', () => {
    expect(escapeCsv('Dakar — Société Élodie')).toContain('Élodie')
  })

  it.each(['=SUM(A1:A2)', '+cmd', '-2', '@test'])(
    'neutralise la formule %s',
    (value) => {
      expect(escapeFormula(value)).toBe(`'${value}`)
      expect(escapeCsv(value)).toContain(`"'${value}"`)
    },
  )

  it('échappe les guillemets', () => {
    expect(escapeCsv('Entreprise "Nord"')).toBe('"Entreprise ""Nord"""')
  })
})
