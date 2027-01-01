import { db } from '../../lib/db'
import type { HistoryEntry } from './types'

export async function addHistoryEntry(
  ownerType: HistoryEntry['ownerType'],
  ownerId: HistoryEntry['ownerId'],
  action: string,
  author = 'Utilisateur',
): Promise<HistoryEntry> {
  const entry: HistoryEntry = {
    id: `${ownerType}-${ownerId}-${Date.now()}-${crypto.randomUUID()}`,
    ownerType,
    ownerId,
    action,
    date: new Date().toISOString(),
    author,
  }
  await db.history.add(entry)
  return entry
}

export function getHistory(
  ownerType: HistoryEntry['ownerType'],
  ownerId: HistoryEntry['ownerId'],
): Promise<HistoryEntry[]> {
  return db.history
    .where('ownerType')
    .equals(ownerType)
    .filter((entry) => String(entry.ownerId) === String(ownerId))
    .sortBy('date')
}
