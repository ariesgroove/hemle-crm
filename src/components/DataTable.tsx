import { useMemo, type ReactNode } from 'react'

export type DataTableColumn<T> = {
  key: string
  label: string
  sortable?: boolean
  getSortValue?: (row: T) => string | number
  render: (row: T) => ReactNode
}

type DataTableProps<T> = {
  rows: T[]
  columns: DataTableColumn<T>[]
  search: string
  sortKey: string
  sortDirection: 'asc' | 'desc'
  page: number
  pageSize: number
  getSearchText: (row: T) => string
  onSearchChange: (value: string) => void
  onSortChange: (key: string, direction: 'asc' | 'desc') => void
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  emptyTitle?: string
  emptyDescription?: string
  selectable?: boolean
  selectedIds?: Array<string | number>
  getRowId?: (row: T) => string | number
  onSelectionChange?: (ids: Array<string | number>) => void
}

export function DataTable<T>({
  rows,
  columns,
  search,
  sortKey,
  sortDirection,
  page,
  pageSize,
  getSearchText,
  onSearchChange,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  emptyTitle = 'Aucun élément',
  emptyDescription = 'Aucune donnée disponible pour le moment.',
  selectable = false,
  selectedIds = [],
  getRowId,
  onSelectionChange,
}: DataTableProps<T>) {
  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    if (!normalizedSearch) return rows
    return rows.filter((row) => getSearchText(row).toLocaleLowerCase().includes(normalizedSearch))
  }, [getSearchText, rows, search])

  const sortedRows = useMemo(() => {
    const column = columns.find((item) => item.key === sortKey)
    if (!column?.sortable) return filteredRows

    return [...filteredRows].sort((a, b) => {
      const aValue = column.getSortValue ? column.getSortValue(a) : ''
      const bValue = column.getSortValue ? column.getSortValue(b) : ''
      const comparison =
        typeof aValue === 'number' && typeof bValue === 'number'
          ? aValue - bValue
          : String(aValue).localeCompare(String(bValue), 'fr', { sensitivity: 'base' })
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [columns, filteredRows, sortDirection, sortKey])

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const start = (safePage - 1) * pageSize
  const visibleRows = sortedRows.slice(start, start + pageSize)

  function changeSort(column: DataTableColumn<T>) {
    if (!column.sortable) return
    const nextDirection = sortKey === column.key && sortDirection === 'asc' ? 'desc' : 'asc'
    onSortChange(column.key, nextDirection)
  }

  return (
    <section className="data-table" aria-label="Liste des résultats">
      <div className="data-table-toolbar">
        <label>
          <span>Rechercher</span>
          <input
            type="search"
            value={search}
            placeholder="Nom, email, entreprise…"
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
        <label>
          <span>Lignes par page</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </label>
      </div>

      {rows.length === 0 ? (
        <div className="table-state">
          <h2>{emptyTitle}</h2>
          <p>{emptyDescription}</p>
        </div>
      ) : sortedRows.length === 0 ? (
        <div className="table-state">
          <h2>Aucun résultat</h2>
          <p>Modifiez votre recherche pour afficher des clients.</p>
        </div>
      ) : (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {selectable && (
                    <th scope="col">
                      <input
                        type="checkbox"
                        aria-label="Sélectionner tous les résultats de cette page"
                        checked={visibleRows.length > 0 && visibleRows.every((row) =>
                          getRowId ? selectedIds.includes(getRowId(row)) : false,
                        )}
                        onChange={(event) => {
                          if (!getRowId || !onSelectionChange) return
                          const visibleIds = visibleRows.map(getRowId)
                          const next = event.target.checked
                            ? [...new Set([...selectedIds, ...visibleIds])]
                            : selectedIds.filter((id) => !visibleIds.includes(id))
                          onSelectionChange(next)
                        }}
                      />
                    </th>
                  )}
                  {columns.map((column) => (
                    <th key={column.key} scope="col">
                      {column.sortable ? (
                        <button
                          type="button"
                          className="sort-button"
                          onClick={() => changeSort(column)}
                          aria-label={`Trier par ${column.label}`}
                        >
                          {column.label}
                          {sortKey === column.key && (
                            <span aria-hidden="true">
                              {sortDirection === 'asc' ? ' ↑' : ' ↓'}
                            </span>
                          )}
                        </button>
                      ) : (
                        column.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, index) => (
                  <tr key={String((row as { id?: string | number }).id ?? index)}>
                    {selectable && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label="Sélectionner cet élément"
                          checked={getRowId ? selectedIds.includes(getRowId(row)) : false}
                          onChange={(event) => {
                            if (!getRowId || !onSelectionChange) return
                            const id = getRowId(row)
                            onSelectionChange(
                              event.target.checked
                                ? [...selectedIds, id]
                                : selectedIds.filter((selectedId) => selectedId !== id),
                            )
                          }}
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td key={column.key}>{column.render(row)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-pagination">
            <p>
              {sortedRows.length} résultat{sortedRows.length > 1 ? 's' : ''}
            </p>
            <div>
              <button
                type="button"
                onClick={() => onPageChange(safePage - 1)}
                disabled={safePage <= 1}
              >
                Précédent
              </button>
              <span>
                Page {safePage} sur {pageCount}
              </span>
              <button
                type="button"
                onClick={() => onPageChange(safePage + 1)}
                disabled={safePage >= pageCount}
              >
                Suivant
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
