import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '../auth/authStore'
import { initializeOpportunities, weightedValue } from '../opportunities/opportunityRepository'
import { OPPORTUNITY_STATUSES, type Opportunity } from '../opportunities/types'
import { initializeTasks, getTasks } from '../tasks/taskRepository'
import type { Task } from '../tasks/types'

function escapeCsv(value: string | number): string {
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function AnalysesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAuth((state) => state.user)
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [referenceNow] = useState(() => new Date())
  const period = searchParams.get('period') ?? 'all'

  function updatePeriod(value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (!value || value === 'all') next.delete('period')
      else next.set('period', value)
      return next
    })
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [loadedOpportunities, loadedTasks] = await Promise.all([
          initializeOpportunities(),
          initializeTasks().then(() => getTasks()),
        ])
        if (!cancelled) {
          setOpportunities(loadedOpportunities)
          setTasks(loadedTasks)
          setStatus('ready')
        }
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
  }, [])

  const filtered = useMemo(() => {
    if (period === 'all') return opportunities
    const days = period === '30d' ? 30 : period === '90d' ? 90 : 365
    return opportunities.filter((opportunity) => {
      const updated = new Date(opportunity.updatedAt)
      return referenceNow.getTime() - updated.getTime() <= days * 24 * 60 * 60 * 1000
    })
  }, [opportunities, period, referenceNow])

  const distribution = useMemo(
    () => OPPORTUNITY_STATUSES.map((opportunityStatus) => ({
      status: opportunityStatus,
      count: filtered.filter((opportunity) => opportunity.status === opportunityStatus).length,
    })),
    [filtered],
  )
  const totalCount = distribution.reduce((sum, item) => sum + item.count, 0)
  const wonCount = distribution.find((item) => item.status === 'Gagné')?.count ?? 0
  const conversionRate = totalCount > 0 ? wonCount / totalCount * 100 : 0
  const pipelineValue = filtered.reduce((sum, opportunity) => sum + weightedValue(opportunity), 0)
  const today = referenceNow.toISOString().slice(0, 10)
  const overdueTasks = tasks.filter((task) => !task.completed && task.dueDate < today)

  function exportReport() {
    if (user?.role !== 'admin') return
    const rows = [
      ['Indicateur', 'Valeur'],
      ['Opportunités', totalCount],
      ['Valeur pondérée', pipelineValue],
      ['Taux de conversion (%)', conversionRate.toFixed(2)],
      ['Tâches en retard', overdueTasks.length],
      ...distribution.map((item) => [`Opportunités ${item.status}`, item.count]),
    ]
    const csv = rows.map((row) => row.map((value) => escapeCsv(value)).join(',')).join('\r\n')
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `rapport-hemlé-${period}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (status === 'loading') {
    return (
      <main className="analyses-page">
        <h1>Analyses</h1>
        <div className="table-state" role="status">Chargement des analyses…</div>
      </main>
    )
  }
  if (status === 'error') {
    return (
      <main className="analyses-page">
        <h1>Analyses</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger les analyses</h2>
          <p>{error}</p>
          <button type="button" onClick={() => window.location.reload()}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="analyses-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Pilotage</p>
          <h1>Analyses</h1>
        </div>
        <div className="detail-actions">
          <label>
            Période
            <select value={period} onChange={(event) => updatePeriod(event.target.value)}>
              <option value="all">Toutes</option>
              <option value="30d">30 jours</option>
              <option value="90d">90 jours</option>
              <option value="365d">1 an</option>
            </select>
          </label>
          {user?.role === 'admin' && (
            <button type="button" onClick={exportReport}>Exporter le rapport</button>
          )}
        </div>
      </header>

      {user?.role !== 'admin' && (
        <p className="report-restricted">L’export du rapport global est réservé à l’administrateur.</p>
      )}

      <section className="analysis-kpis" aria-label="Indicateurs d’analyse">
        <article><span>Opportunités</span><strong>{totalCount}</strong></article>
        <article><span>Valeur pondérée</span><strong>{pipelineValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</strong></article>
        <article><span>Taux de conversion</span><strong>{conversionRate.toFixed(1)} %</strong></article>
        <article><span>Tâches en retard</span><strong>{overdueTasks.length}</strong></article>
      </section>

      <div className="analysis-grid">
        <section className="chart-card">
          <h2>Répartition des opportunités</h2>
          <div className="bar-chart" role="img" aria-label={distribution.map((item) => `${item.status}: ${item.count}`).join(', ')}>
            {distribution.map((item) => (
              <div className="bar-row" key={item.status}>
                <span>{item.status}</span>
                <div className="bar-track">
                  <span
                    className="bar-fill"
                    style={{ width: `${totalCount > 0 ? item.count / totalCount * 100 : 0}%` }}
                  />
                </div>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
          <table>
            <caption>Alternative textuelle — répartition des opportunités</caption>
            <thead><tr><th>État</th><th>Nombre</th></tr></thead>
            <tbody>
              {distribution.map((item) => (
                <tr key={item.status}><td>{item.status}</td><td>{item.count}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="chart-card">
          <h2>Valeur du pipeline</h2>
          <div className="pipeline-chart" role="img" aria-label={`Valeur pondérée totale du pipeline: ${pipelineValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}`}>
            {distribution.map((item) => {
              const value = filtered
                .filter((opportunity) => opportunity.status === item.status)
                .reduce((sum, opportunity) => sum + weightedValue(opportunity), 0)
              const maxValue = Math.max(
                ...distribution.map((entry) =>
                  filtered
                    .filter((opportunity) => opportunity.status === entry.status)
                    .reduce((sum, opportunity) => sum + weightedValue(opportunity), 0),
                ),
                1,
              )
              return (
                <div className="pipeline-column" key={item.status}>
                  <div
                    className="pipeline-bar"
                    style={{ height: `${value / maxValue * 180}px` }}
                    title={`${item.status}: ${value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}`}
                  />
                  <span>{item.status}</span>
                  <strong>{value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}</strong>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </main>
  )
}
