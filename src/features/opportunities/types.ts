export const OPPORTUNITY_STATUSES = [
  'Prospect',
  'Qualifié',
  'Proposition',
  'Gagné',
  'Perdu',
] as const

export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number]

export type OpportunityHistory = {
  id: string
  action: string
  date: string
  author: string
}

export type Opportunity = {
  id: number
  title: string
  clientId: number
  amount: number
  probability: number
  dueDate: string
  status: OpportunityStatus
  owner: string
  notes: string
  history: OpportunityHistory[]
  createdAt: string
  updatedAt: string
}
