import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BulkActionReport } from './BulkActionReport'

describe('rapport des actions groupées', () => {
  it('distingue succès, blocages et échecs et reprend les échecs', async () => {
    const retry = vi.fn()
    render(
      <BulkActionReport
        successCount={2}
        blocked={[{ id: 3, label: 'Client A', reason: 'Opportunité active' }]}
        failures={[{ id: 4, label: 'Client B', reason: 'Réseau indisponible' }]}
        onRetryFailures={retry}
      />,
    )
    expect(screen.getByText(/2/)).toBeInTheDocument()
    expect(screen.getByText(/Opportunité active/)).toBeInTheDocument()
    expect(screen.getByText(/Réseau indisponible/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Relancer les échecs' }))
    expect(retry).toHaveBeenCalledOnce()
  })
})
