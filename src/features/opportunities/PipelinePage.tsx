import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getClient } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import {
  changeOpportunityStatus,
  initializeOpportunities,
  weightedValue,
} from './opportunityRepository'
import { OPPORTUNITY_STATUSES, type Opportunity, type OpportunityStatus } from './types'
import { CsvExportModal, type CsvColumn } from '../../components/CsvExportModal'

export function PipelinePage() {
  const [searchParams] = useSearchParams()
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [clients, setClients] = useState<Record<number, CrmClient>>({})
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [draggedId, setDraggedId] = useState<number | null>(null)
  const [exportOpen, setExportOpen] = useState(false)

  async function loadPipeline() {
    try {
      const loaded = await initializeOpportunities()
      setOpportunities(loaded)
      const clientMap: Record<number, CrmClient> = {}
      await Promise.all(loaded.map(async (opportunity) => {
        const client = await getClient(opportunity.clientId)
        if (client) clientMap[client.id] = client
      }))
      setClients(clientMap)
      setStatus('ready')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
      setStatus('error')
    }
  }

  function retryLoadPipeline() {
    setStatus('loading')
    setError('')
    void loadPipeline()
  }

  useEffect(() => {
    let cancelled = false
    async function loadInitialPipeline() {
      try {
        const loaded = await initializeOpportunities()
        if (cancelled) return
        setOpportunities(loaded)
        const clientMap: Record<number, CrmClient> = {}
        await Promise.all(loaded.map(async (opportunity) => {
          const client = await getClient(opportunity.clientId)
          if (client) clientMap[client.id] = client
        }))
        if (!cancelled) {
          setClients(clientMap)
          setStatus('ready')
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void loadInitialPipeline()
    return () => {
      cancelled = true
    }
  }, [])

  const totals = useMemo(() => {
    return Object.fromEntries(OPPORTUNITY_STATUSES.map((columnStatus) => {
      const column = opportunities.filter((opportunity) => opportunity.status === columnStatus)
      return [columnStatus, column.reduce((sum, opportunity) => sum + weightedValue(opportunity), 0)]
    })) as Record<OpportunityStatus, number>
  }, [opportunities])

  async function moveOpportunity(opportunity: Opportunity, targetStatus: OpportunityStatus) {
    if (opportunity.status === targetStatus) return
    if (opportunity.status === 'Gagné' || opportunity.status === 'Perdu') {
      setError('Utilisez le bouton Réouvrir sur cette opportunité avant de changer son état.')
      return
    }
    try {
      const updated = await changeOpportunityStatus(opportunity, targetStatus)
      setOpportunities((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
      setError('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Déplacement impossible.')
    }
  }

  async function reopenOpportunity(opportunity: Opportunity) {
    try {
      const updated = await changeOpportunityStatus(opportunity, 'Prospect', true)
      setOpportunities((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Réouverture impossible.')
    }
  }

  if (status === 'loading') {
    return (
      <main className="pipeline-page">
        <h1>Pipeline</h1>
        <div className="table-state" role="status">Chargement du pipeline…</div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="pipeline-page">
        <h1>Pipeline</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger le pipeline</h2>
          <p>{error}</p>
          <button type="button" onClick={retryLoadPipeline}>Réessayer</button>
        </div>
        <CsvExportModal
          open={exportOpen}
          scopeLabel="Toutes les opportunités du pipeline"
          rows={opportunities}
          columns={[
            { key: 'title', label: 'Titre', getValue: (opportunity) => opportunity.title },
            { key: 'status', label: 'État', getValue: (opportunity) => opportunity.status },
            { key: 'amount', label: 'Montant', getValue: (opportunity) => opportunity.amount },
            { key: 'probability', label: 'Probabilité', getValue: (opportunity) => opportunity.probability },
            { key: 'weighted', label: 'Valeur pondérée', getValue: (opportunity) => weightedValue(opportunity) },
            { key: 'dueDate', label: 'Échéance', getValue: (opportunity) => opportunity.dueDate },
          ] satisfies CsvColumn<Opportunity>[]}
          fileName="opportunites-hemle.csv"
          onClose={() => setExportOpen(false)}
        />
      </main>
    )
  }

  return (
    <main className="pipeline-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Commerce</p>
          <h1>Pipeline</h1>
        </div>
        <Link
          className="primary-link"
          to={`/pipeline/nouveau?return=${encodeURIComponent(searchParams.toString())}`}
        >
          Nouvelle opportunité
        </Link>
        <button type="button" className="secondary" onClick={() => setExportOpen(true)}>
          Exporter CSV
        </button>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="kanban" aria-label="Pipeline commercial">
        {OPPORTUNITY_STATUSES.map((columnStatus) => {
          const cards = opportunities.filter((opportunity) => opportunity.status === columnStatus)
          return (
            <section
              className={`kanban-column kanban-${columnStatus.toLocaleLowerCase()}`}
              key={columnStatus}
              aria-labelledby={`column-${columnStatus}`}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                const opportunity = opportunities.find((item) => item.id === draggedId)
                if (opportunity) void moveOpportunity(opportunity, columnStatus)
                setDraggedId(null)
              }}
            >
              <header>
                <h2 id={`column-${columnStatus}`}>{columnStatus}</h2>
                <strong>{totals[columnStatus].toLocaleString('fr-FR', {
                  style: 'currency',
                  currency: 'EUR',
                })}</strong>
              </header>
              <p className="column-count">{cards.length} opportunité{cards.length > 1 ? 's' : ''}</p>
              <div className="kanban-cards">
                {cards.map((opportunity) => {
                  const client = clients[opportunity.clientId]
                  return (
                    <article
                      className="opportunity-card"
                      key={opportunity.id}
                      draggable
                      onDragStart={() => setDraggedId(opportunity.id)}
                      onDragEnd={() => setDraggedId(null)}
                    >
                      <Link to={`/opportunites/${opportunity.id}`}>
                        <strong>{opportunity.title}</strong>
                        <span>{client ? `${client.firstName} ${client.lastName}` : 'Client'}</span>
                      </Link>
                      <dl>
                        <div><dt>Montant</dt><dd>{opportunity.amount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
                        <div><dt>Pondéré</dt><dd>{weightedValue(opportunity).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
                      </dl>
                      <p>Échéance : <time dateTime={opportunity.dueDate}>{new Date(`${opportunity.dueDate}T00:00:00`).toLocaleDateString('fr-FR')}</time></p>
                      {columnStatus === 'Gagné' || columnStatus === 'Perdu' ? (
                        <button type="button" onClick={() => void reopenOpportunity(opportunity)}>
                          Réouvrir
                        </button>
                      ) : (
                        <label>
                          <span>Changer d’état</span>
                          <select
                            value={opportunity.status}
                            onChange={(event) =>
                              void moveOpportunity(opportunity, event.target.value as OpportunityStatus)
                            }
                          >
                            {OPPORTUNITY_STATUSES.filter((item) => item !== 'Gagné' && item !== 'Perdu').map((item) => (
                              <option key={item} value={item}>{item}</option>
                            ))}
                          </select>
                        </label>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </main>
  )
}
