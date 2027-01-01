import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getClients } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import { addQuoteLineToDraft } from '../quotes/quoteRepository'
import { initializeProducts } from './productRepository'
import type { Product } from './types'

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<Product[]>([])
  const [clients, setClients] = useState<CrmClient[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<Product | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [clientId, setClientId] = useState(0)
  const [adding, setAdding] = useState(false)

  const search = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? ''
  const availability = searchParams.get('availability') ?? ''
  const sort = searchParams.get('sort') ?? 'title'
  const direction = searchParams.get('direction') === 'desc' ? 'desc' : 'asc'
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = [12, 24, 48].includes(Number(searchParams.get('size')))
    ? Number(searchParams.get('size'))
    : 12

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

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const loadedProducts = await initializeProducts()
        const loadedClients = await getClients()
        if (!cancelled) {
          setProducts(loadedProducts)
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
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  async function retry() {
    setStatus('loading')
    setError('')
    try {
      setProducts(await initializeProducts())
      setClients(await getClients())
      setStatus('ready')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
      setStatus('error')
    }
  }

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const rows = products.filter((product) => {
      if (category && product.category !== category) return false
      if (availability === 'available' && product.stock <= 0) return false
      if (availability === 'unavailable' && product.stock > 0) return false
      if (!query) return true
      return [product.title, product.category, product.brand, product.description]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query)
    })
    return [...rows].sort((a, b) => {
      const left = sort === 'price' ? a.price : sort === 'stock' ? a.stock : a.title
      const right = sort === 'price' ? b.price : sort === 'stock' ? b.stock : b.title
      const comparison = typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right), 'fr', { sensitivity: 'base' })
      return direction === 'asc' ? comparison : -comparison
    })
  }, [availability, category, direction, products, search, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  async function addToDraft() {
    if (!selectedProduct || clientId < 1) return
    setAdding(true)
    try {
      await addQuoteLineToDraft(
        selectedProduct.id,
        selectedProduct.title,
        selectedProduct.price,
        clientId,
      )
      setSelectedProduct(null)
      setClientId(0)
    } finally {
      setAdding(false)
    }
  }

  if (status === 'loading') {
    return (
      <main className="products-page">
        <h1>Produits</h1>
        <div className="table-state" role="status">Chargement du catalogue…</div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="products-page">
        <h1>Produits</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger les produits</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void retry()}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="products-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Commerce</p>
          <h1>Catalogue produits</h1>
        </div>
      </header>

      <div className="product-toolbar">
        <label>
          <span>Rechercher</span>
          <input
            type="search"
            value={search}
            placeholder="Nom, marque, catégorie…"
            onChange={(event) => updateParams({ q: event.target.value || null }, true)}
          />
        </label>
        <label>
          <span>Catégorie</span>
          <select
            value={category}
            onChange={(event) => updateParams({ category: event.target.value || null }, true)}
          >
            <option value="">Toutes</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Disponibilité</span>
          <select
            value={availability}
            onChange={(event) => updateParams({ availability: event.target.value || null }, true)}
          >
            <option value="">Tous</option>
            <option value="available">Disponibles</option>
            <option value="unavailable">Indisponibles</option>
          </select>
        </label>
        <label>
          <span>Trier par</span>
          <select
            value={`${sort}:${direction}`}
            onChange={(event) => {
              const [nextSort, nextDirection] = event.target.value.split(':')
              updateParams({
                sort: nextSort,
                direction: nextDirection === 'asc' ? null : 'desc',
              }, true)
            }}
          >
            <option value="title:asc">Nom croissant</option>
            <option value="title:desc">Nom décroissant</option>
            <option value="price:asc">Prix croissant</option>
            <option value="price:desc">Prix décroissant</option>
            <option value="stock:asc">Stock croissant</option>
            <option value="stock:desc">Stock décroissant</option>
          </select>
        </label>
        <label>
          <span>Par page</span>
          <select
            value={pageSize}
            onChange={(event) => updateParams({ size: event.target.value }, true)}
          >
            <option value={12}>12</option>
            <option value={24}>24</option>
            <option value={48}>48</option>
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="table-state">
          <h2>Aucun produit</h2>
          <p>Modifiez les filtres ou votre recherche.</p>
        </div>
      ) : (
        <>
          <div className="product-grid">
            {visible.map((product) => (
              <article className="product-card" key={product.id}>
                <button type="button" className="product-preview-button" onClick={() => setPreview(product)}>
                  <img src={product.thumbnail} alt={product.title} loading="lazy" />
                </button>
                <div>
                  <p className="product-category">{product.category}</p>
                  <h2>{product.title}</h2>
                  <p>{product.price.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>
                  <p className={product.stock > 0 ? 'in-stock' : 'out-stock'}>
                    {product.stock > 0 ? `Stock : ${product.stock}` : 'Indisponible'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => setSelectedProduct(product)}
                >
                  Ajouter à un devis
                </button>
              </article>
            ))}
          </div>

          <div className="table-pagination">
            <p>{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</p>
            <div>
              <button type="button" disabled={safePage <= 1} onClick={() => updateParams({ page: String(safePage - 1) })}>
                Précédent
              </button>
              <span>Page {safePage} sur {pageCount}</span>
              <button type="button" disabled={safePage >= pageCount} onClick={() => updateParams({ page: String(safePage + 1) })}>
                Suivant
              </button>
            </div>
          </div>
        </>
      )}

      {preview && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setPreview(null)}>
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-preview-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setPreview(null)}>×</button>
            <img src={preview.thumbnail} alt={preview.title} />
            <h2 id="product-preview-title">{preview.title}</h2>
            <p>{preview.description}</p>
            <dl>
              <div><dt>Catégorie</dt><dd>{preview.category}</dd></div>
              <div><dt>Marque</dt><dd>{preview.brand}</dd></div>
              <div><dt>Prix</dt><dd>{preview.price.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</dd></div>
              <div><dt>Stock</dt><dd>{preview.stock}</dd></div>
            </dl>
          </section>
        </div>
      )}

      {selectedProduct && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setSelectedProduct(null)}>
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-product-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setSelectedProduct(null)}>×</button>
            <h2 id="add-product-title">Ajouter {selectedProduct.title}</h2>
            <label>
              Client
              <select value={clientId} onChange={(event) => setClientId(Number(event.target.value))}>
                <option value={0}>Sélectionner un client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.firstName} {client.lastName} — {client.company.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" disabled={clientId < 1 || adding} onClick={() => void addToDraft()}>
              {adding ? 'Ajout…' : 'Ajouter au devis brouillon'}
            </button>
          </section>
        </div>
      )}
    </main>
  )
}
