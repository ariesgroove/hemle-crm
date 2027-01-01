import { useMemo, useState, type ReactNode } from 'react'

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
  tableKey?: string
  allRowIds?: Array<string | number>
  allSelected?: boolean
  onAllSelectedChange?: (selected: boolean) => void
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
  tableKey,
  allRowIds = [],
  allSelected = false,
  onAllSelectedChange,
}: DataTableProps<T>) {
  const [configOpen, setConfigOpen] = useState(false)
  const [hiddenKeys, setHiddenKeys] = useState<string[]>(() => {
    if (!tableKey) return []
    try {
      const stored = JSON.parse(localStorage.getItem(`hemle-table-${tableKey}`) ?? 'null') as
        | { hidden?: string[]; order?: string[] }
        | null
      return stored?.hidden ?? []
    } catch {
      return []
    }
  })
  const [columnOrder, setColumnOrder] = useState<string[]>(() => {
    if (!tableKey) return columns.map((column) => column.key)
    try {
      const stored = JSON.parse(localStorage.getItem(`hemle-table-${tableKey}`) ?? 'null') as
        | { hidden?: string[]; order?: string[] }
        | null
      return stored?.order ?? columns.map((column) => column.key)
    } catch {
      return columns.map((column) => column.key)
    }
  })

  const orderedColumns = useMemo(
    () =>
      [...columnOrder]
        .map((key) => columns.find((column) => column.key === key))
        .filter((column): column is DataTableColumn<T> => Boolean(column))
        .concat(columns.filter((column) => !columnOrder.includes(column.key))),
    [columnOrder, columns],
  )
  const visibleColumns = orderedColumns.filter((column) => !hiddenKeys.includes(column.key))

  function persistConfig(hidden: string[], order: string[]) {
    if (!tableKey) return
    localStorage.setItem(`hemle-table-${tableKey}`, JSON.stringify({ hidden, order }))
  }

  function moveColumn(key: string, offset: number) {
    const current = columnOrder.includes(key)
      ? [...columnOrder]
      : [...columnOrder, ...columns.map((column) => column.key).filter((item) => !columnOrder.includes(item))]
    const index = current.indexOf(key)
    const target = Math.max(0, Math.min(current.length - 1, index + offset))
    if (index === target) return
    current.splice(index, 1)
    current.splice(target, 0, key)
    setColumnOrder(current)
    persistConfig(hiddenKeys, current)
  }
  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    if (!normalizedSearch) return rows
    return rows.filter((row) => getSearchText(row).toLocaleLowerCase().includes(normalizedSearch))
  }, [getSearchText, rows, search])

  const sortedRows = useMemo(() => {
    const column = orderedColumns.find((item) => item.key === sortKey)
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
  }, [orderedColumns, filteredRows, sortDirection, sortKey])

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
        {tableKey && (
          <button
            type="button"
            className="column-config-button"
            aria-expanded={configOpen}
            onClick={() => setConfigOpen((open) => !open)}
          >
            Colonnes
          </button>
        )}
      </div>

      {configOpen && (
        <div className="column-config-panel" aria-label="Configuration des colonnes">
          {orderedColumns.map((column) => (
            <div className="column-config-row" key={column.key}>
              <label>
                <input
                  type="checkbox"
                  checked={!hiddenKeys.includes(column.key)}
                  onChange={(event) => {
                    const nextHidden = event.target.checked
                      ? hiddenKeys.filter((key) => key !== column.key)
                      : [...hiddenKeys, column.key]
                    setHiddenKeys(nextHidden)
                    persistConfig(nextHidden, columnOrder)
                  }}
                />
                {column.label}
              </label>
              <div>
                <button type="button" aria-label={`Monter ${column.label}`} onClick={() => moveColumn(column.key, -1)}>↑</button>
                <button type="button" aria-label={`Descendre ${column.label}`} onClick={() => moveColumn(column.key, 1)}>↓</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectable && allRowIds.length > 0 && (
        <div className="table-selection-bar">
          <label>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={(event) => onAllSelectedChange?.(event.target.checked)}
            />
            Sélectionner tous les {allRowIds.length} résultats filtrés
          </label>
          {allSelected && <strong>Périmètre : tous les résultats filtrés</strong>}
        </div>
      )}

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
                  {visibleColumns.map((column) => (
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
                    {visibleColumns.map((column) => (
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
