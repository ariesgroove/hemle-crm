import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '../../components/DataTable'
import { getClient } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import { initializeQuotes, quoteTotals, saveQuote } from './quoteRepository'
import { QUOTE_STATUSES, type Quote, type QuoteStatus } from './types'
import { CsvExportModal, type CsvColumn } from '../../components/CsvExportModal'
import { BulkActionReport, type BulkFailure } from '../../components/BulkActionReport'
import { useAuth } from '../auth/authStore'
import { db } from '../../lib/db'

export function QuotesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAuth((state) => state.user)
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [clients, setClients] = useState<Record<number, CrmClient>>({})
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Array<string | number>>([])
  const [bulkStatus, setBulkStatus] = useState<QuoteStatus>('Envoyé')
  const [allSelected, setAllSelected] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [bulkReport, setBulkReport] = useState('')
  const [bulkSuccess, setBulkSuccess] = useState(0)
  const [bulkFailures, setBulkFailures] = useState<BulkFailure[]>([])
  const [bulkBlocked, setBulkBlocked] = useState<BulkFailure[]>([])
  const [retryIds, setRetryIds] = useState<number[]>([])
  const [retryStatus, setRetryStatus] = useState<QuoteStatus | null>(null)
  const [retryAction, setRetryAction] = useState<'status' | 'delete' | null>(null)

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
    const ids = new Set(
      allSelected ? filteredRows.map((quote) => quote.id) : selected.map(Number),
    )
    if (ids.size === 0) return
    if (!window.confirm(`Changer le statut de ${ids.size} devis ?`)) return
    const updated: Quote[] = []
    const failureRows: BulkFailure[] = []
    for (const quote of quotes.filter((item) => ids.has(item.id))) {
      try {
        updated.push(await saveQuote({ ...quote, status: bulkStatus }))
      } catch (caught) {
        failureRows.push({
          id: quote.id,
          label: quote.reference,
          reason: caught instanceof Error ? caught.message : 'Échec de l’enregistrement.',
        })
      }
    }
    const map = new Map(updated.map((quote) => [quote.id, quote]))
    setQuotes((current) => current.map((quote) => map.get(quote.id) ?? quote))
    setSelected([])
    setAllSelected(false)
    setBulkSuccess(updated.length)
    setBulkFailures(failureRows)
    setBulkBlocked([])
    setRetryIds(failureRows.map((item) => Number(item.id)))
    setRetryStatus(failureRows.length > 0 ? bulkStatus : null)
    setRetryAction(failureRows.length > 0 ? 'status' : null)
    setBulkReport('')
  }

  async function applyBulkStatusDirect(nextStatus: QuoteStatus, failureIds?: number[]) {
    const ids = new Set(
      failureIds
        ? failureIds
        : allSelected
          ? filteredRows.map((quote) => quote.id)
          : selected.map(Number),
    )
    if (ids.size === 0) return
    if (!window.confirm(`Changer ${ids.size} devis en « ${nextStatus} » ?`)) return
    const updated: Quote[] = []
    const failureRows: BulkFailure[] = []
    for (const quote of quotes.filter((item) => ids.has(item.id))) {
      try {
        updated.push(await saveQuote({ ...quote, status: nextStatus }))
      } catch (caught) {
        failureRows.push({
          id: quote.id,
          label: quote.reference,
          reason: caught instanceof Error ? caught.message : 'Échec de l’enregistrement.',
        })
      }
    }
    const map = new Map(updated.map((quote) => [quote.id, quote]))
    setQuotes((current) => current.map((quote) => map.get(quote.id) ?? quote))
    setSelected([])
    setAllSelected(false)
    setBulkSuccess(updated.length)
    setBulkFailures(failureRows)
    setBulkBlocked([])
    setRetryIds(failureRows.map((item) => Number(item.id)))
    setRetryStatus(failureRows.length > 0 ? nextStatus : null)
    setRetryAction(failureRows.length > 0 ? 'status' : null)
    setBulkReport('')
  }

  async function deleteSelectedQuotes(failureIds?: number[]) {
    if (user?.role !== 'admin') {
      setBulkBlocked((allSelected ? filteredRows : quotes.filter((quote) => selected.includes(quote.id))).map((quote) => ({
        id: quote.id,
        label: quote.reference,
        reason: 'Suppression réservée à l’administrateur.',
      })))
      return
    }

    const ids = new Set(
      failureIds
        ? failureIds
        : allSelected
          ? filteredRows.map((quote) => quote.id)
          : selected.map(Number),
    )
    if (ids.size === 0) return
    if (!window.confirm(`Supprimer ${ids.size} devis ? Cette opération ne sera pas annulée.`)) return

    const failures: BulkFailure[] = []
    let successes = 0
    for (const quote of quotes.filter((item) => ids.has(item.id))) {
      try {
        await db.quotes.delete(quote.id)
        successes += 1
      } catch (caught) {
        failures.push({
          id: quote.id,
          label: quote.reference,
          reason: caught instanceof Error ? caught.message : 'Échec de la suppression.',
        })
      }
    }
    setQuotes((current) => current.filter((quote) => !ids.has(quote.id) || failures.some((item) => item.id === quote.id)))
    setBulkSuccess(successes)
    setBulkFailures(failures)
    setBulkBlocked([])
    setRetryIds(failures.map((item) => Number(item.id)))
    setRetryStatus(null)
    setRetryAction(failures.length > 0 ? 'delete' : null)
    setSelected([])
    setAllSelected(false)
  }

  const exportRows = useMemo(
    () => allSelected
      ? filteredRows
      : selected.length > 0
        ? quotes.filter((quote) => selected.includes(quote.id))
        : filteredRows,
    [allSelected, filteredRows, quotes, selected],
  )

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

      {bulkReport && <p className="bulk-report" role="status">{bulkReport}</p>}
      <BulkActionReport
        successCount={bulkSuccess}
        failures={bulkFailures}
        blocked={bulkBlocked}
        onRetryFailures={() => {
          if (retryAction === 'status' && retryStatus) {
            void applyBulkStatusDirect(retryStatus, retryIds)
          } else if (retryAction === 'delete') {
            void deleteSelectedQuotes(retryIds)
          }
        }}
      />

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
        {(selected.length > 0 || allSelected) && (
          <div className="bulk-actions" aria-live="polite">
            <strong>{allSelected ? filteredRows.length : selected.length} sélectionné{(allSelected ? filteredRows.length : selected.length) > 1 ? 's' : ''}</strong>
            <select value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as QuoteStatus)}>
              {QUOTE_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <button type="button" onClick={() => void applyBulkStatus()}>Changer le statut</button>
            <button type="button" onClick={() => void applyBulkStatusDirect('Accepté')}>Marquer acceptés</button>
            <button type="button" onClick={() => void applyBulkStatusDirect('Refusé')}>Marquer refusés</button>
            {user?.role === 'admin' && (
              <button type="button" className="danger-button" onClick={() => void deleteSelectedQuotes()}>
                Supprimer
              </button>
            )}
          </div>
        )}
        <button type="button" className="secondary" onClick={() => setExportOpen(true)}>Exporter CSV</button>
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
        tableKey="quotes"
        allRowIds={filteredRows.map((quote) => quote.id)}
        allSelected={allSelected}
        onAllSelectedChange={(selectedAll) => {
          setAllSelected(selectedAll)
          if (selectedAll) setSelected(filteredRows.map((quote) => quote.id))
          else setSelected([])
        }}
        emptyTitle="Aucun devis"
        emptyDescription="Modifiez les filtres ou créez un devis depuis le catalogue."
      />

      <CsvExportModal
        open={exportOpen}
        scopeLabel={
          allSelected
            ? 'Tous les résultats filtrés'
            : selected.length > 0
              ? 'Sélection de la liste'
              : 'Résultats filtrés'
        }
        rows={exportRows}
        columns={[
          { key: 'reference', label: 'Référence', getValue: (quote) => quote.reference },
          { key: 'client', label: 'Client', getValue: (quote) => clients[quote.clientId]
            ? `${clients[quote.clientId].firstName} ${clients[quote.clientId].lastName}`
            : 'Client indisponible' },
          { key: 'status', label: 'Statut', getValue: (quote) => quote.status },
          { key: 'date', label: 'Date', getValue: (quote) => quote.date },
          { key: 'total', label: 'Total', getValue: (quote) => quoteTotals(quote.lines).total },
        ] satisfies CsvColumn<Quote>[]}
        fileName="devis-hemle.csv"
        onClose={() => setExportOpen(false)}
      />
    </main>
  )
}
