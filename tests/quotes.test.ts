import { beforeAll, describe, expect, it } from 'vitest'
import { apiAsNewUser, createQuote, errorBody, unknownId } from './helpers.js'

const api = await apiAsNewUser()

describe('Quotes /api/quotes (lecture seule)', () => {
  let quote: Awaited<ReturnType<typeof createQuote>>

  beforeAll(async () => {
    quote = await createQuote('Marc Aurèle')
  })

  it('GET / liste le catalogue', async () => {
    const res = await api().get('/api/quotes').expect(200)
    expect(res.body).toEqual(expect.arrayContaining([expect.objectContaining({ id: quote.id, quoteText: quote.quoteText })]))
  })

  it('GET /:id renvoie la citation', async () => {
    const res = await api().get(`/api/quotes/${quote.id}`).expect(200)
    expect(res.body).toMatchObject({ id: quote.id, author: 'Marc Aurèle' })
    expect(res.body).toHaveProperty('updatedAt')
  })

  it('GET /:id renvoie 404 pour un id inconnu', async () => {
    const res = await api().get(`/api/quotes/${unknownId()}`).expect(404)
    expect(res.body).toMatchObject(errorBody('NOT_FOUND'))
  })

  it('GET /:id renvoie 400 si l’id n’est pas un UUID', async () => {
    const res = await api().get('/api/quotes/pas-un-uuid').expect(400)
    expect(res.body).toMatchObject(errorBody('BAD_REQUEST'))
  })

  it('n’accepte pas d’écriture (POST -> 404)', async () => {
    await api().post('/api/quotes').send({ quoteText: 'x' }).expect(404)
  })
})
