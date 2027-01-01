import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { z } from 'zod'
import { getClients } from '../clients/clientRepository'
import type { CrmClient } from '../clients/types'
import { getOpportunities } from '../opportunities/opportunityRepository'
import type { Opportunity } from '../opportunities/types'
import {
  addTask,
  initializeTasks,
  saveTask,
  setTaskCompleted,
} from './taskRepository'
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from './types'
import { DataTable, type DataTableColumn } from '../../components/DataTable'
import { CsvExportModal, type CsvColumn } from '../../components/CsvExportModal'
import { BulkActionReport, type BulkFailure } from '../../components/BulkActionReport'

const taskSchema = z.object({
  title: z.string().trim().min(2, 'Le titre est obligatoire.'),
  dueDate: z.string().refine((value) => {
    const date = new Date(`${value}T00:00:00`)
    return Boolean(value) && !Number.isNaN(date.getTime())
  }, 'La date est invalide.'),
  owner: z.string().trim().min(2, 'Le responsable est obligatoire.'),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(TASK_STATUSES),
  clientId: z.string(),
  opportunityId: z.string(),
})

type TaskFormValues = z.infer<typeof taskSchema>

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tasks, setTasks] = useState<Task[]>([])
  const [clients, setClients] = useState<CrmClient[]>([])
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Task | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [formValues, setFormValues] = useState<TaskFormValues>({
    title: '',
    dueDate: '',
    owner: '',
    priority: 'Moyenne',
    status: 'À faire',
    clientId: '',
    opportunityId: '',
  })
  const [defaultMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [selected, setSelected] = useState<Array<string | number>>([])
  const [allSelected, setAllSelected] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [bulkSuccess, setBulkSuccess] = useState(0)
  const [bulkFailures, setBulkFailures] = useState<BulkFailure[]>([])
  const [bulkBlocked, setBulkBlocked] = useState<BulkFailure[]>([])
  const [retryIds, setRetryIds] = useState<number[]>([])
  const [retryAction, setRetryAction] = useState<'status' | 'assign' | 'complete' | null>(null)

  const view = searchParams.get('view') ?? 'list'
  const priority = searchParams.get('priority') ?? ''
  const taskStatus = searchParams.get('status') ?? ''
  const owner = searchParams.get('owner') ?? ''
  const month = searchParams.get('month') ?? defaultMonth
  const search = searchParams.get('q') ?? ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const pageSize = [10, 20, 50].includes(Number(searchParams.get('size')))
    ? Number(searchParams.get('size'))
    : 10

  function updateParams(updates: Record<string, string | null>) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      Object.entries(updates).forEach(([key, value]) => {
        if (!value) next.delete(key)
        else next.set(key, value)
      })
      return next
    })
  }

  async function loadTasks() {
    setStatus('loading')
    setError('')
    try {
      const loaded = await initializeTasks()
      setTasks(loaded)
      setClients(await getClients())
      setOpportunities(await getOpportunities())
      setStatus('ready')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
      setStatus('error')
    }
  }

  useEffect(() => {
    let cancelled = false
    async function loadInitial() {
      try {
        const loaded = await initializeTasks()
        if (cancelled) return
        setTasks(loaded)
        setClients(await getClients())
        setOpportunities(await getOpportunities())
        setStatus('ready')
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setStatus('error')
        }
      }
    }
    void loadInitial()
    return () => {
      cancelled = true
    }
  }, [])

  const owners = useMemo(
    () => [...new Set(tasks.map((task) => task.owner))].sort(),
    [tasks],
  )

  const filtered = useMemo(
    () => tasks.filter((task) => {
      if (priority && task.priority !== priority) return false
      if (taskStatus && task.status !== taskStatus) return false
      if (owner && task.owner !== owner) return false
      if (search) {
        const normalized = search.toLocaleLowerCase()
        if (![
          task.title,
          task.owner,
          task.priority,
          task.status,
        ].join(' ').toLocaleLowerCase().includes(normalized)) return false
      }
      return true
    }),
    [owner, priority, search, taskStatus, tasks],
  )

  const selectedTasks = useMemo(
    () =>
      allSelected
        ? filtered
        : tasks.filter((task) => selected.includes(task.id)),
    [allSelected, filtered, selected, tasks],
  )

  const taskColumns = useMemo<DataTableColumn<Task>[]>(
    () => [
      {
        key: 'title',
        label: 'Tâche',
        sortable: true,
        getSortValue: (task) => task.title,
        render: (task) => (
          <div>
            <strong>{task.title}</strong>
            <small>{task.completed ? 'Terminée' : task.status}</small>
          </div>
        ),
      },
      {
        key: 'dueDate',
        label: 'Échéance',
        sortable: true,
        getSortValue: (task) => task.dueDate,
        render: (task) => new Date(`${task.dueDate}T00:00:00`).toLocaleDateString('fr-FR'),
      },
      {
        key: 'owner',
        label: 'Responsable',
        sortable: true,
        getSortValue: (task) => task.owner,
        render: (task) => task.owner,
      },
      {
        key: 'priority',
        label: 'Priorité',
        sortable: true,
        getSortValue: (task) => task.priority,
        render: (task) => task.priority,
      },
      {
        key: 'status',
        label: 'État',
        sortable: true,
        getSortValue: (task) => task.status,
        render: (task) => task.status,
      },
    ],
    [],
  )

  async function runTaskBulk(
    action: 'status' | 'assign' | 'complete',
    failureIds?: number[],
  ) {
    const targets = failureIds
      ? tasks.filter((task) => failureIds.includes(task.id))
      : selectedTasks
    if (targets.length === 0) return

    let value = ''
    if (action === 'status') {
      value = window.prompt(
        `Changer l’état de ${targets.length} tâche${targets.length > 1 ? 's' : ''} (À faire, En cours, Terminée) :`,
        'En cours',
      )?.trim() ?? ''
      if (!TASK_STATUSES.includes(value as TaskStatus)) {
        setBulkBlocked(targets.map((task) => ({
          id: task.id,
          label: task.title,
          reason: 'État invalide.',
        })))
        setBulkFailures([])
        setBulkSuccess(0)
        return
      }
    } else if (action === 'assign') {
      value = window.prompt(
        `Affecter ${targets.length} tâche${targets.length > 1 ? 's' : ''} à :`,
        'Commercial',
      )?.trim() ?? ''
      if (!value) return
    }

    if (!window.confirm(
      `${action === 'complete' ? 'Accomplir' : action === 'assign' ? 'Affecter' : 'Changer l’état de'} ${targets.length} tâche${targets.length > 1 ? 's' : ''} ?`,
    )) return

    const successes: Task[] = []
    const failures: BulkFailure[] = []
    const blocked: BulkFailure[] = []

    for (const task of targets) {
      try {
        let updated: Task
        if (action === 'status') {
          updated = await saveTask({
            ...task,
            status: value as TaskStatus,
            completed: value === 'Terminée',
          })
        } else if (action === 'assign') {
          updated = await saveTask({ ...task, owner: value })
        } else {
          updated = await setTaskCompleted(task, true)
        }
        successes.push(updated)
      } catch (caught) {
        failures.push({
          id: task.id,
          label: task.title,
          reason: caught instanceof Error ? caught.message : 'Échec de l’opération.',
        })
      }
    }

    setTasks((current) =>
      current.map((task) => successes.find((item) => item.id === task.id) ?? task),
    )
    setBulkSuccess(successes.length)
    setBulkFailures(failures)
    setBulkBlocked(blocked)
    setRetryIds(failures.map((item) => Number(item.id)))
    setRetryAction(failures.length > 0 ? action : null)
    setSelected([])
    setAllSelected(false)
  }

  function openCreate() {
    setEditing(null)
    setFormOpen(false)
    setFormOpen(true)
    setFormError('')
    setFormValues({
      title: '',
      dueDate: new Date().toISOString().slice(0, 10),
      owner: 'Commercial',
      priority: 'Moyenne',
      status: 'À faire',
      clientId: '',
      opportunityId: '',
    })
  }

  function openEdit(task: Task) {
    setEditing(task)
    setFormOpen(true)
    setFormError('')
    setFormValues({
      title: task.title,
      dueDate: task.dueDate,
      owner: task.owner,
      priority: task.priority,
      status: task.status,
      clientId: task.clientId ? String(task.clientId) : '',
      opportunityId: task.opportunityId ? String(task.opportunityId) : '',
    })
  }

  async function saveForm(event: React.FormEvent) {
    event.preventDefault()
    setFormError('')
    const validation = taskSchema.safeParse(formValues)
    if (!validation.success) {
      setFormError(validation.error.issues[0]?.message ?? 'Vérifiez les champs.')
      return
    }
    const values = validation.data
    const clientId = values.clientId ? Number(values.clientId) : undefined
    const opportunityId = values.opportunityId ? Number(values.opportunityId) : undefined
    if (opportunityId && !opportunities.some((opportunity) => opportunity.id === opportunityId)) {
      setFormError('Choisissez une opportunité valide.')
      return
    }
    if (clientId && !clients.some((client) => client.id === clientId)) {
      setFormError('Choisissez un client valide.')
      return
    }

    try {
      if (editing) {
        const updated = {
          ...editing,
          title: values.title,
          dueDate: values.dueDate,
          owner: values.owner,
          priority: values.priority as TaskPriority,
          status: values.status as TaskStatus,
          completed: values.status === 'Terminée',
          clientId,
          opportunityId,
          history: [
            ...editing.history,
            {
              id: `${editing.id}-${Date.now()}`,
              action: 'Informations de la tâche modifiées',
              date: new Date().toISOString(),
              author: 'Utilisateur',
            },
          ],
        }
        setTasks((current) => current.map((task) => task.id === updated.id ? updated : task))
        await saveTask(updated)
      } else {
        const created = await addTask({
          title: values.title,
          dueDate: values.dueDate,
          owner: values.owner,
          priority: values.priority as TaskPriority,
          status: values.status as TaskStatus,
          clientId,
          opportunityId,
        })
        setTasks((current) => [...current, created])
      }
      setEditing(null)
      setFormValues({
        title: '',
        dueDate: '',
        owner: '',
        priority: 'Moyenne',
        status: 'À faire',
        clientId: '',
        opportunityId: '',
      })
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Enregistrement impossible.')
    }
  }

  const monthDate = new Date(`${month}-01T00:00:00`)
  const calendarDays = useMemo(() => {
    const date = new Date(`${month}-01T00:00:00`)
    if (Number.isNaN(date.getTime())) return []
    const year = date.getFullYear()
    const monthIndex = date.getMonth()
    const firstDay = new Date(year, monthIndex, 1)
    const mondayOffset = (firstDay.getDay() + 6) % 7
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
    const total = Math.ceil((mondayOffset + daysInMonth) / 7) * 7
    return Array.from({ length: total }, (_, index) => {
      const dayNumber = index - mondayOffset + 1
      return dayNumber >= 1 && dayNumber <= daysInMonth ? dayNumber : null
    })
  }, [month])

  if (status === 'loading') {
    return (
      <main className="tasks-page">
        <h1>Tâches</h1>
        <div className="table-state" role="status">Chargement des tâches…</div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="tasks-page">
        <h1>Tâches</h1>
        <div className="table-state error-state" role="alert">
          <h2>Impossible de charger les tâches</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void loadTasks()}>Réessayer</button>
        </div>
      </main>
    )
  }

  return (
    <main className="tasks-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Organisation</p>
          <h1>Tâches</h1>
        </div>
        <button type="button" onClick={openCreate}>Nouvelle tâche</button>
      </header>

      <div className="task-toolbar">
        <div className="task-view-switch" aria-label="Mode d’affichage">
          <button
            type="button"
            className={view === 'list' ? 'active' : ''}
            onClick={() => updateParams({ view: 'list' })}
          >
            Liste
          </button>
          <button
            type="button"
            className={view === 'calendar' ? 'active' : ''}
            onClick={() => updateParams({ view: 'calendar' })}
          >
            Calendrier
          </button>
        </div>
        <label>
          <span>Priorité</span>
          <select value={priority} onChange={(event) => updateParams({ priority: event.target.value || null })}>
            <option value="">Toutes</option>
            {TASK_PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>État</span>
          <select value={taskStatus} onChange={(event) => updateParams({ status: event.target.value || null })}>
            <option value="">Tous</option>
            {TASK_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Responsable</span>
          <select value={owner} onChange={(event) => updateParams({ owner: event.target.value || null })}>
            <option value="">Tous</option>
            {owners.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        {(selectedTasks.length > 0 || allSelected) && (
          <div className="bulk-actions" aria-live="polite">
            <strong>{selectedTasks.length} tâche{selectedTasks.length > 1 ? 's sélectionnées' : ' sélectionnée'}</strong>
            <button type="button" onClick={() => void runTaskBulk('status')}>Changer l’état</button>
            <button type="button" onClick={() => void runTaskBulk('assign')}>Affecter</button>
            <button type="button" onClick={() => void runTaskBulk('complete')}>Accomplir</button>
          </div>
        )}
        <button type="button" className="secondary" onClick={() => setExportOpen(true)}>Exporter CSV</button>
      </div>

      <BulkActionReport
        successCount={bulkSuccess}
        failures={bulkFailures}
        blocked={bulkBlocked}
        onRetryFailures={() => {
          if (retryAction) void runTaskBulk(retryAction, retryIds)
        }}
      />

      {view === 'calendar' ? (
        <section className="task-calendar" aria-label="Calendrier des tâches">
          <header>
            <button type="button" onClick={() => {
              const previous = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1)
              updateParams({ month: previous.toISOString().slice(0, 7) })
            }}>Précédent</button>
            <h2>{monthDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h2>
            <button type="button" onClick={() => {
              const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1)
              updateParams({ month: next.toISOString().slice(0, 7) })
            }}>Suivant</button>
          </header>
          <div className="calendar-grid">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day) => (
              <strong key={day}>{day}</strong>
            ))}
            {calendarDays.map((day, index) => {
              if (!day) return <div className="calendar-day empty" key={`empty-${index}`} />
              const date = `${month}-${String(day).padStart(2, '0')}`
              const dayTasks = filtered.filter((task) => task.dueDate === date)
              return (
                <div className="calendar-day" key={date}>
                  <time dateTime={date}>{day}</time>
                  {dayTasks.map((task) => (
                    <button type="button" key={task.id} onClick={() => openEdit(task)}>
                      {task.completed ? '✓ ' : ''}{task.title}
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        </section>
      ) : (
        <DataTable
          rows={filtered}
          tableKey="tasks"
          columns={taskColumns}
          search={search}
          sortKey="dueDate"
          sortDirection="asc"
          page={page}
          pageSize={pageSize}
          getSearchText={(task) =>
            [task.title, task.owner, task.priority, task.status].join(' ')
          }
          onSearchChange={(value) => updateParams({ q: value || null })}
          onSortChange={() => undefined}
          onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
          onPageSizeChange={(size) => updateParams({ size: String(size) })}
          selectable
          selectedIds={selected}
          getRowId={(task) => task.id}
          onSelectionChange={setSelected}
          allRowIds={filtered.map((task) => task.id)}
          allSelected={allSelected}
          onAllSelectedChange={(selectedAll) => {
            setAllSelected(selectedAll)
            setSelected(selectedAll ? filtered.map((task) => task.id) : [])
          }}
          emptyTitle="Aucune tâche"
          emptyDescription="Modifiez les filtres ou créez une tâche."
        />
      )}

      <CsvExportModal
        open={exportOpen}
        scopeLabel={
          allSelected
            ? 'Tous les résultats filtrés'
            : selected.length > 0
              ? 'Sélection de tâches'
              : 'Résultats filtrés'
        }
        rows={
          allSelected
            ? filtered
            : selected.length > 0
              ? tasks.filter((task) => selected.includes(task.id))
              : filtered
        }
        columns={[
          { key: 'title', label: 'Titre', getValue: (task) => task.title },
          { key: 'dueDate', label: 'Échéance', getValue: (task) => task.dueDate },
          { key: 'owner', label: 'Responsable', getValue: (task) => task.owner },
          { key: 'priority', label: 'Priorité', getValue: (task) => task.priority },
          { key: 'status', label: 'État', getValue: (task) => task.status },
        ] satisfies CsvColumn<Task>[]}
        fileName="taches-hemle.csv"
        onClose={() => setExportOpen(false)}
      />

      {formOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setFormOpen(false)}>
          <section
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-form-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}>×</button>
            <h2 id="task-form-title">{editing ? 'Modifier la tâche' : 'Nouvelle tâche'}</h2>
            {formError && <p className="error" role="alert">{formError}</p>}
            <form onSubmit={saveForm}>
              <label>Titre<input value={formValues.title} onChange={(event) => setFormValues({ ...formValues, title: event.target.value })} /></label>
              <label>Échéance<input type="date" value={formValues.dueDate} onChange={(event) => setFormValues({ ...formValues, dueDate: event.target.value })} /></label>
              <label>Responsable<input value={formValues.owner} onChange={(event) => setFormValues({ ...formValues, owner: event.target.value })} /></label>
              <label>Priorité
                <select value={formValues.priority} onChange={(event) => setFormValues({ ...formValues, priority: event.target.value as TaskPriority })}>
                  {TASK_PRIORITIES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>État
                <select value={formValues.status} onChange={(event) => setFormValues({ ...formValues, status: event.target.value as TaskStatus })}>
                  {TASK_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>Client
                <select value={formValues.clientId} onChange={(event) => setFormValues({ ...formValues, clientId: event.target.value })}>
                  <option value="">Aucun</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.firstName} {client.lastName}</option>
                  ))}
                </select>
              </label>
              <label>Opportunité
                <select value={formValues.opportunityId} onChange={(event) => setFormValues({ ...formValues, opportunityId: event.target.value })}>
                  <option value="">Aucune</option>
                  {opportunities.map((opportunity) => (
                    <option key={opportunity.id} value={opportunity.id}>{opportunity.title}</option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button type="button" className="secondary" onClick={() => setFormOpen(false)}>Annuler</button>
                <button type="submit">Enregistrer</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}
