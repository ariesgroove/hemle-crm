export type BulkFailure = {
  id: string | number
  label: string
  reason: string
}

type Props = {
  successCount: number
  failures: BulkFailure[]
  blocked: BulkFailure[]
  onRetryFailures: () => void
  retryLabel?: string
}

export function BulkActionReport({
  successCount,
  failures,
  blocked,
  onRetryFailures,
  retryLabel = 'Relancer les échecs',
}: Props) {
  if (successCount === 0 && failures.length === 0 && blocked.length === 0) return null

  return (
    <section className="bulk-action-report" aria-live="polite">
      {successCount > 0 && (
        <p><strong>{successCount}</strong> élément{successCount > 1 ? 's' : ''} traité{successCount > 1 ? 's' : ''} avec succès.</p>
      )}
      {blocked.length > 0 && (
        <div>
          <strong>{blocked.length} élément{blocked.length > 1 ? 's bloqués' : ' bloqué'} :</strong>
          <ul>
            {blocked.map((item) => (
              <li key={item.id}>{item.label} — {item.reason}</li>
            ))}
          </ul>
        </div>
      )}
      {failures.length > 0 && (
        <div>
          <strong>{failures.length} échec{failures.length > 1 ? 's' : ''} :</strong>
          <ul>
            {failures.map((item) => (
              <li key={item.id}>{item.label} — {item.reason}</li>
            ))}
          </ul>
          <button type="button" onClick={onRetryFailures}>{retryLabel}</button>
        </div>
      )}
    </section>
  )
}
