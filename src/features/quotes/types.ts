export const QUOTE_STATUSES = ['Brouillon', 'Envoyé', 'Accepté', 'Refusé'] as const
export type QuoteStatus = (typeof QUOTE_STATUSES)[number]

export type QuoteLine = {
  productId: number
  title: string
  quantity: number
  unitPrice: number
  discount: number
}

export type Quote = {
  id: number
  clientId: number
  status: QuoteStatus
  reference: string
  date: string
  validUntil: string
  lines: QuoteLine[]
  createdAt: string
  updatedAt: string
}
