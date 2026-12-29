import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { addClient, getClient, getClients, updateClient } from './clientRepository'
import type { CrmClient } from './types'

const clientSchema = z.object({
  firstName: z.string().trim().min(2, 'Le prénom contient au moins 2 caractères.'),
  lastName: z.string().trim().min(2, 'Le nom contient au moins 2 caractères.'),
  email: z.email('Adresse e-mail invalide.'),
  phone: z.string().trim().min(6, 'Numéro de téléphone invalide.'),
  age: z.coerce.number().int().min(1, 'Âge invalide.').max(120, 'Âge invalide.'),
  birthDate: z.string().min(1, 'La date de naissance est obligatoire.'),
  address: z.string().trim().min(2, 'Adresse obligatoire.'),
  city: z.string().trim().min(2, 'Ville obligatoire.'),
  company: z.string().trim().min(2, 'Entreprise obligatoire.'),
  title: z.string().trim().min(2, 'Fonction obligatoire.'),
  image: z.string().trim(),
})

type ClientFormValues = z.infer<typeof clientSchema>

type Props = {
  clientId?: number
}

export function ClientFormPage({ clientId }: Props) {
  const navigate = useNavigate()
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'missing'>(
    typeof clientId === 'number' ? 'loading' : 'ready',
  )
  const [searchParams] = useSearchParams()
  const returnQuery = searchParams.get('return')
  const backUrl = returnQuery ? `/clients?${returnQuery}` : '/clients'

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ClientFormValues>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      age: 18,
      birthDate: '',
      address: '',
      city: '',
      company: '',
      title: '',
      image: '',
    },
  })

  useEffect(() => {
    if (typeof clientId !== 'number') return
    let cancelled = false
    async function loadClient() {
      const client = await getClient(clientId as number)
      if (cancelled) return
      if (!client) {
        setLoadStatus('missing')
        return
      }
      reset({
        firstName: client.firstName,
        lastName: client.lastName,
        email: client.email,
        phone: client.phone,
        age: client.age,
        birthDate: client.birthDate,
        address: client.address.address,
        city: client.address.city,
        company: client.company.name,
        title: client.company.title,
        image: client.image,
      })
      setLoadStatus('ready')
    }
    void loadClient()
    return () => {
      cancelled = true
    }
  }, [clientId, reset])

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
    navigate(backUrl)
  }

  async function onSubmit(rawValues: ClientFormValues) {
    const validation = clientSchema.safeParse(rawValues)
    if (!validation.success) {
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0]
        if (typeof field === 'string') {
          setError(field as keyof ClientFormValues, { message: issue.message })
        }
      })
      return
    }

    const values = validation.data
    const clients = await getClients()
    const duplicateEmail = clients.some(
      (client) =>
        client.email.toLocaleLowerCase() === values.email.toLocaleLowerCase()
        && client.id !== clientId,
    )
    if (duplicateEmail) {
      setError('email', { message: 'Un client utilise déjà cette adresse e-mail.' })
      return
    }

    const duplicateIdentity = clients.some(
      (client) =>
        client.id !== clientId
        && `${client.firstName} ${client.lastName}`.toLocaleLowerCase()
          === `${values.firstName} ${values.lastName}`.toLocaleLowerCase()
        && client.company.name.toLocaleLowerCase() === values.company.toLocaleLowerCase(),
    )
    if (duplicateIdentity) {
      setError('firstName', { message: 'Ce client existe déjà dans cette entreprise.' })
      return
    }

    const clientData: Omit<CrmClient, 'id'> = {
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      phone: values.phone,
      age: values.age,
      birthDate: values.birthDate,
      image: values.image,
      address: { address: values.address, city: values.city },
      company: { name: values.company, title: values.title },
    }

    try {
      if (typeof clientId === 'number') {
        await updateClient({ ...clientData, id: clientId })
        navigate(`/clients/${clientId}?return=${encodeURIComponent(returnQuery ?? '')}`)
      } else {
        const created = await addClient(clientData)
        navigate(`/clients/${created.id}?return=${encodeURIComponent(returnQuery ?? '')}`)
      }
    } catch {
      setError('root', { message: 'L’enregistrement a échoué. Réessayez.' })
    }
  }

  if (loadStatus === 'loading') {
    return <main className="client-form-page" role="status">Chargement du formulaire…</main>
  }

  if (loadStatus === 'missing') {
    return (
      <main className="client-form-page">
        <h1>404 : client introuvable</h1>
        <p>Cet identifiant ne correspond à aucun client.</p>
        <Link to={backUrl}>Retour à la liste des clients</Link>
      </main>
    )
  }

  return (
    <main className="client-form-page">
      <header className="page-header">
        <p className="eyebrow">Clients</p>
        <h1>{typeof clientId === 'number' ? 'Modifier le client' : 'Créer un client'}</h1>
      </header>

      <form className="client-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <fieldset>
          <legend>Identité</legend>
          <label>Prénom<input {...register('firstName')} /></label>
          {errors.firstName && <span className="field-error">{errors.firstName.message}</span>}
          <label>Nom<input {...register('lastName')} /></label>
          {errors.lastName && <span className="field-error">{errors.lastName.message}</span>}
          <label>Âge<input type="number" {...register('age')} /></label>
          {errors.age && <span className="field-error">{errors.age.message}</span>}
          <label>Date de naissance<input type="date" {...register('birthDate')} /></label>
          {errors.birthDate && <span className="field-error">{errors.birthDate.message}</span>}
        </fieldset>

        <fieldset>
          <legend>Coordonnées</legend>
          <label>E-mail<input type="email" {...register('email')} /></label>
          {errors.email && <span className="field-error">{errors.email.message}</span>}
          <label>Téléphone<input type="tel" {...register('phone')} /></label>
          {errors.phone && <span className="field-error">{errors.phone.message}</span>}
          <label>Adresse<input {...register('address')} /></label>
          {errors.address && <span className="field-error">{errors.address.message}</span>}
          <label>Ville<input {...register('city')} /></label>
          {errors.city && <span className="field-error">{errors.city.message}</span>}
        </fieldset>

        <fieldset>
          <legend>Entreprise</legend>
          <label>Nom de l’entreprise<input {...register('company')} /></label>
          {errors.company && <span className="field-error">{errors.company.message}</span>}
          <label>Fonction<input {...register('title')} /></label>
          {errors.title && <span className="field-error">{errors.title.message}</span>}
          <label>Avatar (URL)<input type="url" {...register('image')} /></label>
          {errors.image && <span className="field-error">{errors.image.message}</span>}
        </fieldset>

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
