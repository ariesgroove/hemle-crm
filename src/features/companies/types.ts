import type { CrmClient } from '../clients/types'

export type Company = {
  id: string
  name: string
  city: string
  contactCount: number
  contacts: CrmClient[]
}
