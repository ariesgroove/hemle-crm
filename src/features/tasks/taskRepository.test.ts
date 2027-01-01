import { beforeEach, describe, expect, it } from 'vitest'
import { clearDatabase } from '../../test/testUtils'
import { db } from '../../lib/db'
import { addTask, deleteTask, setTaskCompleted } from './taskRepository'

describe('tâches', () => {
  beforeEach(async () => clearDatabase())

  it('crée une tâche persistante et ne réutilise pas un identifiant supprimé', async () => {
    await db.tasks.add({
      id: 1,
      title: 'Ancienne',
      dueDate: '2027-01-01',
      owner: 'Commercial',
      priority: 'Moyenne',
      status: 'À faire',
      completed: false,
      createdAt: '2027-01-01',
      updatedAt: '2027-01-01',
      history: [],
    })
    await deleteTask(1)

    const created = await addTask({
      title: 'Nouvelle',
      dueDate: '2027-02-01',
      owner: 'Commercial',
      priority: 'Haute',
      status: 'À faire',
    })
    expect(created.id).not.toBe(1)
  })

  it('accomplissement persistant', async () => {
    const created = await addTask({
      title: 'Relancer',
      dueDate: '2027-02-01',
      owner: 'Commercial',
      priority: 'Haute',
      status: 'À faire',
    })
    const completed = await setTaskCompleted(created, true)
    expect(completed.completed).toBe(true)
    expect(completed.status).toBe('Terminée')
    expect((await db.tasks.get(created.id))?.completed).toBe(true)
  })
})
