export const TASK_PRIORITIES = ['Basse', 'Moyenne', 'Haute'] as const
export const TASK_STATUSES = ['À faire', 'En cours', 'Terminée'] as const

export type TaskPriority = (typeof TASK_PRIORITIES)[number]
export type TaskStatus = (typeof TASK_STATUSES)[number]

export type Task = {
  id: number
  title: string
  dueDate: string
  owner: string
  priority: TaskPriority
  status: TaskStatus
  completed: boolean
  clientId?: number
  opportunityId?: number
  createdAt: string
  updatedAt: string
  history: Array<{
    id: string
    action: string
    date: string
    author: string
  }>
}
