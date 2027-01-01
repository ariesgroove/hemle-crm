export function RouteFallback({ compact = false }: { compact?: boolean }) {
  return (
    <main className={compact ? 'route-fallback compact' : 'route-fallback'} role="status" aria-live="polite">
      <div className="route-skeleton-header" />
      <div className="route-skeleton-grid">
        <span />
        <span />
        <span />
      </div>
      <p>Chargement de l’écran…</p>
    </main>
  )
}
