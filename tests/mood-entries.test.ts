import { describe, expect, it } from 'vitest'
import { apiAsNewUser, errorBody, unknownId } from './helpers.js'

const api = await apiAsNewUser()

// Un seul check-in par jour : chaque test prend ses propres dates passées
const entry = (date: string) => ({ date, mood: 7, motivation: 6, sleep: 8 })

describe('Mood entries /api/mood-entries', () => {
  it('crée un check-in (201 + Location)', async () => {
    const res = await api().post('/api/mood-entries').send(entry('2020-01-01')).expect(201)
    expect(res.headers.location).toBe(`/api/mood-entries/${res.body.id}`)
    expect(res.body).toMatchObject({ date: '2020-01-01', mood: 7, motivation: 6, sleep: 8 })
  })

  it('refuse un deuxième check-in le même jour (409)', async () => {
    await api().post('/api/mood-entries').send(entry('2020-01-02')).expect(201)
    const res = await api().post('/api/mood-entries').send(entry('2020-01-02')).expect(409)
    expect(res.body).toMatchObject(errorBody('CONFLICT'))
  })

  it('refuse une date dans le futur (400)', async () => {
    const res = await api().post('/api/mood-entries').send(entry('2999-01-01')).expect(400)
    expect(res.body).toMatchObject(errorBody('BAD_REQUEST'))
  })

  it('refuse une note hors de 0 à 10 (400)', async () => {
    const res = await api().post('/api/mood-entries').send({ ...entry('2020-01-03'), mood: 11 }).expect(400)
    expect(res.body.error.details.fieldErrors).toHaveProperty('mood')
  })

  it('lit et modifie un check-in, sans toucher à la date', async () => {
    const { body: created } = await api().post('/api/mood-entries').send(entry('2020-01-04')).expect(201)

    await api().get(`/api/mood-entries/${created.id}`).expect(200)

    const res = await api().patch(`/api/mood-entries/${created.id}`).send({ mood: 2 }).expect(200)
    expect(res.body).toMatchObject({ id: created.id, date: '2020-01-04', mood: 2, motivation: 6 })
  })

  it('renvoie 404 / 400 sur un id inconnu ou invalide', async () => {
    await api().get(`/api/mood-entries/${unknownId()}`).expect(404)
    await api().patch(`/api/mood-entries/${unknownId()}`).send({ mood: 1 }).expect(404)
    await api().get('/api/mood-entries/abc').expect(400)
  })

  it('liste avec filtre de période et pagination', async () => {
    for (const day of ['2019-06-01', '2019-06-02', '2019-06-03']) {
      await api().post('/api/mood-entries').send(entry(day)).expect(201)
    }

    const res = await api()
      .get('/api/mood-entries')
      .query({ from: '2019-06-01', to: '2019-06-03', limit: 2 })
      .expect(200)

    expect(res.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 })
    // Du plus récent au plus ancien
    expect(res.body.data.map((e: { date: string }) => e.date)).toEqual(['2019-06-03', '2019-06-02'])
  })

  it('refuse from après to (400)', async () => {
    await api().get('/api/mood-entries').query({ from: '2020-02-01', to: '2020-01-01' }).expect(400)
  })

  it('n’a pas de DELETE (404)', async () => {
    await api().delete(`/api/mood-entries/${unknownId()}`).expect(404)
  })
})
