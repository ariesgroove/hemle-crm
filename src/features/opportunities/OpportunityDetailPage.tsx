import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getClient } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import {
  changeOpportunityStatus,
  getOpportunity,
  weightedValue,
} from './opportunityRepository'
import type { Opportunity } from './types'
import { getTasksByOpportunity } from '../tasks/taskRepository'
import type { Task } from '../tasks/types'
import { MediaManager } from '../media/MediaManager'
import { HistoryList } from '../history/HistoryList'

export function OpportunityDetailPage() {
  const { id } = useParams()
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null)
  const [client, setClient] = useState<CrmClient | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    const opportunityId = Number(id)
    if (!Number.isInteger(opportunityId) || opportunityId < 1) return
    let cancelled = false
    async function load() {
      try {
        const found = await getOpportunity(opportunityId)
        if (cancelled) return
        if (!found) {
          setStatus('missing')
          return
        }
        setOpportunity(found)
        setClient(await getClient(found.clientId) ?? null)
        setTasks(await getTasksByOpportunity(found.id))
        setStatus('ready')
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  async function reopen() {
    if (!opportunity) return
    try {
      setOpportunity(await changeOpportunityStatus(opportunity, 'Prospect', true))
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Réouverture impossible.')
    }
  }

  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId < 1) {
    return (
      <main className="opportunity-detail-page">
        <h1>404 : opportunité introuvable</h1>
        <p>Cet identifiant ne correspond à aucune opportunité.</p>
        <Link to="/pipeline">Retour au pipeline</Link>
      </main>
    )
  }

  if (status === 'loading') {
    return <main className="opportunity-detail-page" role="status">Chargement de l’opportunité…</main>
  }
  if (status === 'missing') {
    return (
      <main className="opportunity-detail-page">
        <h1>404 : opportunité introuvable</h1>
        <p>Cet identifiant ne correspond à aucune opportunité.</p>
        <Link to="/pipeline">Retour au pipeline</Link>
      </main>
    )
  }
  if (status === 'error') {
    return (
      <main className="opportunity-detail-page">
        <h1>Impossible de charger l’opportunité</h1>
        <p role="alert">{error}</p>
        <Link to="/pipeline">Retour au pipeline</Link>
      </main>
    )
  }
  if (!opportunity) return null

  return (
    <main className="opportunity-detail-page">
      <header className="page-header detail-header">
        <div>
          <p className="eyebrow">Fiche opportunité</p>
          <h1>{opportunity.title}</h1>
        </div>
        <div className="detail-actions">
          <Link className="secondary-link" to="/pipeline">Retour au pipeline</Link>
          <Link className="primary-link" to={`/opportunites/${opportunity.id}/modifier`}>
            Modifier
          </Link>
          {(opportunity.status === 'Gagné' || opportunity.status === 'Perdu') && (
            <button type="button" onClick={() => void reopen()}>Réouvrir</button>
          )}
        </div>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="opportunity-detail-card">
        <dl>
          <div>
            <dt>Client</dt>
            <dd>
              {client
                ? <Link to={`/clients/${client.id}`}>{client.firstName} {client.lastName}</Link>
                : 'Client introuvable'}
            </dd>
          </div>
          {client && (
            <div><dt>Entreprise</dt><dd>{client.company.name}</dd></div>
          )}
          <div><dt>Montant</dt><dd>{opportunity.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
          <div><dt>Probabilité</dt><dd>{opportunity.probability} %</dd></div>
          <div><dt>Valeur pondérée</dt><dd>{weightedValue(opportunity).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
          <div><dt>Échéance</dt><dd>{new Date(`${opportunity.dueDate}T00:00:00`).toLocaleDateString('fr-FR')}</dd></div>
          <div><dt>Responsable</dt><dd>{opportunity.owner}</dd></div>
          <div><dt>Statut</dt><dd>{opportunity.status}</dd></div>
        </dl>
        <h2>Notes</h2>
        <p>{opportunity.notes || 'Aucune note.'}</p>
      </section>

      <section className="opportunity-history">
        <h2>Historique</h2>
        {opportunity.history.length === 0 ? (
          <p>Aucun événement.</p>
        ) : (
          <ol>
            {[...opportunity.history].reverse().map((entry) => (
              <li key={entry.id}>
                <strong>{entry.action}</strong>
                <span>{entry.author} — {new Date(entry.date).toLocaleString('fr-FR')}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="opportunity-tasks">
        <h2>Tâches ({tasks.length})</h2>
        {tasks.length === 0 ? (
          <p>Aucune tâche liée à cette opportunité.</p>
        ) : (
          <ul>
            {tasks.map((task) => (
              <li key={task.id}>
                <strong>{task.title}</strong>
                <span>{task.status} · {task.priority}</span>
                <time dateTime={task.dueDate}>{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString('fr-FR')}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
      <MediaManager ownerType="opportunity" ownerId={opportunity.id} />
      <HistoryList ownerType="opportunity" ownerId={opportunity.id} />
    </main>
  )
}
