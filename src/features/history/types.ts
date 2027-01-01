export type HistoryEntry = {
  id: string
  ownerType: 'client' | 'opportunity' | 'quote' | 'task'
  ownerId: number | string
  action: string
  date: string
  author: string
}
