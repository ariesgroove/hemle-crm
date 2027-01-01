import { useEffect, useState } from 'react'
import { getHistory } from './historyRepository'
import type { HistoryEntry } from './types'

type Props = {
  ownerType: HistoryEntry['ownerType']
  ownerId: number | string
  title?: string
}

export function HistoryList({ ownerType, ownerId, title = 'Historique' }: Props) {
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const loaded = await getHistory(ownerType, ownerId)
        if (!cancelled) setEntries([...loaded].reverse())
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [ownerId, ownerType])

  return (
    <section className="history-list" aria-label={title}>
      <h2>{title}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {entries.length === 0 ? (
        <p>Aucun historique enregistré.</p>
      ) : (
        <ol>
          {entries.map((entry) => (
            <li key={entry.id}>
              <strong>{entry.action}</strong>
              <span>{entry.author} — {new Date(entry.date).toLocaleString('fr-FR')}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
