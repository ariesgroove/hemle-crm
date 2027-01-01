import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '../../components/DataTable'
import { initializeCompanies } from './companyRepository'
import type { Company } from './types'

export function CompaniesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [companies, setCompanies] = useState<Company[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  const search = searchParams.get('q') ?? ''
  const city = searchParams.get('city') ?? ''
  const sortKey = searchParams.get('sort') ?? 'name'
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

  async function loadCompanies() {
    try {
      setStatus('loading')
      setError('')
      setCompanies(await initializeCompanies())
      setStatus('ready')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
      setStatus('error')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function loadInitialCompanies() {
      try {
        const loaded = await initializeCompanies()
        if (!cancelled) {
          setCompanies(loaded)
          setStatus('ready')
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void loadInitialCompanies()
    return () => {
      cancelled = true
    }
  }, [])

  const cities = useMemo(
    () => [...new Set(companies.map((company) => company.city).filter(Boolean))].sort(),
    [companies],
  )
  const visibleCompanies = useMemo(
    () => (city ? companies.filter((company) => company.city === city) : companies),
    [city, companies],
  )

  const columns = useMemo<DataTableColumn<Company>[]>(
    () => [
      {
        key: 'name',
        label: 'Entreprise',
        sortable: true,
        getSortValue: (company) => company.name,
        render: (company) => (
          <Link to={`/entreprises/${company.id}?return=${encodeURIComponent(searchParams.toString())}`}>
            <strong>{company.name}</strong>
          </Link>
        ),
      },
      {
        key: 'city',
        label: 'Ville',
        sortable: true,
        getSortValue: (company) => company.city,
        render: (company) => company.city,
      },
      {
        key: 'contacts',
        label: 'Contacts',
        sortable: true,
        getSortValue: (company) => company.contactCount,
        render: (company) => `${company.contactCount} contact${company.contactCount > 1 ? 's' : ''}`,
      },
    ],
    [searchParams],
  )

  if (status === 'loading') {
    return (
      <main className="companies-page">
        <h1>Entreprises</h1>
        <div className="table-state" role="status">Chargement des entreprises…</div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="companies-page">
        <h1>Entreprises</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger les entreprises</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void loadCompanies()}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="companies-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Clients</p>
          <h1>Entreprises</h1>
        </div>
      </header>

      <div className="company-filter">
        <label>
          <span>Filtrer par ville</span>
          <select
            value={city}
            onChange={(event) => updateParams({ city: event.target.value || null }, true)}
          >
            <option value="">Toutes les villes</option>
            {cities.map((cityName) => (
              <option key={cityName} value={cityName}>{cityName}</option>
            ))}
          </select>
        </label>
      </div>

      <DataTable
        rows={visibleCompanies}
        tableKey="companies"
        columns={columns}
        search={search}
        sortKey={sortKey}
        sortDirection={sortDirection}
        page={page}
        pageSize={pageSize}
        getSearchText={(company) =>
          [company.name, company.city, ...company.contacts.map((contact) => `${contact.firstName} ${contact.lastName}`)].join(' ')
        }
        onSearchChange={(value) => updateParams({ q: value || null }, true)}
        onSortChange={(key, direction) =>
          updateParams({ sort: key, direction: direction === 'asc' ? null : 'desc' }, true)
        }
        onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
        onPageSizeChange={(size) => updateParams({ size: String(size) }, true)}
        emptyTitle="Aucune entreprise"
        emptyDescription="Modifiez vos filtres ou chargez les données clients."
      />
    </main>
  )
}
