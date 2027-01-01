import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '../../components/DataTable'
import { getClients, initializeClients } from './clientRepository'
import type { CrmClient } from './types'
import { useAuth } from '../auth/authStore'
import { deleteClient, updateClient } from './clientRepository'
import { CsvExportModal, type CsvColumn } from '../../components/CsvExportModal'
import { BulkActionReport, type BulkFailure } from '../../components/BulkActionReport'

export function ClientsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAuth((state) => state.user)
  const [clients, setClients] = useState<CrmClient[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Array<string | number>>([])
  const [allSelected, setAllSelected] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [bulkSuccess, setBulkSuccess] = useState(0)
  const [bulkFailures, setBulkFailures] = useState<BulkFailure[]>([])
  const [bulkBlocked, setBulkBlocked] = useState<BulkFailure[]>([])
  const [retryAction, setRetryAction] = useState<'assign' | 'delete' | null>(null)
  const [retryIds, setRetryIds] = useState<number[]>([])

  const search = searchParams.get('q') ?? ''
  const sortKey = searchParams.get('sort') ?? 'lastName'
  const sortDirection = searchParams.get('direction') === 'desc' ? 'desc' : 'asc'
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = [10, 20, 50].includes(Number(searchParams.get('size')))
    ? Number(searchParams.get('size'))
    : 10
  const listQuery = searchParams.toString()

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = false) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        Object.entries(updates).forEach(([key, value]) => {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        })
        if (resetPage) next.set('page', '1')
        return next
      })
    },
    [setSearchParams],
  )

  async function loadClients() {
    try {
      await initializeClients()
      setClients(await getClients())
      setStatus('ready')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
      setStatus('error')
    }
  }

  function retryLoadClients() {
    setStatus('loading')
    setError('')
    void loadClients()
  }

  useEffect(() => {
    let cancelled = false
    async function loadInitialClients() {
      try {
        await initializeClients()
        const loadedClients = await getClients()
        if (!cancelled) {
          setClients(loadedClients)
          setStatus('ready')
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void loadInitialClients()
    return () => {
      cancelled = true
    }
  }, [])

  const filteredRows = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase()
    if (!normalized) return clients
    return clients.filter((client) =>
      [
        client.firstName,
        client.lastName,
        client.email,
        client.phone,
        client.company.name,
        client.company.title,
        client.address.city,
      ].join(' ').toLocaleLowerCase().includes(normalized),
    )
  }, [clients, search])

  const exportRows = useMemo(
    () => allSelected
      ? filteredRows
      : selected.length > 0
        ? clients.filter((client) => selected.includes(client.id))
        : filteredRows,
    [allSelected, clients, filteredRows, selected],
  )

  const selectedClients = useMemo(
    () =>
      allSelected
        ? filteredRows
        : clients.filter((client) => selected.includes(client.id)),
    [allSelected, clients, filteredRows, selected],
  )

  async function runClientBulk(action: 'assign' | 'delete', retryIds?: number[]) {
    if (selectedClients.length === 0 && !retryIds) return
    const targets = retryIds
      ? clients.filter((client) => retryIds.includes(client.id))
      : selectedClients

    if (action === 'delete' && user?.role !== 'admin') {
      setBulkBlocked(targets.map((client) => ({
        id: client.id,
        label: `${client.firstName} ${client.lastName}`,
        reason: 'Suppression réservée à l’administrateur.',
      })))
      setBulkFailures([])
      setBulkSuccess(0)
      setRetryAction(null)
      return
    }

    let companyName = ''
    if (action === 'assign') {
      companyName = window.prompt(
        `Changer l’entreprise de ${targets.length} client${targets.length > 1 ? 's' : ''} :`,
        '',
      )?.trim() ?? ''
      if (!companyName) return
      if (!window.confirm(`Changer l’entreprise de ${targets.length} client${targets.length > 1 ? 's' : ''} en « ${companyName} » ?`)) return
    } else if (
      !window.confirm(`Supprimer ${targets.length} client${targets.length > 1 ? 's' : ''} ? Les clients liés à une opportunité active seront bloqués.`)
    ) {
      return
    }

    const failures: BulkFailure[] = []
    const blocked: BulkFailure[] = []
    let successes = 0

    for (const client of targets) {
      try {
        if (action === 'assign') {
          await updateClient({
            ...client,
            company: { ...client.company, name: companyName },
          })
          successes += 1
        } else {
          await deleteClient(client.id)
          successes += 1
        }
      } catch (caught) {
        const reason = caught instanceof Error ? caught.message : 'Échec de l’opération.'
        if (reason.toLocaleLowerCase().includes('opportunité')) {
          blocked.push({
            id: client.id,
            label: `${client.firstName} ${client.lastName}`,
            reason,
          })
        } else {
          failures.push({
            id: client.id,
            label: `${client.firstName} ${client.lastName}`,
            reason,
          })
        }
      }
    }

    setBulkSuccess(successes)
    setBulkFailures(failures)
    setBulkBlocked(blocked)
    setRetryAction(failures.length > 0 ? action : null)
    setRetryIds(failures.map((item) => Number(item.id)))
    if (successes > 0) setClients(await getClients())
    setSelected([])
    setAllSelected(false)
  }

  const columns = useMemo<DataTableColumn<CrmClient>[]>(
    () => [
      {
        key: 'name',
        label: 'Client',
        sortable: true,
        getSortValue: (client) => `${client.lastName} ${client.firstName}`,
        render: (client) => (
          <Link
            className="client-name"
            to={`/clients/${client.id}?return=${encodeURIComponent(listQuery)}`}
          >
            <img src={client.image} alt="" loading="lazy" />
            <span>
              <strong>{client.firstName} {client.lastName}</strong>
              <small>{client.company.title}</small>
            </span>
          </Link>
        ),
      },
      {
        key: 'email',
        label: 'Email',
        sortable: true,
        getSortValue: (client) => client.email,
        render: (client) => <a href={`mailto:${client.email}`}>{client.email}</a>,
      },
      {
        key: 'company',
        label: 'Entreprise',
        sortable: true,
        getSortValue: (client) => client.company.name,
        render: (client) => client.company.name,
      },
      {
        key: 'city',
        label: 'Ville',
        sortable: true,
        getSortValue: (client) => client.address.city,
        render: (client) => client.address.city,
      },
      {
        key: 'age',
        label: 'Âge',
        sortable: true,
        getSortValue: (client) => client.age,
        render: (client) => client.age,
      },
    ],
    [listQuery],
  )

  if (status === 'loading') {
    return (
      <main className="clients-page">
        <h1>Clients</h1>
        <div className="table-state" role="status">Chargement des clients…</div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="clients-page">
        <h1>Clients</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger les clients</h2>
          <p>{error}</p>
          <button type="button" onClick={retryLoadClients}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="clients-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Pilotage</p>
          <h1>Clients</h1>
        </div>
        <Link className="primary-link" to={`/clients/nouveau?return=${encodeURIComponent(listQuery)}`}>
          Nouveau client
        </Link>
      </header>

      {(selectedClients.length > 0 || allSelected) && (
        <div className="bulk-actions-toolbar" aria-live="polite">
          <strong>
            {selectedClients.length} client{selectedClients.length > 1 ? 's sélectionnés' : ' sélectionné'}
          </strong>
          <button type="button" onClick={() => void runClientBulk('assign')}>
            Affecter une entreprise
          </button>
          {user?.role === 'admin' && (
            <button type="button" className="danger-button" onClick={() => void runClientBulk('delete')}>
              Supprimer
            </button>
          )}
          <button type="button" className="secondary" onClick={() => setExportOpen(true)}>
            Exporter CSV
          </button>
        </div>
      )}

      <BulkActionReport
        successCount={bulkSuccess}
        failures={bulkFailures}
        blocked={bulkBlocked}
        onRetryFailures={() => {
          if (retryAction) void runClientBulk(retryAction, retryIds)
        }}
      />

      <CsvExportModal
        open={exportOpen}
        scopeLabel={
          allSelected
            ? 'Tous les résultats filtrés'
            : selected.length > 0
              ? 'Sélection de clients'
              : 'Résultats filtrés'
        }
        rows={exportRows}
        columns={[
          { key: 'name', label: 'Nom', getValue: (client) => `${client.firstName} ${client.lastName}` },
          { key: 'email', label: 'Email', getValue: (client) => client.email },
          { key: 'phone', label: 'Téléphone', getValue: (client) => client.phone },
          { key: 'company', label: 'Entreprise', getValue: (client) => client.company.name },
          { key: 'city', label: 'Ville', getValue: (client) => client.address.city },
        ] satisfies CsvColumn<CrmClient>[]}
        fileName="clients-hemle.csv"
        onClose={() => setExportOpen(false)}
      />

      <DataTable
        rows={clients}
        tableKey="clients"
        columns={columns}
        search={search}
        sortKey={sortKey}
        sortDirection={sortDirection}
        page={page}
        pageSize={pageSize}
        getSearchText={(client) =>
          [
            client.firstName,
            client.lastName,
            client.email,
            client.phone,
            client.company.name,
            client.company.title,
            client.address.city,
          ].join(' ')
        }
        onSearchChange={(value) => updateParams({ q: value || null }, true)}
        onSortChange={(key, direction) =>
          updateParams({ sort: key, direction: direction === 'asc' ? null : 'desc' }, true)
        }
        onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
        onPageSizeChange={(size) => updateParams({ size: String(size) }, true)}
        selectable
        selectedIds={selected}
        getRowId={(client) => client.id}
        onSelectionChange={setSelected}
        allRowIds={filteredRows.map((client) => client.id)}
        allSelected={allSelected}
        onAllSelectedChange={(selectedAll) => {
          setAllSelected(selectedAll)
          setSelected(selectedAll ? filteredRows.map((client) => client.id) : [])
        }}
        emptyTitle="Aucun client"
        emptyDescription="Chargez les données ou ajoutez un client."
      />
    </main>
  )
}
