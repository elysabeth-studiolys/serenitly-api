import { describe, expect, it } from 'vitest'
import { apiAsNewUser, unknownId } from './helpers.js'

const api = await apiAsNewUser()

const note = { metricType: 'sleep', weekStart: '2026-12-14', content: 'Couchée plus tôt' }

describe('Metric notes /api/metric-notes', () => {
  it('crée une note (201) avec weekStart au format YYYY-MM-DD', async () => {
    const res = await api().post('/api/metric-notes').send(note).expect(201)
    expect(res.headers.location).toBe(`/api/metric-notes/${res.body.id}`)
    expect(res.body).toMatchObject(note)
  })

  it('refuse une métrique inconnue (400)', async () => {
    const res = await api().post('/api/metric-notes').send({ ...note, metricType: 'stress' }).expect(400)
    expect(res.body.error.details.fieldErrors).toHaveProperty('metricType')
  })

  it('ne modifie que le texte : metricType est ignoré au PATCH', async () => {
    const { body: created } = await api().post('/api/metric-notes').send(note).expect(201)

    const res = await api()
      .patch(`/api/metric-notes/${created.id}`)
      .send({ content: 'Nouveau texte', metricType: 'mood' })
      .expect(200)
    expect(res.body).toMatchObject({ content: 'Nouveau texte', metricType: 'sleep', weekStart: '2026-12-14' })
  })

  it('cycle complet : liste, lecture, suppression', async () => {
    const { body: created } = await api().post('/api/metric-notes').send(note).expect(201)

    const list = await api().get('/api/metric-notes').expect(200)
    expect(list.body.map((n: { id: string }) => n.id)).toContain(created.id)

    await api().get(`/api/metric-notes/${created.id}`).expect(200)
    await api().delete(`/api/metric-notes/${created.id}`).expect(204)
    await api().get(`/api/metric-notes/${created.id}`).expect(404)
  })

  it('renvoie 404 pour un id inconnu', async () => {
    await api().get(`/api/metric-notes/${unknownId()}`).expect(404)
    await api().patch(`/api/metric-notes/${unknownId()}`).send({ content: 'x' }).expect(404)
    await api().delete(`/api/metric-notes/${unknownId()}`).expect(404)
  })
})
