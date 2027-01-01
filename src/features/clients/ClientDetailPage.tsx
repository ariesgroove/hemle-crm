import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAuth } from '../auth/authStore'
import { deleteClient, getClient } from './clientRepository'
import { getOpportunitiesByClient } from '../opportunities/opportunityRepository'
import type { Opportunity } from '../opportunities/types'
import { weightedValue } from '../opportunities/opportunityRepository'
import type { CrmClient } from './types'
import { getQuotesByClient, quoteTotals } from '../quotes/quoteRepository'
import type { Quote } from '../quotes/types'
import { getTasksByClient } from '../tasks/taskRepository'
import type { Task } from '../tasks/types'
import { MediaManager } from '../media/MediaManager'
import { HistoryList } from '../history/HistoryList'

export function ClientDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const user = useAuth((state) => state.user)
  const [client, setClient] = useState<CrmClient | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  const returnQuery = searchParams.get('return')
  const backUrl = returnQuery ? `/clients?${returnQuery}` : '/clients'
  const numericId = Number(id)
  const invalidId = !Number.isInteger(numericId) || numericId < 1
  const activeOpportunities = opportunities.filter(
    (opportunity) => opportunity.status !== 'Gagné' && opportunity.status !== 'Perdu',
  )

  useEffect(() => {
    const clientId = Number(id)
    if (!Number.isInteger(clientId) || clientId < 1) return
    let cancelled = false
    async function load() {
      const found = await getClient(clientId)
      if (cancelled) return
      if (!found) setStatus('missing')
      else {
        setClient(found)
        setOpportunities(await getOpportunitiesByClient(found.id))
        setQuotes(await getQuotesByClient(found.id))
        setTasks(await getTasksByClient(found.id))
        setStatus('ready')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id])

  async function handleDelete() {
    if (!client || user?.role !== 'admin') return
    if (activeOpportunities.length > 0) {
      setError(
        `Suppression impossible : ${activeOpportunities.length} opportunité${activeOpportunities.length > 1 ? 's sont' : ' est'} encore active${activeOpportunities.length > 1 ? 's' : ''}.`
      )
      return
    }
    if (!window.confirm(`Supprimer définitivement ${client.firstName} ${client.lastName} ?`)) return
    setDeleting(true)
    setError('')
    try {
      await deleteClient(client.id)
      navigate(backUrl)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'La suppression a échoué. Réessayez.')
      setDeleting(false)
    }
  }

  if (invalidId) {
    return (
      <main className="client-detail-page">
        <h1>404 : client introuvable</h1>
        <p>Cet identifiant ne correspond à aucun client.</p>
        <Link to={backUrl}>Retour à la liste des clients</Link>
      </main>
    )
  }

  if (status === 'loading') {
    return <main className="client-detail-page" role="status">Chargement de la fiche…</main>
  }

  if (status === 'missing') {
    return (
      <main className="client-detail-page">
        <h1>404 : client introuvable</h1>
        <p>Cet identifiant ne correspond à aucun client.</p>
        <Link to={backUrl}>Retour à la liste des clients</Link>
      </main>
    )
  }

  if (!client) return null

  return (
    <main className="client-detail-page">
      <header className="page-header detail-header">
        <div>
          <p className="eyebrow">Fiche client</p>
          <h1>{client.firstName} {client.lastName}</h1>
        </div>
        <div className="detail-actions">
          <Link className="secondary-link" to={backUrl}>Retour à la liste</Link>
          <Link
            className="primary-link"
            to={`/clients/${client.id}/modifier?return=${encodeURIComponent(returnQuery ?? '')}`}
          >
            Modifier
          </Link>
          {user?.role === 'admin' && (
            <button type="button" className="danger-button" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Suppression…' : 'Supprimer'}
            </button>
          )}
        </div>
      </header>

      {error && <p className="error" role="alert">{error}</p>}
      {activeOpportunities.length > 0 && (
        <aside className="client-delete-blocker" role="alert">
          <strong>Opportunités à résoudre avant suppression</strong>
          <ul>
            {activeOpportunities.map((opportunity) => (
              <li key={opportunity.id}>
                <Link to={`/opportunites/${opportunity.id}`}>
                  {opportunity.title} — {opportunity.status}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <section className="client-detail-card">
        <img src={client.image} alt={`Avatar de ${client.firstName} ${client.lastName}`} />
        <dl>
          <div><dt>E-mail</dt><dd>{client.email}</dd></div>
          <div><dt>Téléphone</dt><dd>{client.phone}</dd></div>
          <div><dt>Âge</dt><dd>{client.age} ans</dd></div>
          <div><dt>Date de naissance</dt><dd>{client.birthDate}</dd></div>
          <div><dt>Adresse</dt><dd>{client.address.address}, {client.address.city}</dd></div>
          <div><dt>Entreprise</dt><dd>{client.company.name}</dd></div>
          <div><dt>Fonction</dt><dd>{client.company.title}</dd></div>
        </dl>
      </section>

      <section className="client-opportunities">
        <h2>Opportunités ({opportunities.length})</h2>
        {opportunities.length === 0 ? (
          <p>Aucune opportunité liée à ce client.</p>
        ) : (
          <ul>
            {opportunities.map((opportunity) => (
              <li key={opportunity.id}>
                <Link to={`/opportunites/${opportunity.id}`}>
                  <strong>{opportunity.title}</strong>
                  <span>{opportunity.status}</span>
                  <span>{weightedValue(opportunity).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} pondérés</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="client-quotes">
        <h2>Devis ({quotes.length})</h2>
        {quotes.length === 0 ? (
          <p>Aucun devis lié à ce client.</p>
        ) : (
          <ul>
            {quotes.map((quote) => (
              <li key={quote.id}>
                <Link to={`/devis/${quote.id}`}>
                  <strong>{quote.reference}</strong>
                  <span>{quote.status}</span>
                  <span>{quoteTotals(quote.lines).total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="client-tasks">
        <h2>Tâches ({tasks.length})</h2>
        {tasks.length === 0 ? (
          <p>Aucune tâche liée à ce client.</p>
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
      <MediaManager ownerType="client" ownerId={client.id} />
      <HistoryList ownerType="client" ownerId={client.id} />
    </main>
  )
}
