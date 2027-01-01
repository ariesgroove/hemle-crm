import { db, ensureMinimumId, nextAvailableId } from '../../lib/db'
import { getOpportunities } from '../opportunities/opportunityRepository'
import type { Task, TaskPriority, TaskStatus } from './types'
import { addHistoryEntry } from '../history/historyRepository'

type Todo = {
  id: number
  todo: string
  completed: boolean
  userId: number
}

type TodosResponse = {
  todos: Todo[]
  total: number
}

export function taskHistory(task: Task, action: string, author = 'Utilisateur') {
  return [
    ...task.history,
    {
      id: `${task.id}-${Date.now()}-${task.history.length}`,
      action,
      date: new Date().toISOString(),
      author,
    },
  ]
}

export async function initializeTasks(): Promise<Task[]> {
  const initialized = await db.syncState.get('tasks')
  if (initialized) {
    const highest = await db.tasks.orderBy('id').last()
    await ensureMinimumId('tasks', highest?.id ?? 0)
    return db.tasks.toArray()
  }

  const response = await fetch('https://dummyjson.com/todos?limit=150')
  if (!response.ok) throw new Error(`Chargement impossible (${response.status}).`)
  const data = (await response.json()) as TodosResponse
  const opportunities = await getOpportunities()
  const priorities: TaskPriority[] = ['Basse', 'Moyenne', 'Haute']
  const tasks: Task[] = []

  for (const todo of data.todos) {
    const due = new Date()
    due.setDate(due.getDate() + ((todo.id * 3) % 60) - 15)
    const relatedOpportunity = opportunities.find(
      (opportunity) => opportunity.clientId === todo.userId,
    )
    const status: TaskStatus = todo.completed
      ? 'Terminée'
      : todo.id % 3 === 0
        ? 'En cours'
        : 'À faire'
    const now = new Date().toISOString()
    tasks.push({
      id: todo.id,
      title: todo.todo,
      dueDate: due.toISOString().slice(0, 10),
      owner: `Utilisateur DummyJSON #${todo.userId}`,
      priority: priorities[todo.id % priorities.length],
      status,
      completed: todo.completed,
      clientId: todo.userId,
      opportunityId: relatedOpportunity?.id,
      createdAt: now,
      updatedAt: now,
      history: [{
        id: `initial-${todo.id}`,
        action: todo.completed ? 'Créée et accomplie depuis DummyJSON' : 'Créée depuis DummyJSON',
        date: now,
        author: 'Système',
      }],
    })
  }

  await db.transaction('rw', db.tasks, db.syncState, async () => {
    await db.tasks.bulkPut(tasks)
    await db.syncState.put({
      key: 'tasks',
      initializedAt: new Date().toISOString(),
    })
  })
  const highest = await db.tasks.orderBy('id').last()
  await ensureMinimumId('tasks', highest?.id ?? 0)
  return db.tasks.toArray()
}

export function getTasks(): Promise<Task[]> {
  return db.tasks.toArray()
}

export function getTask(id: number): Promise<Task | undefined> {
  return db.tasks.get(id)
}

export function getTasksByClient(clientId: number): Promise<Task[]> {
  return db.tasks.where('clientId').equals(clientId).toArray()
}

export function getTasksByOpportunity(opportunityId: number): Promise<Task[]> {
  return db.tasks.where('opportunityId').equals(opportunityId).toArray()
}

export async function saveTask(task: Task): Promise<Task> {
  const updated = {
    ...task,
    updatedAt: new Date().toISOString(),
  }
  await db.tasks.put(updated)
  await addHistoryEntry('task', updated.id, 'Tâche modifiée')
  return updated
}

export async function deleteTask(id: number): Promise<void> {
  await ensureMinimumId('tasks', id)
  await db.tasks.delete(id)
  await addHistoryEntry('task', id, 'Tâche supprimée')
}

export async function addTask(
  values: Omit<Task, 'id' | 'completed' | 'createdAt' | 'updatedAt' | 'history'>,
): Promise<Task> {
  const now = new Date().toISOString()
  const task: Task = {
    ...values,
    id: await nextAvailableId('tasks'),
    completed: values.status === 'Terminée',
    createdAt: now,
    updatedAt: now,
    history: [{
      id: `created-${Date.now()}`,
      action: 'Tâche créée',
      date: now,
      author: 'Utilisateur',
    }],
  }
  await db.tasks.add(task)
  await addHistoryEntry('task', task.id, 'Tâche créée')
  return task
}

export async function setTaskCompleted(task: Task, completed: boolean): Promise<Task> {
  const updated: Task = {
    ...task,
    completed,
    status: completed ? 'Terminée' : 'À faire',
    updatedAt: new Date().toISOString(),
    history: taskHistory(task, completed ? 'Tâche accomplie' : 'Tâche remise à faire'),
  }
  await db.tasks.put(updated)
  await addHistoryEntry('task', updated.id, completed ? 'Tâche accomplie' : 'Tâche remise à faire')
  return updated
}
