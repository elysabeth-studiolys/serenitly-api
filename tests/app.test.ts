import { describe, expect, it } from 'vitest'
import { api, errorBody } from './helpers.js'

describe('App', () => {
  it('GET /api/health répond ok', async () => {
    const res = await api().get('/api/health').expect(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('renvoie un 404 JSON pour une route inconnue', async () => {
    const res = await api().get('/api/nexiste-pas').expect(404)
    expect(res.body).toMatchObject(errorBody('NOT_FOUND'))
  })

  it('refuse un JSON mal formé (400 INVALID_JSON)', async () => {
    const res = await api()
      .post('/api/habits')
      .set('Content-Type', 'application/json')
      .send('{"name": ')
      .expect(400)
    expect(res.body).toMatchObject(errorBody('INVALID_JSON'))
  })

  it('refuse un body de plus de 100 ko (413)', async () => {
    const res = await api()
      .post('/api/journal-entries')
      .send({ content: 'a'.repeat(120_000) })
      .expect(413)
    expect(res.body).toMatchObject(errorBody('PAYLOAD_TOO_LARGE'))
  })

  it('ajoute les en-têtes de sécurité de Helmet', async () => {
    const res = await api().get('/api/health')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })

  it('sert le document OpenAPI', async () => {
    const res = await api().get('/api/openapi.json').expect(200)
    expect(res.body).toHaveProperty('openapi')
  })

  it('documente le 401 de chaque route protégée, et seulement santé et authentification sont publiques', async () => {
    const { body } = await api().get('/api/openapi.json').expect(200)
    expect(body.security).toEqual([{ bearerAuth: [] }])

    const publicRoutes: string[] = []
    for (const [url, item] of Object.entries(body.paths as Record<string, Record<string, { responses?: object; security?: unknown[] }>>)) {
      for (const [method, operation] of Object.entries(item)) {
        if (!operation.responses) continue
        if (operation.security?.length === 0) publicRoutes.push(url)
        else expect(operation.responses, `${method} ${url}`).toHaveProperty('401')
      }
    }
    expect(publicRoutes.sort()).toEqual(['/api/auth/login', '/api/auth/logout', '/api/auth/refresh', '/api/auth/register', '/api/health'])
  })
})
