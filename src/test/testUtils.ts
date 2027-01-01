import { db } from '../lib/db'

export async function clearDatabase() {
  await db.clients.clear()
  await db.opportunities.clear()
  await db.products.clear()
  await db.quotes.clear()
  await db.tasks.clear()
  await db.attachments.clear()
  await db.history.clear()
  await db.syncState.clear()
  await db.idCounters.clear()
  localStorage.clear()
}
