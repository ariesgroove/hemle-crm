import { getClients, initializeClients } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import type { Company } from './types'

export function companyId(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'entreprise'
}

export function companiesFromClients(clients: CrmClient[]): Company[] {
  const grouped = new Map<string, CrmClient[]>()

  clients.forEach((client) => {
    const name = client.company.name.trim()
    if (!name) return
    const id = companyId(name)
    grouped.set(id, [...(grouped.get(id) ?? []), client])
  })

  return [...grouped.entries()].map(([id, contacts]) => ({
    id,
    name: contacts[0].company.name,
    city: contacts[0].address.city,
    contactCount: contacts.length,
    contacts,
  }))
}

export async function initializeCompanies(): Promise<Company[]> {
  await initializeClients()
  return companiesFromClients(await getClients())
}
