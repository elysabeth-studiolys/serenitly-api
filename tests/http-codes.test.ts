import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { AppError, ERRORS, errorBodySchema, toErrorBody } from '../src/lib/errors.js'
import { RESULTS, sendResult, statusOf } from '../src/lib/results.js'

describe('Catalogues de codes', () => {
  it('ERRORS ne contient que des statuts 4xx/5xx, RESULTS que des 2xx/3xx', () => {
    for (const { status } of Object.values(ERRORS)) expect(status).toBeGreaterThanOrEqual(400)
    for (const { status } of Object.values(RESULTS)) expect(status).toBeLessThan(400)
  })

  it('aucun code n’est présent dans les deux catalogues', () => {
    const shared = Object.keys(ERRORS).filter((code) => code in RESULTS)
    expect(shared).toEqual([])
  })

  it('AppError déduit son statut et son message du code', () => {
    const error = new AppError('REFRESH_EXPIRED')
    expect(error.status).toBe(401)
    expect(error.message).toBe(ERRORS.REFRESH_EXPIRED.message)
    expect(statusOf('REFRESH_EXPIRED')).toBe(401)
    expect(statusOf('CREATED')).toBe(201)
  })

  it('le corps d’erreur respecte le schéma Zod', () => {
    expect(errorBodySchema.safeParse(toErrorBody('NOT_FOUND', 'Habitude introuvable')).success).toBe(true)
    expect(errorBodySchema.safeParse({ error: { code: 'CODE_INCONNU', message: 'x' } }).success).toBe(false)
  })
})

describe('sendResult', () => {
  const app = express()
  app.get('/created', (_req, res) => sendResult(res, 'CREATED', { id: 1 }, { location: '/things/1' }))
  app.get('/no-content', (_req, res) => sendResult(res, 'NO_CONTENT', { ignoré: true }))

  it('applique le statut du code et l’en-tête Location', async () => {
    const res = await request(app).get('/created').expect(201)
    expect(res.body).toEqual({ id: 1 })
    expect(res.headers.location).toBe('/things/1')
  })

  it('n’envoie pas de corps pour NO_CONTENT', async () => {
    const res = await request(app).get('/no-content').expect(204)
    expect(res.text).toBe('')
  })
})
