import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '../../components/DataTable'
import { getClients, initializeClients } from './clientRepository'
import type { CrmClient } from './types'

export function ClientsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [clients, setClients] = useState<CrmClient[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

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
        emptyTitle="Aucun client"
        emptyDescription="Chargez les données ou ajoutez un client."
      />
    </main>
  )
}
