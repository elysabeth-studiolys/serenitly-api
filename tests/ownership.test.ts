import { describe, expect, it } from 'vitest'
import { api as anonymous, apiAsNewUser, createQuote, errorBody, unknownId } from './helpers.js'

// Tests croisés (BOLA) : Tom est connecté, mais ne doit rien pouvoir faire sur les données de Léa
const lea = await apiAsNewUser()
const tom = await apiAsNewUser()
const quote = await createQuote()

type Resource = { url: string; body: Record<string, unknown>; patch?: Record<string, unknown>; canDelete?: boolean }

const resources: Resource[] = [
  { url: '/api/mood-entries', body: { date: '2021-01-01', mood: 7, motivation: 6, sleep: 8 }, patch: { mood: 1 }, canDelete: false },
  { url: '/api/habits', body: { name: 'Méditation' }, patch: { name: 'Piraté' } },
  { url: '/api/journal-entries', body: { content: 'Privé' }, patch: { content: 'Piraté' } },
  { url: '/api/metric-notes', body: { metricType: 'sleep', weekStart: '2026-12-14', content: 'Privé' }, patch: { content: 'Piraté' } },
  { url: '/api/projects', body: { title: 'Privé' }, patch: { title: 'Piraté' } },
  { url: '/api/tasks', body: { title: 'Privé' }, patch: { title: 'Piraté' } },
  // Un favori ne se modifie pas : pas de PATCH
  { url: '/api/favorite-quotes', body: { quoteId: quote.id } },
]

// mood-entries est paginé ({ data, meta }), les autres listes sont des tableaux
const idsOf = (body: unknown) => ((Array.isArray(body) ? body : (body as { data: unknown[] }).data) as { id: string }[]).map((item) => item.id)

describe.each(resources)('Propriété des données : $url', ({ url, body, patch, canDelete = true }) => {
  it('refuse sans jeton (401)', async () => {
    const res = await anonymous().get(url).expect(401)
    expect(res.body).toMatchObject(errorBody('UNAUTHORIZED'))
    await anonymous().post(url).send(body).expect(401)
    await anonymous().get(`${url}/${unknownId()}`).expect(401)
  })

  it('Tom reçoit 404 sur la donnée de Léa, qui reste intacte', async () => {
    const { body: created } = await lea().post(url).send(body).expect(201)
    const item = `${url}/${created.id}`
    const { body: before } = await lea().get(item).expect(200)

    const list = await tom().get(url).expect(200)
    expect(idsOf(list.body)).not.toContain(created.id)
    await tom().get(item).expect(404)
    if (patch) await tom().patch(item).send(patch).expect(404)
    if (canDelete) await tom().delete(item).expect(404)

    const { body: after } = await lea().get(item).expect(200)
    expect(after).toEqual(before)
  })
})

describe('Propriété des données : cas indirects', () => {
  it('Tom ne peut ni lire ni cocher les suivis d’une habitude de Léa (404)', async () => {
    const { body: habit } = await lea().post('/api/habits').send({ name: 'Sport' }).expect(201)
    const completions = `/api/habits/${habit.id}/completions`
    await lea().put(`${completions}/2021-01-01`).send({ isCompleted: true }).expect(201)

    await tom().get(completions).expect(404)
    await tom().put(`${completions}/2021-01-01`).send({ isCompleted: false }).expect(404)

    const res = await lea().get(completions).expect(200)
    expect(res.body).toEqual([expect.objectContaining({ isCompleted: true })])
  })

  it('Tom ne peut pas rattacher une tâche à un projet de Léa (400)', async () => {
    const { body: project } = await lea().post('/api/projects').send({ title: 'Privé' }).expect(201)
    const { body: task } = await tom().post('/api/tasks').send({ title: 'À moi' }).expect(201)

    await tom().post('/api/tasks').send({ title: 'x', projectId: project.id }).expect(400)
    await tom().patch(`/api/tasks/${task.id}`).send({ projectId: project.id }).expect(400)
    const list = await tom().get('/api/tasks').query({ projectId: project.id }).expect(200)
    expect(list.body).toEqual([])
  })

  it('Tom et Léa peuvent avoir un check-in le même jour, et l’userId du body est ignoré', async () => {
    const entry = { date: '2021-02-01', mood: 5, motivation: 5, sleep: 5 }
    const { id: leaId } = (await lea().get('/api/me').expect(200)).body
    await lea().post('/api/mood-entries').send(entry).expect(201)
    const { body: created } = await tom().post('/api/mood-entries').send({ ...entry, userId: leaId }).expect(201)
    await tom().get(`/api/mood-entries/${created.id}`).expect(200)
    await lea().get(`/api/mood-entries/${created.id}`).expect(404)
  })

  it('le catalogue de citations demande un jeton, mais il est commun', async () => {
    await anonymous().get('/api/quotes').expect(401)
    await tom().get(`/api/quotes/${quote.id}`).expect(200)
    await lea().get(`/api/quotes/${quote.id}`).expect(200)
  })
})
