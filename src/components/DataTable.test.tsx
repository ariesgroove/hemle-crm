import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { DataTable, type DataTableColumn } from './DataTable'

type Row = { id: number; name: string }

describe('DataTable', () => {
  it('filtre la recherche et annonce tous les résultats filtrés', async () => {
    const rows: Row[] = [
      { id: 1, name: 'Ada Dakar' },
      { id: 2, name: 'Grace Thiès' },
    ]
    const columns: DataTableColumn<Row>[] = [
      { key: 'name', label: 'Nom', sortable: true, getSortValue: (row) => row.name, render: (row) => row.name },
    ]

    function TestTable() {
      const [search, setSearch] = useState('')
      return (
        <DataTable
          rows={rows}
          columns={columns}
          search={search}
          sortKey="name"
          sortDirection="asc"
          page={1}
          pageSize={10}
          getSearchText={(row) => row.name}
          onSearchChange={setSearch}
          onSortChange={vi.fn()}
          onPageChange={vi.fn()}
          onPageSizeChange={vi.fn()}
          selectable
          tableKey="test"
          allRowIds={[1, 2]}
          allSelected={false}
          onAllSelectedChange={vi.fn()}
        />
      )
    }

    render(<TestTable />)

    expect(screen.getByText('Ada Dakar')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Grace' } })
    expect(screen.queryByText('Ada Dakar')).not.toBeInTheDocument()
    expect(screen.getByText('Grace Thiès')).toBeInTheDocument()
  })
})
