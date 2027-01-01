import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { companyId, initializeCompanies } from './companyRepository'
import type { Company } from './types'
import { getOpportunities, weightedValue } from '../opportunities/opportunityRepository'
import type { Opportunity } from '../opportunities/types'
import { getQuotes, quoteTotals } from '../quotes/quoteRepository'
import type { Quote } from '../quotes/types'

export function CompanyDetailPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const [company, setCompany] = useState<Company | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [error, setError] = useState('')
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [quotes, setQuotes] = useState<Quote[]>([])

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
          const allOpportunities = await getOpportunities()
          const contactIds = new Set(found.contacts.map((contact) => contact.id))
          setOpportunities(allOpportunities.filter((opportunity) => contactIds.has(opportunity.clientId)))
          const allQuotes = await getQuotes()
          setQuotes(allQuotes.filter((quote) => contactIds.has(quote.clientId)))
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
        <h2 id="related-title">Opportunités ({opportunities.length})</h2>
        {opportunities.length === 0 ? (
          <p>Aucune opportunité liée à cette entreprise.</p>
        ) : (
          <ul>
            {opportunities.map((opportunity) => (
              <li key={opportunity.id}>
                <Link to={`/opportunites/${opportunity.id}`}>
                  <strong>{opportunity.title}</strong>
                  <span>{opportunity.status}</span>
                  <span>{weightedValue(opportunity).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} pondérés</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <h3>Devis ({quotes.length})</h3>
        {quotes.length === 0 ? (
          <p>Aucun devis lié à cette entreprise.</p>
        ) : (
          <ul>
            {quotes.map((quote) => (
              <li key={quote.id}>
                <Link to={`/devis/${quote.id}`}>
                  <strong>{quote.reference}</strong>
                  <span>{quote.status}</span>
                  <span>{quoteTotals(quote.lines).total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p>Les tâches seront reliées dans les prochaines étapes.</p>
      </section>
    </main>
  )
}
