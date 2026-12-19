import { describe, expect, it } from 'vitest'
import { apiAsNewUser, errorBody, unknownId } from './helpers.js'

const api = await apiAsNewUser()

describe('Journal entries /api/journal-entries', () => {
  it('crée une entrée et retire les tags en double', async () => {
    const res = await api()
      .post('/api/journal-entries')
      .send({ content: '  Bonne journée  ', tags: ['gratitude', 'gratitude', 'travail'] })
      .expect(201)

    expect(res.headers.location).toBe(`/api/journal-entries/${res.body.id}`)
    expect(res.body).toMatchObject({ content: 'Bonne journée', tags: ['gratitude', 'travail'] })
  })

  it('met tags à [] quand ils sont absents', async () => {
    const res = await api().post('/api/journal-entries').send({ content: 'Sans tags' }).expect(201)
    expect(res.body.tags).toEqual([])
  })

  it('refuse un contenu vide ou plus de 10 tags (400)', async () => {
    await api().post('/api/journal-entries').send({ content: '   ' }).expect(400)
    const tags = Array.from({ length: 11 }, (_, i) => `tag${i}`)
    await api().post('/api/journal-entries').send({ content: 'ok', tags }).expect(400)
  })

  it('refuse un id déjà utilisé (409)', async () => {
    const id = unknownId()
    await api().post('/api/journal-entries').send({ id, content: 'Un' }).expect(201)
    const res = await api().post('/api/journal-entries').send({ id, content: 'Deux' }).expect(409)
    expect(res.body).toMatchObject(errorBody('CONFLICT'))
  })

  it('cycle complet : liste, lecture, modification, suppression', async () => {
    const { body: created } = await api()
      .post('/api/journal-entries')
      .send({ content: 'Avant', tags: ['a'] })
      .expect(201)

    const list = await api().get('/api/journal-entries').expect(200)
    expect(list.body.map((e: { id: string }) => e.id)).toContain(created.id)

    await api().get(`/api/journal-entries/${created.id}`).expect(200)

    // Modifier le texte ne doit pas effacer les tags
    const updated = await api().patch(`/api/journal-entries/${created.id}`).send({ content: 'Après' }).expect(200)
    expect(updated.body).toMatchObject({ content: 'Après', tags: ['a'] })

    await api().delete(`/api/journal-entries/${created.id}`).expect(204)
    await api().get(`/api/journal-entries/${created.id}`).expect(404)
    await api().patch(`/api/journal-entries/${created.id}`).send({ content: 'x' }).expect(404)
    await api().delete(`/api/journal-entries/${created.id}`).expect(404)
  })
})
