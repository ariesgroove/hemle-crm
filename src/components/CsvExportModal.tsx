import { useMemo, useState } from 'react'

export type CsvColumn<T> = {
  key: string
  label: string
  getValue: (row: T) => string | number
}

type CsvExportModalProps<T> = {
  title?: string
  open: boolean
  scopeLabel: string
  rows: T[]
  columns: CsvColumn<T>[]
  onClose: () => void
  fileName: string
}

function escapeFormula(value: string | number): string {
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return text
}

function escapeCsv(value: string | number): string {
  const text = escapeFormula(value)
  return `"${text.replace(/"/g, '""')}"`
}

export function CsvExportModal<T>({
  title = 'Exporter en CSV',
  open,
  scopeLabel,
  rows,
  columns,
  onClose,
  fileName,
}: CsvExportModalProps<T>) {
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([])
  const [order, setOrder] = useState(columns.map((column) => column.key))

  const orderedColumns = useMemo(
    () =>
      order
        .map((key) => columns.find((column) => column.key === key))
        .filter((column): column is CsvColumn<T> => Boolean(column)),
    [columns, order],
  )
  const selectedColumns = orderedColumns.filter((column) => !hiddenKeys.includes(column.key))

  if (!open) return null

  function moveColumn(key: string, offset: number) {
    const index = order.indexOf(key)
    const target = Math.max(0, Math.min(order.length - 1, index + offset))
    if (index === target) return
    const next = [...order]
    next.splice(index, 1)
    next.splice(target, 0, key)
    setOrder(next)
  }

  function download() {
    const header = selectedColumns.map((column) => escapeCsv(column.label)).join(',')
    const body = rows.map((row) =>
      selectedColumns.map((column) => escapeCsv(column.getValue(row))).join(','),
    ).join('\r\n')
    const csv = `${header}\r\n${body}`
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="csv-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="csv-export-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-close" aria-label="Fermer" onClick={onClose}>×</button>
        <h2 id="csv-export-title">{title}</h2>
        <p><strong>Périmètre :</strong> {scopeLabel}</p>
        <p><strong>Nombre de lignes :</strong> {rows.length}</p>

        <div className="csv-column-list">
          {orderedColumns.map((column) => (
            <div key={column.key}>
              <label>
                <input
                  type="checkbox"
                  checked={!hiddenKeys.includes(column.key)}
                  onChange={(event) => {
                    setHiddenKeys((current) =>
                      event.target.checked
                        ? current.filter((key) => key !== column.key)
                        : [...current, column.key],
                    )
                  }}
                />
                {column.label}
              </label>
              <button type="button" aria-label={`Monter ${column.label}`} onClick={() => moveColumn(column.key, -1)}>↑</button>
              <button type="button" aria-label={`Descendre ${column.label}`} onClick={() => moveColumn(column.key, 1)}>↓</button>
            </div>
          ))}
        </div>

        <div className="csv-preview">
          <h3>Aperçu</h3>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>{selectedColumns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((row, index) => (
                  <tr key={index}>
                    {selectedColumns.map((column) => (
                      <td key={column.key}>{escapeFormula(column.getValue(row))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="secondary" onClick={onClose}>Annuler</button>
          <button type="button" disabled={selectedColumns.length === 0} onClick={download}>Télécharger</button>
        </div>
      </section>
    </div>
  )
}
