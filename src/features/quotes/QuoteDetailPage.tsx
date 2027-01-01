import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getClient } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import { getProducts } from '../products/productRepository'
import type { Product } from '../products/types'
import { getQuote, quoteTotals, saveQuote } from './quoteRepository'
import { QUOTE_STATUSES, type Quote, type QuoteLine, type QuoteStatus } from './types'
import { MediaManager } from '../media/MediaManager'
import { HistoryList } from '../history/HistoryList'

export function QuoteDetailPage() {
  const { id } = useParams()
  const numericId = Number(id)
  const invalidId = !Number.isInteger(numericId) || numericId < 1
  const [quote, setQuote] = useState<Quote | null>(null)
  const [client, setClient] = useState<CrmClient | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (invalidId) return
    let cancelled = false
    async function load() {
      try {
        const found = await getQuote(numericId)
        if (cancelled) return
        if (!found) {
          setStatus('missing')
          return
        }
        setQuote(found)
        setClient(await getClient(found.clientId) ?? null)
        setProducts(await getProducts())
        setStatus('ready')
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [invalidId, numericId])

  const totals = useMemo(
    () => quote ? quoteTotals(quote.lines) : { subtotal: 0, discount: 0, total: 0 },
    [quote],
  )

  function updateLine(index: number, updates: Partial<QuoteLine>) {
    setQuote((current) => {
      if (!current) return current
      return {
        ...current,
        lines: current.lines.map((line, lineIndex) =>
          lineIndex === index ? { ...line, ...updates } : line,
        ),
      }
    })
  }

  function removeLine(index: number) {
    setQuote((current) => {
      if (!current) return current
      return {
        ...current,
        lines: current.lines.filter((_, lineIndex) => lineIndex !== index),
      }
    })
  }

  function addLine() {
    const product = products.find((item) => item.stock > 0)
    if (!product) return
    setQuote((current) => current ? {
      ...current,
      lines: [
        ...current.lines,
        { productId: product.id, title: product.title, quantity: 1, unitPrice: product.price, discount: 0 },
      ],
    } : current)
  }

  function changeProduct(index: number, productId: number) {
    const product = products.find((item) => item.id === productId)
    if (!product) return
    updateLine(index, { productId: product.id, title: product.title, unitPrice: product.price })
  }

  async function handleSave() {
    if (!quote) return
    if (quote.lines.length === 0) {
      setError('Le devis doit contenir au moins un produit.')
      return
    }
    if (quote.lines.some((line) => line.quantity <= 0)) {
      setError('Chaque quantité doit être supérieure à zéro.')
      return
    }
    if (quote.lines.some((line) => line.discount < 0 || line.discount > 100)) {
      setError('Chaque remise doit être comprise entre 0 et 100 %.')
      return
    }
    setSaving(true)
    setError('')
    try {
      setQuote(await saveQuote(quote))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  if (invalidId) {
    return (
      <main className="quote-detail-page">
        <h1>404 : devis introuvable</h1>
        <p>Cet identifiant ne correspond à aucun devis.</p>
        <Link to="/devis">Retour à la liste</Link>
      </main>
    )
  }

  if (status === 'loading') {
    return <main className="quote-detail-page" role="status">Chargement du devis…</main>
  }
  if (status === 'missing') {
    return (
      <main className="quote-detail-page">
        <h1>404 : devis introuvable</h1>
        <Link to="/devis">Retour à la liste</Link>
      </main>
    )
  }
  if (status === 'error') {
    return (
      <main className="quote-detail-page">
        <h1>Impossible de charger le devis</h1>
        <p role="alert">{error}</p>
        <Link to="/devis">Retour à la liste</Link>
      </main>
    )
  }
  if (!quote) return null

  return (
    <main className="quote-detail-page">
      <header className="page-header detail-header no-print">
        <div>
          <p className="eyebrow">Devis</p>
          <h1>{quote.reference}</h1>
        </div>
        <div className="detail-actions">
          <Link className="secondary-link" to="/devis">Retour à la liste</Link>
          <button type="button" onClick={() => window.print()}>Aperçu / Imprimer</button>
          <button type="button" disabled={saving} onClick={() => void handleSave()}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </header>

      {error && <p className="error no-print" role="alert">{error}</p>}

      <section className="quote-document">
        <header>
          <div>
            <strong>HEMLÉ</strong>
            <p>Devis commercial</p>
          </div>
          <div>
            <p><strong>Référence :</strong> {quote.reference}</p>
            <p><strong>Date :</strong> {new Date(`${quote.date}T00:00:00`).toLocaleDateString('fr-FR')}</p>
          </div>
        </header>

        <section className="quote-meta no-print">
          <label>
            Client
            {client ? (
              <Link to={`/clients/${client.id}`}>
                {client.firstName} {client.lastName} — {client.company.name}
              </Link>
            ) : 'Client indisponible'}
          </label>
          <label>
            Statut
            <select
              value={quote.status}
              onChange={(event) =>
                setQuote({ ...quote, status: event.target.value as QuoteStatus })
              }
            >
              {QUOTE_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Valable jusqu’au
            <input
              type="date"
              value={quote.validUntil}
              onChange={(event) => setQuote({ ...quote, validUntil: event.target.value })}
            />
          </label>
        </section>

        <section className="quote-lines no-print">
          <h2>Lignes du devis</h2>
          {quote.lines.map((line, index) => (
            <div className="quote-line-editor" key={`${line.productId}-${index}`}>
              <label>
                Produit
                <select
                  value={line.productId}
                  onChange={(event) => changeProduct(index, Number(event.target.value))}
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id} disabled={product.stock <= 0}>
                      {product.title}{product.stock <= 0 ? ' — indisponible' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantité
                <input
                  type="number"
                  min="1"
                  value={line.quantity}
                  onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })}
                />
              </label>
              <label>
                Prix
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={line.unitPrice}
                  onChange={(event) => updateLine(index, { unitPrice: Number(event.target.value) })}
                />
              </label>
              <label>
                Remise %
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={line.discount}
                  onChange={(event) => updateLine(index, { discount: Number(event.target.value) })}
                />
              </label>
              <button type="button" className="remove-line" onClick={() => removeLine(index)}>
                Retirer
              </button>
            </div>
          ))}
          <button type="button" className="secondary" onClick={addLine}>Ajouter une ligne</button>
        </section>

        <div className="print-client">
          <strong>Client</strong>
          <p>{client ? `${client.firstName} ${client.lastName} — ${client.company.name}` : 'Client indisponible'}</p>
        </div>

        <table className="quote-preview-table">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Quantité</th>
              <th>Prix</th>
              <th>Remise</th>
              <th>Total ligne</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line, index) => {
              const lineSubtotal = line.unitPrice * line.quantity
              const lineTotal = lineSubtotal * (1 - line.discount / 100)
              return (
                <tr key={`${line.productId}-${index}`}>
                  <td>{line.title}</td>
                  <td>{line.quantity}</td>
                  <td>{line.unitPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</td>
                  <td>{line.discount} %</td>
                  <td>{lineTotal.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <footer className="quote-totals">
          <dl>
            <div><dt>Sous-total</dt><dd>{totals.subtotal.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
            <div><dt>Remises</dt><dd>- {totals.discount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
            <div><dt>Total</dt><dd>{totals.total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
          </dl>
          <p>Ce montant constitue une simulation de devis, pas une vente encaissée.</p>
        </footer>
      </section>
      <MediaManager ownerType="quote" ownerId={quote.id} />
      <HistoryList ownerType="quote" ownerId={quote.id} />
    </main>
  )
}
