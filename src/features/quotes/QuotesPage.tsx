import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '../../components/DataTable'
import { getClient } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import { initializeQuotes, quoteTotals, saveQuote } from './quoteRepository'
import { QUOTE_STATUSES, type Quote, type QuoteStatus } from './types'

export function QuotesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [clients, setClients] = useState<Record<number, CrmClient>>({})
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Array<string | number>>([])
  const [bulkStatus, setBulkStatus] = useState<QuoteStatus>('Envoyé')

  const search = searchParams.get('q') ?? ''
  const statusFilter = searchParams.get('status') ?? ''
  const sortKey = searchParams.get('sort') ?? 'reference'
  const sortDirection = searchParams.get('direction') === 'desc' ? 'desc' : 'asc'
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = [10, 20, 50].includes(Number(searchParams.get('size')))
    ? Number(searchParams.get('size'))
    : 10

  function updateParams(updates: Record<string, string | null>, resetPage = false) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      Object.entries(updates).forEach(([key, value]) => {
        if (!value) next.delete(key)
        else next.set(key, value)
      })
      if (resetPage) next.set('page', '1')
      return next
    })
  }

  async function loadQuotes() {
    setStatus('loading')
    setError('')
    try {
      const loaded = await initializeQuotes()
      setQuotes(loaded)
      const map: Record<number, CrmClient> = {}
      await Promise.all(loaded.map(async (quote) => {
        const client = await getClient(quote.clientId)
        if (client) map[client.id] = client
      }))
      setClients(map)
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
        const loaded = await initializeQuotes()
        if (cancelled) return
        setQuotes(loaded)
        const map: Record<number, CrmClient> = {}
        await Promise.all(loaded.map(async (quote) => {
          const client = await getClient(quote.clientId)
          if (client) map[client.id] = client
        }))
        if (!cancelled) {
          setClients(map)
          setStatus('ready')
        }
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

  const filteredRows = useMemo(
    () => statusFilter ? quotes.filter((quote) => quote.status === statusFilter) : quotes,
    [quotes, statusFilter],
  )

  const columns = useMemo<DataTableColumn<Quote>[]>(
    () => [
      {
        key: 'reference',
        label: 'Référence',
        sortable: true,
        getSortValue: (quote) => quote.reference,
        render: (quote) => <Link to={`/devis/${quote.id}`}><strong>{quote.reference}</strong></Link>,
      },
      {
        key: 'client',
        label: 'Client',
        sortable: true,
        getSortValue: (quote) => {
          const client = clients[quote.clientId]
          return client ? `${client.firstName} ${client.lastName}` : ''
        },
        render: (quote) => {
          const client = clients[quote.clientId]
          return client ? (
            <Link to={`/clients/${client.id}`}>{client.firstName} {client.lastName}</Link>
          ) : 'Client indisponible'
        },
      },
      {
        key: 'status',
        label: 'Statut',
        sortable: true,
        getSortValue: (quote) => quote.status,
        render: (quote) => <span className={`quote-status quote-${quote.status.toLocaleLowerCase()}`}>{quote.status}</span>,
      },
      {
        key: 'total',
        label: 'Montant',
        sortable: true,
        getSortValue: (quote) => quoteTotals(quote.lines).total,
        render: (quote) => quoteTotals(quote.lines).total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }),
      },
      {
        key: 'date',
        label: 'Date',
        sortable: true,
        getSortValue: (quote) => quote.date,
        render: (quote) => new Date(`${quote.date}T00:00:00`).toLocaleDateString('fr-FR'),
      },
    ],
    [clients],
  )

  async function applyBulkStatus() {
    const ids = new Set(selected.map(Number))
    if (ids.size === 0) return
    if (!window.confirm(`Changer le statut de ${ids.size} devis ?`)) return
    const updated = await Promise.all(
      quotes
        .filter((quote) => ids.has(quote.id))
        .map((quote) => saveQuote({ ...quote, status: bulkStatus })),
    )
    const map = new Map(updated.map((quote) => [quote.id, quote]))
    setQuotes((current) => current.map((quote) => map.get(quote.id) ?? quote))
    setSelected([])
  }

  if (status === 'loading') {
    return (
      <main className="quotes-page">
        <h1>Devis</h1>
        <div className="table-state" role="status">Chargement des devis…</div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="quotes-page">
        <h1>Devis</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger les devis</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void loadQuotes()}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="quotes-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Commerce</p>
          <h1>Devis</h1>
        </div>
      </header>

      <div className="quote-toolbar">
        <label>
          <span>Filtrer par statut</span>
          <select
            value={statusFilter}
            onChange={(event) => updateParams({ status: event.target.value || null }, true)}
          >
            <option value="">Tous les statuts</option>
            {QUOTE_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        {selected.length > 0 && (
          <div className="bulk-actions" aria-live="polite">
            <strong>{selected.length} sélectionné{selected.length > 1 ? 's' : ''}</strong>
            <select value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as QuoteStatus)}>
              {QUOTE_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <button type="button" onClick={() => void applyBulkStatus()}>Changer le statut</button>
          </div>
        )}
      </div>

      <DataTable
        rows={filteredRows}
        columns={columns}
        search={search}
        sortKey={sortKey}
        sortDirection={sortDirection}
        page={page}
        pageSize={pageSize}
        getSearchText={(quote) => {
          const client = clients[quote.clientId]
          return [quote.reference, quote.status, client?.firstName, client?.lastName, client?.company.name]
            .filter(Boolean)
            .join(' ')
        }}
        onSearchChange={(value) => updateParams({ q: value || null }, true)}
        onSortChange={(key, direction) =>
          updateParams({ sort: key, direction: direction === 'asc' ? null : 'desc' }, true)
        }
        onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
        onPageSizeChange={(size) => updateParams({ size: String(size) }, true)}
        selectable
        selectedIds={selected}
        getRowId={(quote) => quote.id}
        onSelectionChange={setSelected}
        emptyTitle="Aucun devis"
        emptyDescription="Modifiez les filtres ou créez un devis depuis le catalogue."
      />
    </main>
  )
}
