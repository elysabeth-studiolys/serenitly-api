import { describe, expect, it } from 'vitest'
import { apiAsNewUser, createQuote, errorBody, unknownId } from './helpers.js'

const api = await apiAsNewUser()

describe('Favorite quotes /api/favorite-quotes', () => {
  it('met une citation en favori (201 + Location)', async () => {
    const quote = await createQuote()
    const res = await api().post('/api/favorite-quotes').send({ quoteId: quote.id }).expect(201)

    expect(res.headers.location).toBe(`/api/favorite-quotes/${res.body.id}`)
    expect(res.body).toMatchObject({ quoteId: quote.id, quote: { id: quote.id, quoteText: quote.quoteText } })
  })

  it('garde l’id fourni par l’app', async () => {
    const quote = await createQuote()
    const id = unknownId()
    const res = await api().post('/api/favorite-quotes').send({ id, quoteId: quote.id }).expect(201)
    expect(res.body.id).toBe(id)
  })

  it('refuse un doublon (409)', async () => {
    const quote = await createQuote()
    await api().post('/api/favorite-quotes').send({ quoteId: quote.id }).expect(201)
    const res = await api().post('/api/favorite-quotes').send({ quoteId: quote.id }).expect(409)
    expect(res.body).toMatchObject(errorBody('CONFLICT'))
  })

  it('renvoie 404 si la citation n’existe pas', async () => {
    await api().post('/api/favorite-quotes').send({ quoteId: unknownId() }).expect(404)
  })

  it('renvoie 400 si quoteId est invalide', async () => {
    const res = await api().post('/api/favorite-quotes').send({ quoteId: 'nope' }).expect(400)
    expect(res.body).toMatchObject(errorBody('BAD_REQUEST'))
  })

  it('liste, lit, retire puis restaure un favori', async () => {
    const quote = await createQuote()
    const { body: favorite } = await api().post('/api/favorite-quotes').send({ quoteId: quote.id }).expect(201)

    const list = await api().get('/api/favorite-quotes').expect(200)
    expect(list.body.map((f: { id: string }) => f.id)).toContain(favorite.id)

    await api().get(`/api/favorite-quotes/${favorite.id}`).expect(200)

    // Retrait : suppression logique, le favori disparaît de la lecture
    await api().delete(`/api/favorite-quotes/${favorite.id}`).expect(204)
    await api().get(`/api/favorite-quotes/${favorite.id}`).expect(404)
    await api().delete(`/api/favorite-quotes/${favorite.id}`).expect(404)

    // Remis en favori : même ligne restaurée, 200 et non 201
    const restored = await api().post('/api/favorite-quotes').send({ quoteId: quote.id }).expect(200)
    expect(restored.body.id).toBe(favorite.id)
  })
})
