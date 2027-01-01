import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { z } from 'zod'
import { getClients } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import {
  addOpportunity,
  getOpportunity,
  updateOpportunity,
} from './opportunityRepository'
import { OPPORTUNITY_STATUSES, type OpportunityStatus } from './types'

const opportunitySchema = z.object({
  title: z.string().trim().min(2, 'Le titre est obligatoire.'),
  clientId: z.coerce.number().int().positive('Choisissez un client.'),
  amount: z.coerce.number().positive('Le montant doit être positif.'),
  probability: z.coerce.number().min(0, 'La probabilité est comprise entre 0 et 100.')
    .max(100, 'La probabilité est comprise entre 0 et 100.'),
  dueDate: z.string().refine((value) => {
    if (!value) return false
    const date = new Date(`${value}T00:00:00`)
    return !Number.isNaN(date.getTime())
  }, 'La date est invalide.'),
  status: z.enum(OPPORTUNITY_STATUSES),
  owner: z.string().trim().min(2, 'Le responsable est obligatoire.'),
  notes: z.string().trim(),
})

type OpportunityFormValues = z.infer<typeof opportunitySchema>

export function OpportunityFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnUrl = searchParams.get('return') ?? '/pipeline'
  const opportunityId = id ? Number(id) : null
  const [clients, setClients] = useState<CrmClient[]>([])
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'missing'>(
    opportunityId ? 'loading' : 'ready',
  )
  const [terminalStatus, setTerminalStatus] = useState<OpportunityStatus | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<OpportunityFormValues>({
    defaultValues: {
      title: '',
      clientId: 0,
      amount: 0,
      probability: 0,
      dueDate: '',
      status: 'Prospect',
      owner: 'Commercial',
      notes: '',
    },
  })

  useEffect(() => {
    let cancelled = false
    async function load() {
      const loadedClients = await getClients()
      if (!cancelled) setClients(loadedClients)

      if (opportunityId && !cancelled) {
        const opportunity = await getOpportunity(opportunityId)
        if (!opportunity) {
          setLoadStatus('missing')
          return
        }
        reset({
          title: opportunity.title,
          clientId: opportunity.clientId,
          amount: opportunity.amount,
          probability: opportunity.probability,
          dueDate: opportunity.dueDate,
          status: opportunity.status,
          owner: opportunity.owner,
          notes: opportunity.notes,
        })
        setTerminalStatus(
          opportunity.status === 'Gagné' || opportunity.status === 'Perdu'
            ? opportunity.status
            : null,
        )
        setLoadStatus('ready')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [opportunityId, reset])

  useEffect(() => {
    if (!isDirty) return
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [isDirty])

  function cancel() {
    if (isDirty && !window.confirm('Quitter sans enregistrer les modifications ?')) return
    navigate(returnUrl)
  }

  async function onSubmit(rawValues: OpportunityFormValues) {
    const validation = opportunitySchema.safeParse(rawValues)
    if (!validation.success) {
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0]
        if (typeof field === 'string') setError(field as keyof OpportunityFormValues, { message: issue.message })
      })
      return
    }

    const values = validation.data
    if (!clients.some((client) => client.id === values.clientId)) {
      setError('clientId', { message: 'Choisissez un client valide.' })
      return
    }

    try {
      if (opportunityId) {
        const opportunity = await getOpportunity(opportunityId)
        if (!opportunity) {
          setLoadStatus('missing')
          return
        }
        if (opportunity.status === 'Gagné' || opportunity.status === 'Perdu') {
          if (values.status !== opportunity.status) {
            setError('status', { message: 'Les états terminaux doivent être rouverts depuis la fiche.' })
            return
          }
        }
        const updated = await updateOpportunity(
          {
            ...opportunity,
            ...values,
            status: values.status as OpportunityStatus,
          },
          'Informations de l’opportunité modifiées',
        )
        navigate(`/opportunites/${updated.id}`)
      } else {
        const created = await addOpportunity({
          title: values.title,
          clientId: values.clientId,
          amount: values.amount,
          probability: values.probability,
          dueDate: values.dueDate,
          status: values.status as OpportunityStatus,
          owner: values.owner,
          notes: values.notes,
        })
        navigate(`/opportunites/${created.id}`)
      }
    } catch {
      setError('root', { message: 'L’enregistrement a échoué. Réessayez.' })
    }
  }

  if (loadStatus === 'loading') {
    return <main className="opportunity-form-page" role="status">Chargement…</main>
  }
  if (loadStatus === 'missing') {
    return (
      <main className="opportunity-form-page">
        <h1>404 : opportunité introuvable</h1>
        <Link to="/pipeline">Retour au pipeline</Link>
      </main>
    )
  }

  return (
    <main className="opportunity-form-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Commerce</p>
          <h1>{opportunityId ? 'Modifier l’opportunité' : 'Nouvelle opportunité'}</h1>
        </div>
      </header>

      <form className="opportunity-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label>Titre<input {...register('title')} /></label>
        {errors.title && <span className="field-error">{errors.title.message}</span>}

        <label>Client
          <select {...register('clientId')}>
            <option value={0}>Sélectionner un client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.firstName} {client.lastName} — {client.company.name}
              </option>
            ))}
          </select>
        </label>
        {errors.clientId && <span className="field-error">{errors.clientId.message}</span>}

        <label>Montant<input type="number" min="0" step="0.01" {...register('amount')} /></label>
        {errors.amount && <span className="field-error">{errors.amount.message}</span>}

        <label>Probabilité (%)<input type="number" min="0" max="100" {...register('probability')} /></label>
        {errors.probability && <span className="field-error">{errors.probability.message}</span>}

        <label>Échéance<input type="date" {...register('dueDate')} /></label>
        {errors.dueDate && <span className="field-error">{errors.dueDate.message}</span>}

        <label>État
          <select {...register('status')}>
            {OPPORTUNITY_STATUSES.map((status) => (
              <option
                key={status}
                value={status}
                disabled={Boolean(terminalStatus) && status !== terminalStatus}
              >
                {status}
              </option>
            ))}
          </select>
        </label>
        {errors.status && <span className="field-error">{errors.status.message}</span>}

        <label>Responsable<input {...register('owner')} /></label>
        {errors.owner && <span className="field-error">{errors.owner.message}</span>}

        <label className="notes-field">Notes<textarea rows={5} {...register('notes')} /></label>
        {errors.root && <p className="error" role="alert">{errors.root.message}</p>}

        <div className="form-actions">
          <button type="button" className="secondary" onClick={cancel}>Annuler</button>
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </main>
  )
}
