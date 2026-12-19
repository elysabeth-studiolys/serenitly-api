import { describe, expect, it } from 'vitest'
import { apiAsNewUser, unknownId } from './helpers.js'

const api = await apiAsNewUser()

const createProject = async (body: Record<string, unknown> = {}) =>
  (await api().post('/api/projects').send({ title: 'Soutenance', ...body }).expect(201)).body as { id: string }

const createTask = async (body: Record<string, unknown> = {}) =>
  (await api().post('/api/tasks').send({ title: 'Appeler le médecin', ...body }).expect(201)).body as {
    id: string
    projectId: string | null
  }

describe('Projects /api/projects', () => {
  it('crée un projet avec les valeurs par défaut', async () => {
    const res = await api().post('/api/projects').send({ title: 'Anniversaire', dueDate: '2026-12-31' }).expect(201)
    expect(res.headers.location).toBe(`/api/projects/${res.body.id}`)
    expect(res.body).toMatchObject({
      title: 'Anniversaire',
      dueDate: '2026-12-31',
      isDone: false,
      priority: 'medium',
      category: null,
      description: null,
    })
  })

  it('refuse une priorité inconnue (400)', async () => {
    await api().post('/api/projects').send({ title: 'x', priority: 'critique' }).expect(400)
  })

  it('PATCH : dueDate absent ne change rien, null l’efface', async () => {
    const project = await createProject({ dueDate: '2026-12-31' })

    const kept = await api().patch(`/api/projects/${project.id}`).send({ isDone: true }).expect(200)
    expect(kept.body).toMatchObject({ isDone: true, dueDate: '2026-12-31' })

    const cleared = await api().patch(`/api/projects/${project.id}`).send({ dueDate: null }).expect(200)
    expect(cleared.body.dueDate).toBeNull()
  })

  it('GET /:id renvoie le projet avec ses tâches', async () => {
    const project = await createProject()
    const task = await createTask({ projectId: project.id, dueDate: '2026-12-20' })

    const res = await api().get(`/api/projects/${project.id}`).expect(200)
    expect(res.body.tasks).toEqual([expect.objectContaining({ id: task.id, dueDate: '2026-12-20' })])
  })

  it('DELETE supprime le projet et ses tâches', async () => {
    const project = await createProject()
    const task = await createTask({ projectId: project.id })

    await api().delete(`/api/projects/${project.id}`).expect(204)
    await api().get(`/api/projects/${project.id}`).expect(404)
    await api().get(`/api/tasks/${task.id}`).expect(404)
    await api().delete(`/api/projects/${project.id}`).expect(404)
  })

  it('liste les projets', async () => {
    const project = await createProject()
    const res = await api().get('/api/projects').expect(200)
    expect(res.body.map((p: { id: string }) => p.id)).toContain(project.id)
  })
})

describe('Tasks /api/tasks', () => {
  it('crée une tâche simple (projectId null)', async () => {
    const res = await api().post('/api/tasks').send({ title: 'Courses' }).expect(201)
    expect(res.headers.location).toBe(`/api/tasks/${res.body.id}`)
    expect(res.body).toMatchObject({ title: 'Courses', projectId: null, dueDate: null, isDone: false })
  })

  it('refuse un projet inexistant (400)', async () => {
    await api().post('/api/tasks').send({ title: 'x', projectId: unknownId() }).expect(400)
  })

  it('filtre par projet : ?projectId=<uuid> et ?projectId=none', async () => {
    const project = await createProject()
    const inProject = await createTask({ projectId: project.id })
    const simple = await createTask()

    const byProject = await api().get('/api/tasks').query({ projectId: project.id }).expect(200)
    expect(byProject.body.map((t: { id: string }) => t.id)).toEqual([inProject.id])

    const none = await api().get('/api/tasks').query({ projectId: 'none' }).expect(200)
    const noneIds = none.body.map((t: { id: string }) => t.id)
    expect(noneIds).toContain(simple.id)
    expect(noneIds).not.toContain(inProject.id)

    await api().get('/api/tasks').query({ projectId: 'abc' }).expect(400)
  })

  it('PATCH : rattache, détache et coche une tâche', async () => {
    const project = await createProject()
    const task = await createTask()

    const attached = await api().patch(`/api/tasks/${task.id}`).send({ projectId: project.id }).expect(200)
    expect(attached.body.projectId).toBe(project.id)

    const detached = await api().patch(`/api/tasks/${task.id}`).send({ projectId: null, isDone: true }).expect(200)
    expect(detached.body).toMatchObject({ projectId: null, isDone: true })

    await api().patch(`/api/tasks/${task.id}`).send({ projectId: unknownId() }).expect(400)
  })

  it('DELETE puis 404', async () => {
    const task = await createTask()
    await api().delete(`/api/tasks/${task.id}`).expect(204)
    await api().get(`/api/tasks/${task.id}`).expect(404)
    await api().patch(`/api/tasks/${task.id}`).send({ isDone: true }).expect(404)
    await api().delete(`/api/tasks/${task.id}`).expect(404)
  })
})
