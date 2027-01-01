import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getClients, initializeClients } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import { getOpportunities, initializeOpportunities, weightedValue } from '../opportunities/opportunityRepository'
import type { Opportunity } from '../opportunities/types'
import { getQuotes, initializeQuotes, quoteTotals } from '../quotes/quoteRepository'
import type { Quote } from '../quotes/types'
import { getTasks, initializeTasks } from '../tasks/taskRepository'
import type { Task } from '../tasks/types'

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [clients, setClients] = useState<CrmClient[]>([])
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [referenceNow] = useState(() => new Date())
  const period = searchParams.get('period') ?? 'all'
  const opportunityStatus = searchParams.get('status') ?? ''

  function updateParam(key: string, value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (!value || value === 'all') next.delete(key)
      else next.set(key, value)
      return next
    })
  }

  async function loadDashboard() {
    setStatus('loading')
    setError('')
    try {
      await initializeClients()
      await initializeOpportunities()
      await initializeQuotes()
      const [loadedClients, loadedOpportunities, loadedQuotes, loadedTasks] = await Promise.all([
        getClients(),
        getOpportunities(),
        getQuotes(),
        initializeTasks().then(() => getTasks()),
      ])
      setClients(loadedClients)
      setOpportunities(loadedOpportunities)
      setQuotes(loadedQuotes)
      setTasks(loadedTasks)
      setStatus('ready')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
      setStatus('error')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function loadInitial() {
      try {
        await initializeClients()
        await initializeOpportunities()
        await initializeQuotes()
        const [
          loadedClients,
          loadedOpportunities,
          loadedQuotes,
          loadedTasks,
        ] = await Promise.all([
          getClients(),
          getOpportunities(),
          getQuotes(),
          initializeTasks().then(() => getTasks()),
        ])
        if (cancelled) return
        setClients(loadedClients)
        setOpportunities(loadedOpportunities)
        setQuotes(loadedQuotes)
        setTasks(loadedTasks)
        setStatus('ready')
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void loadInitial()
    return () => {
      cancelled = true
    }
  }, [])

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opportunity) => {
      if (opportunityStatus && opportunity.status !== opportunityStatus) return false
      if (period === 'all') return true
      const updated = new Date(opportunity.updatedAt)
      const days = period === '30d' ? 30 : period === '90d' ? 90 : 365
      return referenceNow.getTime() - updated.getTime() <= days * 24 * 60 * 60 * 1000
    })
  }, [opportunityStatus, opportunities, period, referenceNow])

  const pipelineValue = filteredOpportunities.reduce((sum, opportunity) => sum + weightedValue(opportunity), 0)
  const quoteValue = quotes.reduce((sum, quote) => sum + quoteTotals(quote.lines).total, 0)
  const today = referenceNow.toISOString().slice(0, 10)
  const overdueTasks = tasks.filter((task) => !task.completed && task.dueDate < today)
  const openTasks = tasks.filter((task) => !task.completed)

  const recentOpportunities = [...filteredOpportunities]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5)
  const recentQuotes = [...quotes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5)

  if (status === 'loading') {
    return (
      <main className="dashboard-page">
        <h1>Tableau de bord</h1>
        <div className="dashboard-skeleton" aria-label="Chargement du tableau de bord">
          <span /><span /><span /><span />
        </div>
      </main>
    )
  }
  if (status === 'error') {
    return (
      <main className="dashboard-page">
        <h1>Tableau de bord</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger le tableau de bord</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void loadDashboard()}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Pilotage</p>
          <h1>Tableau de bord</h1>
        </div>
        <div className="dashboard-filters">
          <label>
            Période
            <select value={period} onChange={(event) => updateParam('period', event.target.value)}>
              <option value="all">Toutes</option>
              <option value="30d">30 jours</option>
              <option value="90d">90 jours</option>
              <option value="365d">1 an</option>
            </select>
          </label>
          <label>
            État
            <select value={opportunityStatus} onChange={(event) => updateParam('status', event.target.value)}>
              <option value="">Tous</option>
              {['Prospect', 'Qualifié', 'Proposition', 'Gagné', 'Perdu'].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="kpi-grid" aria-label="Indicateurs principaux">
        <article><span>Clients</span><strong>{clients.length}</strong></article>
        <article><span>Pipeline pondéré</span><strong>{pipelineValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</strong></article>
        <article><span>Valeur des devis</span><strong>{quoteValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</strong></article>
        <article><span>Tâches ouvertes</span><strong>{openTasks.length}</strong></article>
      </section>

      {overdueTasks.length > 0 && (
        <section className="dashboard-alert" role="alert">
          <strong>{overdueTasks.length} tâche{overdueTasks.length > 1 ? 's' : ''} en retard</strong>
          <Link to="/taches?status=À faire">Voir les tâches</Link>
        </section>
      )}

      <section className="dashboard-actions" aria-label="Actions rapides">
        <Link to="/pipeline/nouveau">Nouvelle opportunité</Link>
        <Link to="/clients/nouveau">Nouveau client</Link>
        <Link to="/produits">Ajouter un produit à un devis</Link>
        <Link to="/taches">Créer ou traiter une tâche</Link>
      </section>

      <div className="dashboard-columns">
        <section>
          <h2>Dossiers récents</h2>
          {recentOpportunities.length === 0 && recentQuotes.length === 0 ? (
            <p>Aucun dossier récent.</p>
          ) : (
            <ul className="recent-list">
              {recentOpportunities.map((opportunity) => (
                <li key={`opportunity-${opportunity.id}`}>
                  <Link to={`/opportunites/${opportunity.id}`}>
                    <strong>{opportunity.title}</strong>
                    <span>Opportunité · {opportunity.status}</span>
                  </Link>
                </li>
              ))}
              {recentQuotes.map((quote) => (
                <li key={`quote-${quote.id}`}>
                  <Link to={`/devis/${quote.id}`}>
                    <strong>{quote.reference}</strong>
                    <span>Devis · {quote.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2>Tâches à traiter</h2>
          {openTasks.length === 0 ? (
            <p>Aucune tâche ouverte.</p>
          ) : (
            <ul className="recent-list">
              {openTasks.slice(0, 5).map((task) => (
                <li key={task.id}>
                  <Link to="/taches">
                    <strong>{task.title}</strong>
                    <span>{task.priority} · {task.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
