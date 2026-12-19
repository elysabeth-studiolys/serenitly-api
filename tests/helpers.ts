import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { expect } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

// Une seule app par fichier : createApp() ne fait pas de listen, Supertest s'occupe du port
export const app = createApp()
export const api = () => request(app)

// Même usage que api(), mais connecté : crée un compte et envoie son jeton à chaque requête
export async function apiAsNewUser() {
  const { accessToken } = await registerUser()
  return () => request.agent(app).set(auth(accessToken))
}

// Un UUID qui ne correspond à rien en base
export const unknownId = () => randomUUID()

// Texte unique, pour ne pas dépendre des données laissées par un autre test
export const unique = (label: string) => `${label} ${randomUUID().slice(0, 8)}`

// Le catalogue de citations est en lecture seule dans l'API : on le remplit directement en base
export function createQuote(author: string | null = 'Auteur de test') {
  return prisma.quote.create({
    data: { id: randomUUID(), quoteText: unique('Citation de test'), author },
    select: { id: true, quoteText: true, author: true },
  })
}

// Format des erreurs renvoyées par sendError / errorHandler
export const errorBody = (code: string) => ({ error: expect.objectContaining({ code }) })

// ---------- Comptes et jetons ----------

// E-mail unique : chaque test a son propre compte, sans dépendre des autres
export const uniqueEmail = () => `user-${randomUUID()}@serenitly.test`

export const PASSWORD = 'mot-de-passe-de-test'

export type Tokens = { tokenType: 'Bearer'; accessToken: string; refreshToken: string; expiresIn: string }

// Crée un compte et renvoie ses jetons. App neuve à chaque appel : ses compteurs de rate limit partent de zéro.
export async function registerUser(overrides: Record<string, unknown> = {}) {
  const email = uniqueEmail()
  const res = await request(createApp())
    .post('/api/auth/register')
    .send({ email, password: PASSWORD, nickname: 'Léa', healthConsent: true, ...overrides })
    .expect(201)
  return { email, password: PASSWORD, ...(res.body as Tokens) }
}

// En-tête Authorization à passer à .set()
export const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` })
