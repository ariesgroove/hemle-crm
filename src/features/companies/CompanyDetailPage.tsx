import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { companyId, initializeCompanies } from './companyRepository'
import type { Company } from './types'

export function CompanyDetailPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const [company, setCompany] = useState<Company | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')

  const returnQuery = searchParams.get('return')
  const backUrl = returnQuery ? `/entreprises?${returnQuery}` : '/entreprises'

  useEffect(() => {
    let cancelled = false
    async function loadCompany() {
      try {
        const companies = await initializeCompanies()
        if (cancelled) return
        const found = companies.find((item) => item.id === id)
        if (!found) setStatus('missing')
        else {
          setCompany(found)
          setStatus('ready')
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void loadCompany()
    return () => {
      cancelled = true
    }
  }, [id])

  if (status === 'loading') {
    return <main className="company-detail-page" role="status">Chargement de l’entreprise…</main>
  }

  if (status === 'error') {
    return (
      <main className="company-detail-page">
        <h1>Impossible de charger l’entreprise</h1>
        <p role="alert">{error}</p>
        <Link to={backUrl}>Retour à la liste</Link>
      </main>
    )
  }

  if (status === 'missing' || !company || companyId(company.name) !== id) {
    return (
      <main className="company-detail-page">
        <h1>404 : entreprise introuvable</h1>
        <p>Cet identifiant ne correspond à aucune entreprise.</p>
        <Link to={backUrl}>Retour à la liste des entreprises</Link>
      </main>
    )
  }

  return (
    <main className="company-detail-page">
      <header className="page-header detail-header">
        <div>
          <p className="eyebrow">Fiche entreprise</p>
          <h1>{company.name}</h1>
        </div>
        <Link className="secondary-link" to={backUrl}>Retour à la liste</Link>
      </header>

      <section className="company-detail-card">
        <dl>
          <div><dt>Ville</dt><dd>{company.city}</dd></div>
          <div><dt>Nombre de contacts</dt><dd>{company.contactCount}</dd></div>
        </dl>
      </section>

      <section className="company-contacts">
        <h2>Contacts ({company.contactCount})</h2>
        {company.contacts.length === 0 ? (
          <p>Aucun contact disponible.</p>
        ) : (
          <ul>
            {company.contacts.map((contact) => (
              <li key={contact.id}>
                <Link to={`/clients/${contact.id}`}>
                  <img src={contact.image} alt="" loading="lazy" />
                  <span>
                    <strong>{contact.firstName} {contact.lastName}</strong>
                    <small>{contact.company.title}</small>
                    <small>{contact.email}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="company-related" aria-labelledby="related-title">
        <h2 id="related-title">Informations commerciales</h2>
        <p>Les devis, opportunités et tâches seront reliés à cette entreprise dans les prochaines étapes.</p>
      </section>
    </main>
  )
}
